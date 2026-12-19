
import pytest

from src.services.volunteer_service import (
    register_volunteer,
    approve_volunteer,
    update_volunteer_availability,
)


VALID_VOLUNTEER = {
    "name": "Alex Kumar",
    "email": "alex@example.com",
    "phone": "+919876543210",
    "skills": ["Medical", "First Aid"],
    "languages": ["English", "Hindi"],
    "latitude": 13.0827,
    "longitude": 80.2707,
}


def test_register_volunteer_success():
    volunteer = register_volunteer(VALID_VOLUNTEER, "test-cognito-sub-123")

    assert volunteer["name"] == "Alex Kumar"
    assert volunteer["email"] == "alex@example.com"
    assert volunteer["skills"] == ["medical", "first aid"]
    assert volunteer["availability"] == "offline"
    assert volunteer["verified"] is False
    assert volunteer["reliabilityScore"] == 50
    assert volunteer["volunteerId"]


def test_register_volunteer_missing_name():
    data = VALID_VOLUNTEER.copy()
    data["name"] = ""

    with pytest.raises(ValueError):
        register_volunteer(data)


def test_register_volunteer_invalid_email():
    data = VALID_VOLUNTEER.copy()
    data["email"] = "invalid-email"

    with pytest.raises(ValueError):
        register_volunteer(data)


def test_register_volunteer_invalid_latitude():
    data = VALID_VOLUNTEER.copy()
    data["latitude"] = 100

    with pytest.raises(ValueError):
        register_volunteer(data)


def test_register_volunteer_invalid_skills():
    data = VALID_VOLUNTEER.copy()
    data["skills"] = "medical"

    with pytest.raises(ValueError):
        register_volunteer(data)


def test_approve_volunteer_success():
    volunteer = register_volunteer(VALID_VOLUNTEER, "test-cognito-sub-123")

    approved = approve_volunteer(volunteer)

    assert approved["verified"] is True
    assert approved["availability"] == "available"
    assert "verifiedAt" in approved


def test_approve_volunteer_custom_availability():
    volunteer = register_volunteer(VALID_VOLUNTEER, "test-cognito-sub-123")

    approved = approve_volunteer(volunteer, "busy")

    assert approved["verified"] is True
    assert approved["availability"] == "busy"


def test_approve_volunteer_invalid_availability():
    volunteer = register_volunteer(VALID_VOLUNTEER, "test-cognito-sub-123")

    with pytest.raises(ValueError):
        approve_volunteer(volunteer, "invalid")


def test_approve_volunteer_already_verified():
    volunteer = register_volunteer(VALID_VOLUNTEER, "test-cognito-sub-123")
    approved = approve_volunteer(volunteer)

    with pytest.raises(ValueError):
        approve_volunteer(approved)


def test_update_availability_success():
    volunteer = register_volunteer(VALID_VOLUNTEER, "test-cognito-sub-123")
    approved = approve_volunteer(volunteer)

    updated = update_volunteer_availability(
        approved, "busy"
    )

    assert updated["availability"] == "busy"
    assert updated["verified"] is True
    assert "updatedAt" in updated


def test_update_availability_unverified_volunteer():
    volunteer = register_volunteer(VALID_VOLUNTEER, "test-cognito-sub-123")

    with pytest.raises(ValueError):
        update_volunteer_availability(
            volunteer, "available"
        )


def test_update_availability_invalid_status():
    volunteer = register_volunteer(VALID_VOLUNTEER, "test-cognito-sub-123")
    approved = approve_volunteer(volunteer)

    with pytest.raises(ValueError):
        update_volunteer_availability(
            approved, "invalid"
        )

