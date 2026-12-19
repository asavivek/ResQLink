
from src.services.dispatch_service import process_emergency


def test_dispatch_returns_ranked_candidates():
    emergency = {
        "category": "medical",
        "priority": "critical",
        "description": "Injured person needs help",
        "latitude": 13.0827,
        "longitude": 80.2707,
        "requiredSkills": ["first_aid", "medical"],
        "preferredLanguage": "English",
    }

    volunteers = [{
        "volunteerId": "V001",
        "name": "Arun",
        "latitude": 13.0850,
        "longitude": 80.2750,
        "skills": ["first_aid", "medical"],
        "availability": "available",
        "verified": True,
        "reliabilityScore": 95,
        "languages": ["English"],
    }]

    result = process_emergency(emergency, volunteers)

    assert result["candidateCount"] == 1
    assert result["candidates"][0]["name"] == "Arun"
    assert result["dispatchStatus"] == "awaiting_coordinator_approval"


def test_dispatch_when_no_volunteers_available():
    emergency = {
        "category": "medical",
        "priority": "critical",
        "description": "Injured person needs help",
        "latitude": 13.0827,
        "longitude": 80.2707,
    }

    result = process_emergency(emergency, [])

    assert result["candidateCount"] == 0
    assert result["dispatchStatus"] == "no_volunteers_found"
