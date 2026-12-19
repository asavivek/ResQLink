from decimal import Decimal
import os
from datetime import datetime, timezone
from functools import lru_cache
from typing import Any, Callable

import boto3
from botocore.config import Config
from boto3.dynamodb.conditions import Attr
from boto3.dynamodb.types import TypeSerializer


# ============================================================
# DYNAMODB CONFIGURATION
# ============================================================

DYNAMODB_CONFIG = Config(
    connect_timeout=2,
    read_timeout=3,
    retries={
        "total_max_attempts": 1,
        "mode": "standard",
    },
    tcp_keepalive=True,
)

serializer = TypeSerializer()


# ============================================================
# DYNAMODB CONNECTION
# ============================================================

@lru_cache(maxsize=3)
def get_dynamodb_resource(endpoint_url, region, access_key, secret_key):
    print("DYNAMODB DEBUG 1: Creating explicit Boto3 session", flush=True)

    session = boto3.Session(
        aws_access_key_id=access_key or None,
        aws_secret_access_key=secret_key or None,
        region_name=region,
    )

    print("DYNAMODB DEBUG 2: Boto3 session created", flush=True)

    # Explicitly typed so static analysis does not infer a narrower type
    # from the initial literal. See get_dynamodb_client() for details.
    kwargs: dict[str, Any] = {
        "config": DYNAMODB_CONFIG,
    }

    if endpoint_url:
        kwargs["endpoint_url"] = endpoint_url

    print("DYNAMODB DEBUG 3: Creating DynamoDB resource", flush=True)

    resource = session.resource("dynamodb", **kwargs)

    print("DYNAMODB DEBUG 4: DynamoDB resource created", flush=True)

    return resource


@lru_cache(maxsize=1)
def get_dynamodb_client():
    """Return a dedicated low-level DynamoDB client for transactions."""

    endpoint_url = os.environ.get("DYNAMODB_ENDPOINT_URL")
    region = os.environ.get("AWS_DEFAULT_REGION", "ap-south-1")
    access_key = os.environ.get("AWS_ACCESS_KEY_ID")
    secret_key = os.environ.get("AWS_SECRET_ACCESS_KEY")

    session = boto3.Session(
        aws_access_key_id=access_key or None,
        aws_secret_access_key=secret_key or None,
        region_name=region,
    )

    # Explicitly typed: Pylance otherwise infers dict[str, Config] from the
    # literal below and flags the later `str` assignment and the `**kwargs`
    # unpacking against session.client()'s typed overload.
    kwargs: dict[str, Any] = {"config": DYNAMODB_CONFIG}

    if endpoint_url:
        kwargs["endpoint_url"] = endpoint_url

    return session.client("dynamodb", **kwargs)


def get_table(table_environment_variable):
    print("TABLE DEBUG 1: Entered get_table", flush=True)

    table_name = os.environ.get(table_environment_variable)
    endpoint_url = os.environ.get("DYNAMODB_ENDPOINT_URL")
    region = os.environ.get("AWS_DEFAULT_REGION", "ap-south-1")

    # Only pass explicit credentials if BOTH are set; otherwise let boto3
    # fall back to its default credential chain (env, IAM role, etc.).
    access_key = os.environ.get("AWS_ACCESS_KEY_ID")
    secret_key = os.environ.get("AWS_SECRET_ACCESS_KEY")

    print(f"TABLE DEBUG 2: Table = {table_name}", flush=True)
    print(f"TABLE DEBUG 3: Endpoint = {endpoint_url}", flush=True)
    print(f"TABLE DEBUG 4: Region = {region}", flush=True)

    if not table_name:
        raise RuntimeError(
            f"Missing environment variable: {table_environment_variable}"
        )

    print("TABLE DEBUG 5: Initializing resource", flush=True)

    dynamodb = get_dynamodb_resource(
        endpoint_url,
        region,
        access_key,
        secret_key,
    )

    print("TABLE DEBUG 6: Resource initialized", flush=True)

    table = dynamodb.Table(table_name)

    print("TABLE DEBUG 7: Table object initialized", flush=True)

    return table


# ============================================================
# SHARED HELPERS
# ============================================================

def convert_floats_to_decimal(value: Any) -> Any:
    """Recursively convert Python floats into Decimal values."""

    if isinstance(value, float):
        return Decimal(str(value))

    if isinstance(value, dict):
        return {
            key: convert_floats_to_decimal(item)
            for key, item in value.items()
        }

    if isinstance(value, list):
        return [
            convert_floats_to_decimal(item)
            for item in value
        ]

    if isinstance(value, tuple):
        return tuple(
            convert_floats_to_decimal(item)
            for item in value
        )

    if isinstance(value, set):
        return {
            convert_floats_to_decimal(item)
            for item in value
        }

    return value


def serialize_item(item: dict[str, Any]) -> dict[str, Any]:
    """Convert a Python dictionary into DynamoDB AttributeValue format."""

    item = convert_floats_to_decimal(item)

    return {
        key: serializer.serialize(value)
        for key, value in item.items()
    }


def utc_now() -> str:
    return datetime.now(timezone.utc).isoformat()


def paginate(operation: Callable[..., dict[str, Any]], **kwargs: Any) -> list[dict[str, Any]]:
    """Collect all pages returned by a DynamoDB scan or query."""

    items: list[dict[str, Any]] = []

    while True:
        result = operation(**kwargs)

        items.extend(result.get("Items", []))

        last_key = result.get("LastEvaluatedKey")

        if not last_key:
            break

        # Do not mutate the caller's kwargs; create a new dict.
        kwargs = {**kwargs, "ExclusiveStartKey": last_key}

    return items


# ============================================================
# EMERGENCIES
# ============================================================

def save_emergency(emergency: dict[str, Any]) -> dict[str, Any]:
    table = get_table("EMERGENCIES_TABLE")

    print("DB: Saving emergency", flush=True)

    table.put_item(
        Item=convert_floats_to_decimal(emergency),
        ConditionExpression="attribute_not_exists(emergencyId)",
    )

    print("DB: Emergency saved", flush=True)

    return emergency


def get_emergency(emergency_id: str) -> dict[str, Any] | None:
    table = get_table("EMERGENCIES_TABLE")

    result = table.get_item(
        Key={"emergencyId": emergency_id}
    )

    return result.get("Item")


def update_emergency_status(emergency_id: str, status: str) -> dict[str, Any]:
    table = get_table("EMERGENCIES_TABLE")

    result = table.update_item(
        Key={"emergencyId": emergency_id},
        UpdateExpression="SET #status = :status",
        ConditionExpression="attribute_exists(emergencyId)",
        ExpressionAttributeNames={
            "#status": "status",
        },
        ExpressionAttributeValues={
            ":status": status,
        },
        ReturnValues="ALL_NEW",
    )

    return result["Attributes"]  # type: ignore[return-value]


# ============================================================
# VOLUNTEERS
# ============================================================

def save_volunteer(volunteer: dict[str, Any]) -> dict[str, Any]:
    table = get_table("VOLUNTEERS_TABLE")

    table.put_item(
        Item=convert_floats_to_decimal(volunteer),
        ConditionExpression="attribute_not_exists(volunteerId)",
    )

    return volunteer


def get_volunteer(volunteer_id: str) -> dict[str, Any] | None:
    table = get_table("VOLUNTEERS_TABLE")

    result = table.get_item(
        Key={"volunteerId": volunteer_id}
    )

    return result.get("Item")


def get_pending_volunteers() -> list[dict[str, Any]]:
    table = get_table("VOLUNTEERS_TABLE")

    return paginate(
        table.scan,
        FilterExpression=Attr("verified").eq(False),
    )


def approve_volunteer_in_db(approved_volunteer: dict[str, Any]) -> dict[str, Any]:
    table = get_table("VOLUNTEERS_TABLE")

    result = table.update_item(
        Key={
            "volunteerId": approved_volunteer["volunteerId"]
        },
        UpdateExpression=(
            "SET #verified = :verified, "
            "#availability = :availability, "
            "#verifiedAt = :verifiedAt"
        ),
        ConditionExpression=(
            "attribute_exists(volunteerId) "
            "AND #verified = :false"
        ),
        ExpressionAttributeNames={
            "#verified": "verified",
            "#availability": "availability",
            "#verifiedAt": "verifiedAt",
        },
        ExpressionAttributeValues={
            ":verified": True,
            ":false": False,
            ":availability": approved_volunteer["availability"],
            ":verifiedAt": approved_volunteer["verifiedAt"],
        },
        ReturnValues="ALL_NEW",
    )

    return result["Attributes"]  # type: ignore[return-value]


def update_volunteer_availability_in_db(
    volunteer_id: str,
    availability: str,
) -> dict[str, Any]:
    table = get_table("VOLUNTEERS_TABLE")

    result = table.update_item(
        Key={"volunteerId": volunteer_id},
        UpdateExpression="SET #availability = :availability",
        ConditionExpression=(
            "attribute_exists(volunteerId) "
            "AND #verified = :verified"
        ),
        ExpressionAttributeNames={
            "#availability": "availability",
            "#verified": "verified",
        },
        ExpressionAttributeValues={
            ":availability": availability,
            ":verified": True,
        },
        ReturnValues="ALL_NEW",
    )

    return result["Attributes"]  # type: ignore[return-value]


def get_available_volunteers() -> list[dict[str, Any]]:
    print("VOL DEBUG 1: Entered function", flush=True)

    table = get_table("VOLUNTEERS_TABLE")

    print("VOL DEBUG 2: DynamoDB table initialized", flush=True)

    # Push the verified filter into the query itself. NOTE: this requires
    # the AvailabilityIndex GSI to project the `verified` attribute
    # (ProjectionType: ALL, or explicitly include `verified`).
    volunteers = paginate(
        table.query,
        IndexName="AvailabilityIndex",
        KeyConditionExpression="#availability = :available",
        FilterExpression="#verified = :verified",
        ExpressionAttributeNames={
            "#availability": "availability",
            "#verified": "verified",
        },
        ExpressionAttributeValues={
            ":available": "available",
            ":verified": True,
        },
    )

    print(
        f"VOL DEBUG 3: Query returned {len(volunteers)} verified volunteers",
        flush=True,
    )

    return volunteers


# ============================================================
# ASSIGNMENTS
# ============================================================

def save_assignment(assignment: dict[str, Any]) -> dict[str, Any]:
    table = get_table("ASSIGNMENTS_TABLE")

    table.put_item(
        Item=convert_floats_to_decimal(assignment),
        ConditionExpression="attribute_not_exists(assignmentId)",
    )

    return assignment


def get_assignment(assignment_id: str) -> dict[str, Any] | None:
    table = get_table("ASSIGNMENTS_TABLE")

    result = table.get_item(
        Key={"assignmentId": assignment_id}
    )

    return result.get("Item")


def update_assignment_status(
    assignment_id: str,
    expected_status: str,
    new_status: str,
) -> dict[str, Any]:
    table = get_table("ASSIGNMENTS_TABLE")

    result = table.update_item(
        Key={"assignmentId": assignment_id},
        UpdateExpression="SET #status = :new_status",
        ConditionExpression=(
            "attribute_exists(assignmentId) "
            "AND #status = :expected_status"
        ),
        ExpressionAttributeNames={
            "#status": "status",
        },
        ExpressionAttributeValues={
            ":expected_status": expected_status,
            ":new_status": new_status,
        },
        ReturnValues="ALL_NEW",
    )

    return result["Attributes"]  # type: ignore[return-value]


# ============================================================
# ATOMIC ASSIGNMENT CREATION
# ============================================================

def create_assignment_transaction(assignment: dict[str, Any]) -> dict[str, Any]:
    """
    Atomically:
    1. Create the assignment.
    2. Mark the volunteer as busy.
    3. Mark the emergency as assigned.

    Either all three operations succeed or none do.
    """

    required_fields = {
        "assignmentId",
        "emergencyId",
        "volunteerId",
    }

    if not isinstance(assignment, dict):
        raise ValueError("Invalid assignment")

    if not required_fields.issubset(assignment):
        raise ValueError("Incomplete assignment information")

    assignments_table = get_table("ASSIGNMENTS_TABLE")
    volunteers_table = get_table("VOLUNTEERS_TABLE")
    emergencies_table = get_table("EMERGENCIES_TABLE")

    client = get_dynamodb_client()

    client.transact_write_items(
        TransactItems=[
            {
                "Put": {
                    "TableName": assignments_table.name,
                    "Item": serialize_item(assignment),
                    "ConditionExpression": (
                        "attribute_not_exists(#id)"
                    ),
                    "ExpressionAttributeNames": {
                        "#id": "assignmentId",
                    },
                }
            },
            {
                "Update": {
                    "TableName": volunteers_table.name,
                    "Key": serialize_item({
                        "volunteerId": assignment["volunteerId"],
                    }),
                    "UpdateExpression": (
                        "SET #availability = :busy"
                    ),
                    "ConditionExpression": (
                        "attribute_exists(#id) "
                        "AND #verified = :verified "
                        "AND #availability = :available"
                    ),
                    "ExpressionAttributeNames": {
                        "#id": "volunteerId",
                        "#verified": "verified",
                        "#availability": "availability",
                    },
                    "ExpressionAttributeValues": {
                        ":verified": serializer.serialize(True),
                        ":available": serializer.serialize("available"),
                        ":busy": serializer.serialize("busy"),
                    },
                }
            },
            {
                "Update": {
                    "TableName": emergencies_table.name,
                    "Key": serialize_item({
                        "emergencyId": assignment["emergencyId"],
                    }),
                    "UpdateExpression": (
                        "SET #status = :assigned"
                    ),
                    "ConditionExpression": (
                        "attribute_exists(#id) "
                        "AND #status = :pending"
                    ),
                    "ExpressionAttributeNames": {
                        "#id": "emergencyId",
                        "#status": "status",
                    },
                    "ExpressionAttributeValues": {
                        ":pending": serializer.serialize("pending"),
                        ":assigned": serializer.serialize("assigned"),
                    },
                }
            },
        ]
    )

    return assignment


# ============================================================
# VOLUNTEER ACCEPT / REJECT
# ============================================================

def respond_to_assignment_transaction(
    assignment: dict[str, Any],
    cognito_sub: str,
    action: str,
) -> dict[str, Any]:
    """
    Atomically process a volunteer's assignment response.

    ACCEPT:
        Assignment: assigned -> accepted
        Verify volunteer identity, verification and busy status.

    REJECT:
        Assignment: assigned -> rejected
        Volunteer: busy -> available
        Emergency: assigned -> pending

    All operations succeed together or none do.
    """

    if action not in {"accepted", "rejected"}:
        raise ValueError("Invalid assignment response")

    if not isinstance(cognito_sub, str) or not cognito_sub.strip():
        raise ValueError("Authenticated identity is required")

    if not isinstance(assignment, dict):
        raise ValueError("Invalid assignment")

    required_fields = {
        "assignmentId",
        "emergencyId",
        "volunteerId",
    }

    if not required_fields.issubset(assignment):
        raise ValueError("Incomplete assignment information")

    assignments_table = get_table("ASSIGNMENTS_TABLE")
    volunteers_table = get_table("VOLUNTEERS_TABLE")
    emergencies_table = get_table("EMERGENCIES_TABLE")

    client = get_dynamodb_client()

    responded_at = utc_now()

    transaction: list[dict[str, Any]] = [
        {
            "Update": {
                "TableName": assignments_table.name,
                "Key": serialize_item({
                    "assignmentId": assignment["assignmentId"],
                }),
                "UpdateExpression": (
                    "SET #status = :new_status, "
                    "#respondedAt = :responded_at"
                ),
                "ConditionExpression": (
                    "attribute_exists(#id) "
                    "AND #status = :assigned "
                    "AND #volunteerId = :volunteer_id"
                ),
                "ExpressionAttributeNames": {
                    "#id": "assignmentId",
                    "#volunteerId": "volunteerId",
                    "#status": "status",
                    "#respondedAt": "respondedAt",
                },
                "ExpressionAttributeValues": {
                    ":assigned": serializer.serialize("assigned"),
                    ":new_status": serializer.serialize(action),
                    ":volunteer_id": serializer.serialize(
                        assignment["volunteerId"]
                    ),
                    ":responded_at": serializer.serialize(
                        responded_at
                    ),
                },
            }
        }
    ]

    if action == "accepted":

        transaction.append({
            "ConditionCheck": {
                "TableName": volunteers_table.name,
                "Key": serialize_item({
                    "volunteerId": assignment["volunteerId"],
                }),
                "ConditionExpression": (
                    "#cognitoSub = :cognito_sub "
                    "AND #verified = :verified "
                    "AND #availability = :busy"
                ),
                "ExpressionAttributeNames": {
                    "#cognitoSub": "cognitoSub",
                    "#verified": "verified",
                    "#availability": "availability",
                },
                "ExpressionAttributeValues": {
                    ":cognito_sub": serializer.serialize(
                        cognito_sub.strip()
                    ),
                    ":verified": serializer.serialize(True),
                    ":busy": serializer.serialize("busy"),
                },
            }
        })

    else:

        transaction.extend([
            {
                "Update": {
                    "TableName": volunteers_table.name,
                    "Key": serialize_item({
                        "volunteerId": assignment["volunteerId"],
                    }),
                    "UpdateExpression": (
                        "SET #availability = :available"
                    ),
                    "ConditionExpression": (
                        "attribute_exists(#id) "
                        "AND #cognitoSub = :cognito_sub "
                        "AND #verified = :verified "
                        "AND #availability = :busy"
                    ),
                    "ExpressionAttributeNames": {
                        "#id": "volunteerId",
                        "#cognitoSub": "cognitoSub",
                        "#availability": "availability",
                        "#verified": "verified",
                    },
                    "ExpressionAttributeValues": {
                        ":cognito_sub": serializer.serialize(
                            cognito_sub.strip()
                        ),
                        ":verified": serializer.serialize(True),
                        ":busy": serializer.serialize("busy"),
                        ":available": serializer.serialize("available"),
                    },
                }
            },
            {
                "Update": {
                    "TableName": emergencies_table.name,
                    "Key": serialize_item({
                        "emergencyId": assignment["emergencyId"],
                    }),
                    "UpdateExpression": (
                        "SET #status = :pending"
                    ),
                    "ConditionExpression": (
                        "attribute_exists(#id) "
                        "AND #status = :assigned"
                    ),
                    "ExpressionAttributeNames": {
                        "#id": "emergencyId",
                        "#status": "status",
                    },
                    "ExpressionAttributeValues": {
                        ":assigned": serializer.serialize("assigned"),
                        ":pending": serializer.serialize("pending"),
                    },
                }
            },
        ])

    client.transact_write_items(
        TransactItems=transaction
    )

    updated_assignment = assignment.copy()
    updated_assignment["status"] = action
    updated_assignment["respondedAt"] = responded_at

    return updated_assignment