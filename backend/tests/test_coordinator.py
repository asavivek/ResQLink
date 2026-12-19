
from unittest.mock import patch
import pytest

from src.services.coordinator_service import (
    list_pending_volunteers,
    approve_volunteer_by_id,
    change_volunteer_availability,
)


SAMPLE_VOLUNTEER = {
    "volunteerId": "V001",
    "name": "Alex Kumar",
    "verified": False,
    "availability": "offline",
    "skills": ["medical"],
    "latitude": 13.0827,
    "longitude": 80.2707,
    "reliabilityScore": 50,
}


@patch("src.services.coordinator_service.get_pending_volunteers")
def test_list_pending_volunteers(mock_get):
    mock_get.return_value = [SAMPLE_VOLUNTEER]

    result = list_pending_volunteers()

    assert len(result) == 1
    assert result[0]["volunteerId"] == "V001"
    mock_get.assert_called_once()


@patch("src.services.coordinator_service.approve_volunteer_in_db")
@patch("src.services.coordinator_service.get_volunteer")
def test_approve_volunteer_success(mock_get, mock_approve):
    mock_get.return_value = SAMPLE_VOLUNTEER

    approved = SAMPLE_VOLUNTEER.copy()
    approved["verified"] = True
    approved["availability"] = "available"
    mock_approve.return_value = approved

    result = approve_volunteer_by_id("V001")

    assert result["verified"] is True
    assert result["availability"] == "available"
    mock_approve.assert_called_once()


@patch("src.services.coordinator_service.get_volunteer")
def test_approve_volunteer_not_found(mock_get):
    mock_get.return_value = None

    with pytest.raises(ValueError, match="Volunteer not found"):
        approve_volunteer_by_id("UNKNOWN")


@patch("src.services.coordinator_service.update_volunteer_availability_in_db")
@patch("src.services.coordinator_service.get_volunteer")
def test_change_availability_success(mock_get, mock_update):
    volunteer = SAMPLE_VOLUNTEER.copy()
    volunteer["verified"] = True
    volunteer["availability"] = "available"
    mock_get.return_value = volunteer

    updated = volunteer.copy()
    updated["availability"] = "busy"
    mock_update.return_value = updated

    result = change_volunteer_availability("V001", "busy")

    assert result["availability"] == "busy"
    mock_update.assert_called_once_with("V001", "busy")


@patch("src.services.coordinator_service.get_volunteer")
def test_change_availability_unverified(mock_get):
    mock_get.return_value = SAMPLE_VOLUNTEER

    with pytest.raises(ValueError, match="must be verified"):
        change_volunteer_availability("V001", "available")


@patch("src.services.coordinator_service.get_volunteer")
def test_approve_volunteer_empty_id(mock_get):
    with pytest.raises(ValueError, match="Volunteer ID is required"):
        approve_volunteer_by_id("")

    mock_get.assert_not_called()
