
from decimal import Decimal
import math


WEIGHTS = {
    "skills": 35,
    "distance": 25,
    "availability": 20,
    "reliability": 10,
    "language": 10,
}


def calculate_distance_km(lat1, lon1, lat2, lon2):
    """Calculate distance between two GPS coordinates using Haversine."""

    earth_radius = 6371

    lat1, lon1, lat2, lon2 = map(
        math.radians, [lat1, lon1, lat2, lon2]
    )

    dlat = lat2 - lat1
    dlon = lon2 - lon1

    a = (
        math.sin(dlat / 2) ** 2
        + math.cos(lat1)
        * math.cos(lat2)
        * math.sin(dlon / 2) ** 2
    )

    return 2 * earth_radius * math.asin(math.sqrt(a))


def match_volunteers(emergency, volunteers, max_distance_km=50):
    """Rank eligible volunteers for an emergency."""

    required_skills = set(emergency.get("requiredSkills", []))
    preferred_language = emergency.get("preferredLanguage")

    emergency_lat = emergency["latitude"]
    emergency_lon = emergency["longitude"]

    if not -90 <= emergency_lat <= 90:
        raise ValueError("Invalid emergency latitude")

    if not -180 <= emergency_lon <= 180:
        raise ValueError("Invalid emergency longitude")

    if max_distance_km <= 0:
        raise ValueError("Maximum distance must be positive")

    results = []

    for volunteer in volunteers:

        # Only verified and available volunteers are eligible.
        if not volunteer.get("verified", False):
            continue

        if volunteer.get("availability") != "available":
            continue

        skills = set(volunteer.get("skills", []))

        # Calculate skill compatibility.
        if required_skills:
            skill_score = (
                len(required_skills & skills)
                / len(required_skills)
            ) * 100
        else:
            skill_score = 100

        # Calculate geographic distance.
        distance = calculate_distance_km(
            emergency_lat,
            emergency_lon,
            volunteer["latitude"],
            volunteer["longitude"],
        )

        if distance > max_distance_km:
            continue

        distance_score = (
            1 - distance / max_distance_km
        ) * 100

        # Availability is a prerequisite, not a ranking advantage.
        availability_score = 100

        # Reliability supports both int, float and Decimal.
        reliability = volunteer.get("reliabilityScore", 50)

        if isinstance(reliability, bool) or not isinstance(
            reliability, (int, float, Decimal)
        ):
            continue

        if not 0 <= reliability <= 100:
            continue

        reliability = float(reliability)

        # Language compatibility.
        languages = set(volunteer.get("languages", []))

        if not preferred_language:
            language_score = 100
        elif preferred_language in languages:
            language_score = 100
        else:
            language_score = 0

        # Weighted matching score.
        score = (
            skill_score * WEIGHTS["skills"]
            + distance_score * WEIGHTS["distance"]
            + availability_score * WEIGHTS["availability"]
            + reliability * WEIGHTS["reliability"]
            + language_score * WEIGHTS["language"]
        ) / 100

        results.append({
            "volunteerId": volunteer["volunteerId"],
            "name": volunteer["name"],
            "distanceKm": round(distance, 2),
            "matchingScore": round(score, 2),
            "matchedSkills": sorted(required_skills & skills),
            "missingSkills": sorted(required_skills - skills),
        })

    return sorted(
        results,
        key=lambda item: item["matchingScore"],
        reverse=True,
    )