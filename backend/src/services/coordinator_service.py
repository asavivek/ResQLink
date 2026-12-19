from datetime import datetime, timezone
from uuid import uuid4

from src.services.dynamodb_service import (
    get_volunteer,
    get_emergency,
    get_assignment,
    get_pending_volunteers,
    approve_volunteer_in_db,
    update_volunteer_availability_in_db,
    create_assignment_transaction,
    respond_to_assignment_transaction,
)

from src.services.volunteer_service import (
    approve_volunteer,
    update_volunteer_availability,
)


def list_pending_volunteers():
    return get_pending_volunteers()


def approve_volunteer_by_id(volunteer_id, availability="available"):
    if not isinstance(volunteer_id, str) or not volunteer_id.strip():
        raise ValueError("Volunteer ID is required")

    volunteer = get_volunteer(volunteer_id)

    if volunteer is None:
        raise ValueError("Volunteer not found")

    approved = approve_volunteer(volunteer, availability)

    return approve_volunteer_in_db(approved)


def change_volunteer_availability(volunteer_id, availability):
    if not isinstance(volunteer_id, str) or not volunteer_id.strip():
        raise ValueError("Volunteer ID is required")

    volunteer = get_volunteer(volunteer_id)

    if volunteer is None:
        raise ValueError("Volunteer not found")

    updated = update_volunteer_availability(
        volunteer,
        availability,
    )

    return update_volunteer_availability_in_db(
        volunteer_id,
        updated["availability"],
    )


def assign_emergency_to_volunteer(emergency_id, volunteer_id):
    if not isinstance(emergency_id, str) or not emergency_id.strip():
        raise ValueError("Emergency ID is required")

    if not isinstance(volunteer_id, str) or not volunteer_id.strip():
        raise ValueError("Volunteer ID is required")

    emergency = get_emergency(emergency_id)

    if emergency is None:
        raise ValueError("Emergency not found")

    if emergency.get("status") != "pending":
        raise ValueError("Emergency is not pending")

    volunteer = get_volunteer(volunteer_id)

    if volunteer is None:
        raise ValueError("Volunteer not found")

    if volunteer.get("verified") is not True:
        raise ValueError("Volunteer is not verified")

    if volunteer.get("availability") != "available":
        raise ValueError("Volunteer is not available")

    assignment = {
        "assignmentId": str(uuid4()),
        "emergencyId": emergency_id,
        "volunteerId": volunteer_id,
        "status": "assigned",
        "createdAt": datetime.now(timezone.utc).isoformat(),
    }

    create_assignment_transaction(assignment)

    return assignment


def respond_to_assignment(assignment_id, cognito_sub, action):
    if not isinstance(assignment_id, str) or not assignment_id.strip():
        raise ValueError("Assignment ID is required")

    if not isinstance(cognito_sub, str) or not cognito_sub.strip():
        raise ValueError("Authenticated identity is required")

    if not isinstance(action, str) or action not in {"accepted", "rejected"}:
        raise ValueError("Invalid assignment response")

    assignment = get_assignment(assignment_id)

    if assignment is None:
        raise ValueError("Assignment not found")

    if assignment.get("status") != "assigned":
        raise ValueError("Assignment has already been responded to")

    return respond_to_assignment_transaction(
        assignment,
        cognito_sub,
        action,
    )