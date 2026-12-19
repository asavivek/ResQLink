
import pytest
from src.services.emergency_service import create_emergency


def valid_emergency():
    return {
        "category": "medical",
        "priority": "critical",
        "description": "An injured person needs medical assistance",
        "latitude": 13.0827,
        "longitude": 80.2707,
    }


def test_create_emergency_success():
    result = create_emergency(valid_emergency())

    assert result["category"] == "medical"
    assert result["priority"] == "critical"
    assert result["status"] == "pending"
    assert "emergencyId" in result
    assert "createdAt" in result


def test_invalid_category():
    data = valid_emergency()
    data["category"] = "invalid"

    with pytest.raises(ValueError):
        create_emergency(data)


def test_invalid_priority():
    data = valid_emergency()
    data["priority"] = "urgent"

    with pytest.raises(ValueError):
        create_emergency(data)


def test_empty_description():
    data = valid_emergency()
    data["description"] = ""

    with pytest.raises(ValueError):
        create_emergency(data)


def test_missing_location():
    data = valid_emergency()
    data["latitude"] = None

    with pytest.raises(ValueError):
        create_emergency(data)


def test_invalid_latitude():
    data = valid_emergency()
    data["latitude"] = 100

    with pytest.raises(ValueError):
        create_emergency(data)


def test_invalid_longitude():
    data = valid_emergency()
    data["longitude"] = 200

    with pytest.raises(ValueError):
        create_emergency(data)
