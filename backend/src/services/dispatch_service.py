
from src.services.emergency_service import create_emergency
from src.services.matching_service import match_volunteers


def process_emergency(data, volunteers, max_distance_km=50):
    # Step 1: Create and validate the emergency.
    emergency = create_emergency(data)

    # Step 2: Find and rank eligible volunteers.
    candidates = match_volunteers(
        emergency,
        volunteers,
        max_distance_km
    )

    # Step 3: Return candidates for coordinator approval.
    return {
        "emergency": emergency,
        "candidateCount": len(candidates),
        "candidates": candidates,
        "dispatchStatus": (
            "awaiting_coordinator_approval"
            if candidates
            else "no_volunteers_found"
        ),
    }
