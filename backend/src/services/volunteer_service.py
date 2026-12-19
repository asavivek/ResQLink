
from datetime import datetime, timezone
from uuid import uuid4


VALID_AVAILABILITY = {"available", "busy", "offline"}


def register_volunteer(data, cognito_sub=None):
    if not isinstance(cognito_sub, str) or not cognito_sub.strip():
        raise ValueError("Authenticated Cognito identity is required")

    name = data.get("name")
    email = data.get("email")
    phone = data.get("phone")
    skills = data.get("skills", [])
    languages = data.get("languages", [])
    latitude = data.get("latitude")
    longitude = data.get("longitude")

    if not isinstance(name, str) or not name.strip():
        raise ValueError("Volunteer name is required")

    if not isinstance(email, str) or "@" not in email:
        raise ValueError("Valid email is required")

    if not isinstance(phone, str) or not phone.strip():
        raise ValueError("Phone number is required")

    if not isinstance(skills, list) or any(
        not isinstance(skill, str) or not skill.strip()
        for skill in skills
    ):
        raise ValueError("Invalid skills")

    if not isinstance(languages, list) or any(
        not isinstance(language, str) or not language.strip()
        for language in languages
    ):
        raise ValueError("Invalid languages")

    if (
        not isinstance(latitude, (int, float))
        or isinstance(latitude, bool)
        or not -90 <= latitude <= 90
    ):
        raise ValueError("Invalid latitude")

    if (
        not isinstance(longitude, (int, float))
        or isinstance(longitude, bool)
        or not -180 <= longitude <= 180
    ):
        raise ValueError("Invalid longitude")

    return {
        "volunteerId": str(uuid4()),
        "cognitoSub": cognito_sub.strip(),
        "name": name.strip(),
        "email": email.strip().lower(),
        "phone": phone.strip(),
        "skills": [skill.strip().lower() for skill in skills],
        "languages": [language.strip() for language in languages],
        "latitude": latitude,
        "longitude": longitude,
        "availability": "offline",
        "verified": False,
        "reliabilityScore": 50,
        "createdAt": datetime.now(timezone.utc).isoformat(),
    }


def approve_volunteer(volunteer, availability="available"):
    if not isinstance(volunteer, dict):
        raise ValueError("Invalid volunteer record")

    if not volunteer.get("volunteerId"):
        raise ValueError("Volunteer ID is required")

    if availability not in VALID_AVAILABILITY:
        raise ValueError("Invalid availability status")

    if volunteer.get("verified") is True:
        raise ValueError("Volunteer is already verified")

    approved_volunteer = volunteer.copy()
    approved_volunteer["verified"] = True
    approved_volunteer["availability"] = availability
    approved_volunteer["verifiedAt"] = datetime.now(
        timezone.utc
    ).isoformat()

    return approved_volunteer


def update_volunteer_availability(volunteer, availability):
    if not isinstance(volunteer, dict):
        raise ValueError("Invalid volunteer record")

    if availability not in VALID_AVAILABILITY:
        raise ValueError("Invalid availability status")

    if volunteer.get("verified") is not True:
        raise ValueError("Volunteer must be verified first")

    updated_volunteer = volunteer.copy()
    updated_volunteer["availability"] = availability
    updated_volunteer["updatedAt"] = datetime.now(
        timezone.utc
    ).isoformat()

    return updated_volunteer
