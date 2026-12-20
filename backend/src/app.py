
from decimal import Decimal
import json
from botocore.exceptions import ClientError

from src.services.emergency_service import create_emergency
from src.services.matching_service import match_volunteers
from src.services.volunteer_service import register_volunteer

from src.services.dynamodb_service import (
    save_emergency,
    get_available_volunteers,
    save_volunteer,
)

from src.services.coordinator_service import (
    list_pending_volunteers,
    approve_volunteer_by_id,
    change_volunteer_availability,
    assign_emergency_to_volunteer,
    respond_to_assignment,
)

from src.services.auth_service import get_jwt_claims, is_coordinator


# ==========================================
# CORS HEADERS
# ==========================================

HEADERS = {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET,POST,PATCH,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type,Authorization",
}


# ==========================================
# COMMON RESPONSE
# ==========================================

def _json_default(value):
    if isinstance(value, Decimal):
        return float(value)
    raise TypeError(f"Object of type {type(value).__name__} is not JSON serializable")


def response(status_code, data):
    return {
        "statusCode": status_code,
        "headers": HEADERS,
        "body": json.dumps(data, default=_json_default),
    }


def parse_body(event):
    body = event.get("body")

    if isinstance(body, str):
        body = json.loads(body)
    elif body is None:
        body = {}

    if not isinstance(body, dict):
        raise ValueError("Request body must be a JSON object")

    return body


def sanitize_volunteer(volunteer):
    allowed_fields = {
        "volunteerId",
        "name",
        "skills",
        "languages",
        "availability",
        "verified",
        "createdAt",
        "verifiedAt",
    }

    return {
        key: volunteer[key]
        for key in allowed_fields
        if key in volunteer
    }


# ==========================================
# EMERGENCY REPORTING
# ==========================================

def get_http_method(event):
    if not isinstance(event, dict):
        return "POST"
    method = (
        event.get("httpMethod")
        or event.get("requestContext", {}).get("http", {}).get("method")
        or "POST"
    )
    return str(method).upper()


def get_http_path(event):
    if not isinstance(event, dict):
        return ""
    return (
        event.get("path")
        or event.get("rawPath")
        or event.get("requestContext", {}).get("http", {}).get("path")
        or ""
    )


def lambda_handler(event, context):
    print("DEBUG 1: Lambda handler started", flush=True)

    method = get_http_method(event)
    if method == "OPTIONS":
        return response(200, {"ok": True})

    if method == "GET":
        try:
            from src.services.dynamodb_service import get_table, paginate
            table = get_table("EMERGENCIES_TABLE")
            items = paginate(table.scan)
            return response(200, {"emergencies": items})
        except Exception as error:
            print(
                f"DEBUG GET EMERGENCIES ERROR: {type(error).__name__}: {error}",
                flush=True,
            )
            return response(500, {"error": "Internal server error"})

    try:
        print("DEBUG 2: Parsing request body", flush=True)
        body = parse_body(event)

        print("DEBUG 3: Creating emergency", flush=True)
        emergency = create_emergency(body)

        print("DEBUG 4: Fetching available volunteers", flush=True)
        volunteers = get_available_volunteers()

        print(
            f"DEBUG 5: Volunteers fetched: {len(volunteers)}",
            flush=True,
        )

        print("DEBUG 6: Matching volunteers", flush=True)
        candidates = match_volunteers(emergency, volunteers)

        print("DEBUG 7: Building response", flush=True)

        result = {
            "emergency": emergency,
            "candidateCount": len(candidates),
            "candidates": candidates,
            "dispatchStatus": (
                "awaiting_coordinator_approval"
                if candidates
                else "no_volunteers_found"
            ),
        }

        print("DEBUG 8: Saving emergency to DynamoDB", flush=True)
        save_emergency(emergency)

        print("DEBUG 9: Preparing HTTP response", flush=True)

        return response(201, result)

    except (ValueError, TypeError, KeyError, json.JSONDecodeError) as error:
        print(f"DEBUG VALIDATION ERROR: {error}", flush=True)
        return response(400, {"error": str(error)})

    except Exception as error:
        print(
            f"DEBUG UNEXPECTED ERROR: {type(error).__name__}: {error}",
            flush=True,
        )
        return response(500, {"error": "Internal server error"})


# ==========================================
# VOLUNTEER REGISTRATION
# ==========================================

def volunteer_handler(event, context):
    if get_http_method(event) == "OPTIONS":
        return response(200, {"ok": True})

    try:
        claims = get_jwt_claims(event)
        cognito_sub = claims.get("sub")

        if not cognito_sub:
            return response(401, {
                "error": "Authentication required"
            })

        body = parse_body(event)

        volunteer = register_volunteer(body, cognito_sub)

        save_volunteer(volunteer)

        return response(201, {
            "message": "Volunteer registered successfully",
            "volunteer": {
                "volunteerId": volunteer["volunteerId"],
                "availability": volunteer["availability"],
                "verified": volunteer["verified"],
                "createdAt": volunteer["createdAt"],
            },
        })

    except (ValueError, TypeError, json.JSONDecodeError) as error:
        return response(400, {"error": str(error)})

    except ClientError as error:
        code = error.response.get("Error", {}).get("Code")
        if code == "ConditionalCheckFailedException":
            return response(409, {"error": "Volunteer already exists"})
        print(f"VOLUNTEER DYNAMODB ERROR: {repr(error)}", flush=True)
        return response(500, {"error": "Internal server error"})

    except Exception as error:
        print(f"VOLUNTEER ERROR: {repr(error)}", flush=True)
        return response(500, {"error": "Internal server error"})


# ==========================================
# COORDINATOR APIs
# ==========================================

def coordinator_handler(event, context):
    http_method = get_http_method(event)
    if http_method == "OPTIONS":
        return response(200, {"ok": True})

    if not is_coordinator(event):
        return response(403, {"error": "Coordinator access required"})

    path = get_http_path(event)
    path_parameters = event.get("pathParameters") or {}

    try:
        # GET /coordinator/volunteers/pending
        if (
            http_method == "GET"
            and path.endswith("/coordinator/volunteers/pending")
        ):
            volunteers = list_pending_volunteers()

            return response(200, {
                "volunteers": [
                    sanitize_volunteer(volunteer)
                    for volunteer in volunteers
                ]
            })

        # POST /coordinator/emergencies/{emergencyId}/assign
        if (
            http_method == "POST"
            and path.endswith("/assign")
        ):
            emergency_id = path_parameters.get("emergencyId")
            body = parse_body(event)
            volunteer_id = body.get("volunteerId")

            assignment = assign_emergency_to_volunteer(
                emergency_id,
                volunteer_id,
            )

            return response(201, {
                "message": "Volunteer assigned successfully",
                "assignment": assignment,
            })

        volunteer_id = path_parameters.get("volunteerId")

        if not volunteer_id:
            return response(400, {
                "error": "Volunteer ID is required"
            })

        # POST /coordinator/volunteers/{volunteerId}/approve
        if (
            http_method == "POST"
            and path.endswith("/approve")
        ):
            body = parse_body(event)
            availability = body.get("availability", "available")

            volunteer = approve_volunteer_by_id(
                volunteer_id,
                availability,
            )

            return response(200, {
                "message": "Volunteer approved successfully",
                "volunteer": sanitize_volunteer(volunteer),
            })

        # PATCH /coordinator/volunteers/{volunteerId}/availability
        if (
            http_method == "PATCH"
            and path.endswith("/availability")
        ):
            body = parse_body(event)
            availability = body.get("availability")

            if not availability:
                raise ValueError("Availability is required")

            volunteer = change_volunteer_availability(
                volunteer_id,
                availability,
            )

            return response(200, {
                "message": "Volunteer availability updated",
                "volunteer": sanitize_volunteer(volunteer),
            })

        return response(404, {
            "error": "Coordinator endpoint not found"
        })

    except ValueError as error:
        message = str(error)

        if message in {
            "Volunteer not found",
            "Emergency not found",
        }:
            return response(404, {"error": message})

        return response(400, {"error": message})

    except (TypeError, json.JSONDecodeError) as error:
        return response(400, {"error": str(error)})

    except ClientError as error:
        code = error.response.get("Error", {}).get("Code")

        if code in {
            "TransactionCanceledException",
            "ConditionalCheckFailedException",
        }:
            return response(409, {
                "error": "Emergency or volunteer is no longer available"
            })

        print(f"COORDINATOR DYNAMODB ERROR: {repr(error)}", flush=True)
        return response(500, {"error": "Internal server error"})

    except Exception as error:
        print(f"COORDINATOR ERROR: {repr(error)}", flush=True)
        return response(500, {"error": "Internal server error"})


# ==========================================
# VOLUNTEER ASSIGNMENT ACCEPT / REJECT
# ==========================================

def volunteer_assignment_handler(event, context):
    http_method = get_http_method(event)
    if http_method == "OPTIONS":
        return response(200, {"ok": True})

    claims = get_jwt_claims(event)
    cognito_sub = claims.get("sub")

    if not cognito_sub:
        return response(401, {
            "error": "Authentication required"
        })

    path = get_http_path(event)
    path_parameters = event.get("pathParameters") or {}

    assignment_id = path_parameters.get("assignmentId")

    if not assignment_id:
        return response(400, {
            "error": "Assignment ID is required"
        })

    if http_method != "POST":
        return response(405, {
            "error": "Method not allowed"
        })

    if path.endswith("/accept"):
        action = "accepted"

    elif path.endswith("/reject"):
        action = "rejected"

    else:
        return response(404, {
            "error": "Volunteer assignment endpoint not found"
        })

    try:
        assignment = respond_to_assignment(
            assignment_id,
            cognito_sub,
            action,
        )

        return response(200, {
            "message": (
                "Assignment accepted successfully"
                if action == "accepted"
                else "Assignment rejected successfully"
            ),
            "assignment": assignment,
        })

    except ValueError as error:
        message = str(error)

        if message == "Assignment not found":
            return response(404, {"error": message})

        if message == "Assignment has already been responded to":
            return response(409, {"error": message})

        return response(400, {"error": message})

    except ClientError as error:
        code = error.response.get("Error", {}).get("Code")

        if code in {
            "TransactionCanceledException",
            "ConditionalCheckFailedException",
        }:
            return response(409, {
                "error": (
                    "Assignment cannot be responded to "
                    "or is no longer available"
                )
            })

        print(f"ASSIGNMENT DYNAMODB ERROR: {repr(error)}", flush=True)
        return response(500, {
            "error": "Internal server error"
        })

    except Exception as error:
        print(f"ASSIGNMENT ERROR: {repr(error)}", flush=True)
        return response(500, {
            "error": "Internal server error"
        })
