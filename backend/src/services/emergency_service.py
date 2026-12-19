
from datetime import datetime, timezone
from uuid import uuid4


VALID_CATEGORIES = {
    "medical",
    "food",
    "shelter",
    "rescue",
    "transport",
}

VALID_PRIORITIES = {"low", "medium", "high", "critical"}


def create_emergency(data: dict) -> dict:
    category = data.get("category", "").lower()
    priority = data.get("priority", "medium").lower()
    description = data.get("description", "").strip()
    latitude = data.get("latitude")
    longitude = data.get("longitude")

    required_skills = data.get("requiredSkills", [])
    preferred_language = data.get("preferredLanguage")

    if category not in VALID_CATEGORIES:
        raise ValueError("Invalid emergency category")

    if priority not in VALID_PRIORITIES:
        raise ValueError("Invalid emergency priority")

    if not description:
        raise ValueError("Emergency description is required")

    if latitude is None or longitude is None:
        raise ValueError("Emergency location is required")

    if not -90 <= latitude <= 90:
        raise ValueError("Invalid latitude")

    if not -180 <= longitude <= 180:
        raise ValueError("Invalid longitude")

    if not isinstance(required_skills, list) or any(
        not isinstance(skill, str) or not skill.strip()
        for skill in required_skills
    ):
        raise ValueError("Invalid required skills")

    if preferred_language is not None and (
        not isinstance(preferred_language, str)
        or not preferred_language.strip()
    ):
        raise ValueError("Invalid preferred language")

    return {
        "emergencyId": str(uuid4()),
        "category": category,
        "priority": priority,
        "description": description,
        "latitude": latitude,
        "longitude": longitude,
        "requiredSkills": required_skills,
        "preferredLanguage": preferred_language,
        "status": "pending",
        "createdAt": datetime.now(timezone.utc).isoformat(),
    }
