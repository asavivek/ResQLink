
from src.services.matching_service import match_volunteers


def test_matching_ranks_best_volunteer_first():
    emergency = {
        "latitude": 13.0827,
        "longitude": 80.2707,
        "requiredSkills": ["first_aid", "medical"],
        "preferredLanguage": "English",
    }

    volunteers = [
        {
            "volunteerId": "V001",
            "name": "Arun",
            "latitude": 13.0850,
            "longitude": 80.2750,
            "skills": ["first_aid", "medical"],
            "availability": "available",
            "verified": True,
            "reliabilityScore": 95,
            "languages": ["English"],
        },
        {
            "volunteerId": "V002",
            "name": "Rahul",
            "latitude": 13.0900,
            "longitude": 80.2800,
            "skills": ["first_aid"],
            "availability": "available",
            "verified": True,
            "reliabilityScore": 85,
            "languages": ["English"],
        },
    ]

    results = match_volunteers(emergency, volunteers)

    assert len(results) == 2
    assert results[0]["name"] == "Arun"
    assert results[1]["name"] == "Rahul"


def test_busy_volunteer_is_excluded():
    emergency = {
        "latitude": 13.0827,
        "longitude": 80.2707,
    }

    volunteers = [{
        "volunteerId": "V003",
        "name": "Kumar",
        "latitude": 13.0850,
        "longitude": 80.2750,
        "skills": [],
        "availability": "busy",
        "verified": True,
        "reliabilityScore": 90,
        "languages": [],
    }]

    results = match_volunteers(emergency, volunteers)

    assert len(results) == 0


def test_unverified_volunteer_is_excluded():
    emergency = {
        "latitude": 13.0827,
        "longitude": 80.2707,
    }

    volunteers = [{
        "volunteerId": "V004",
        "name": "Suresh",
        "latitude": 13.0850,
        "longitude": 80.2750,
        "skills": [],
        "availability": "available",
        "verified": False,
        "reliabilityScore": 90,
        "languages": [],
    }]

    results = match_volunteers(emergency, volunteers)

    assert len(results) == 0


def test_volunteer_outside_distance_limit_is_excluded():
    emergency = {
        "latitude": 13.0827,
        "longitude": 80.2707,
    }

    volunteers = [{
        "volunteerId": "V005",
        "name": "Far Volunteer",
        "latitude": 14.0000,
        "longitude": 80.2707,
        "skills": [],
        "availability": "available",
        "verified": True,
        "reliabilityScore": 90,
        "languages": [],
    }]

    results = match_volunteers(
        emergency,
        volunteers,
        max_distance_km=10
    )

    assert len(results) == 0
