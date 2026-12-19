
import json
from unittest.mock import patch

from src.app import coordinator_handler


def make_event(method, path, groups=None, body=None, path_parameters=None):
    return {
        "httpMethod": method,
        "path": path,
        "body": json.dumps(body) if body is not None else None,
        "pathParameters": path_parameters or {},
        "requestContext": {
            "authorizer": {
                "claims": {
                    "cognito:groups": groups or []
                }
            }
        },
    }


def test_non_coordinator_is_rejected():
    event = make_event(
        "GET",
        "/coordinator/volunteers/pending",
        groups=["volunteer"],
    )
    result = coordinator_handler(event, None)
    assert result["statusCode"] == 403


def test_missing_group_is_rejected():
    event = make_event(
        "GET",
        "/coordinator/volunteers/pending",
    )
    result = coordinator_handler(event, None)
    assert result["statusCode"] == 403


@patch("src.app.list_pending_volunteers")
def test_coordinator_can_list_pending_volunteers(mock_list):
    mock_list.return_value = [{"volunteerId": "V001"}]

    event = make_event(
        "GET",
        "/coordinator/volunteers/pending",
        groups=["coordinator"],
    )
    result = coordinator_handler(event, None)

    assert result["statusCode"] == 200
    assert json.loads(result["body"])["volunteers"][0]["volunteerId"] == "V001"


@patch("src.app.approve_volunteer_by_id")
def test_coordinator_can_approve_volunteer(mock_approve):
    mock_approve.return_value = {
        "volunteerId": "V001",
        "verified": True,
    }

    event = make_event(
        "POST",
        "/coordinator/volunteers/V001/approve",
        groups=["coordinator"],
        body={"availability": "available"},
        path_parameters={"volunteerId": "V001"},
    )
    result = coordinator_handler(event, None)

    assert result["statusCode"] == 200
    mock_approve.assert_called_once_with("V001", "available")


@patch("src.app.change_volunteer_availability")
def test_coordinator_can_update_availability(mock_update):
    mock_update.return_value = {
        "volunteerId": "V001",
        "availability": "busy",
    }

    event = make_event(
        "PATCH",
        "/coordinator/volunteers/V001/availability",
        groups=["coordinator"],
        body={"availability": "busy"},
        path_parameters={"volunteerId": "V001"},
    )
    result = coordinator_handler(event, None)

    assert result["statusCode"] == 200
    mock_update.assert_called_once_with("V001", "busy")


@patch("src.app.assign_emergency_to_volunteer")
def test_coordinator_can_assign_emergency(mock_assign):
    mock_assign.return_value = {
        "assignmentId": "A001",
        "emergencyId": "E001",
        "volunteerId": "V001",
        "status": "assigned",
    }

    event = make_event(
        "POST",
        "/coordinator/emergencies/E001/assign",
        groups=["coordinator"],
        body={"volunteerId": "V001"},
        path_parameters={"emergencyId": "E001"},
    )
    result = coordinator_handler(event, None)

    assert result["statusCode"] == 201
    assert json.loads(result["body"])["assignment"]["assignmentId"] == "A001"
    mock_assign.assert_called_once_with("E001", "V001")


def test_non_coordinator_cannot_assign_emergency():
    event = make_event(
        "POST",
        "/coordinator/emergencies/E001/assign",
        groups=["volunteer"],
        body={"volunteerId": "V001"},
        path_parameters={"emergencyId": "E001"},
    )
    result = coordinator_handler(event, None)

    assert result["statusCode"] == 403


@patch("src.app.assign_emergency_to_volunteer")
def test_assignment_rejects_missing_volunteer_id(mock_assign):
    event = make_event(
        "POST",
        "/coordinator/emergencies/E001/assign",
        groups=["coordinator"],
        body={},
        path_parameters={"emergencyId": "E001"},
    )
    result = coordinator_handler(event, None)

    assert result["statusCode"] == 400
    mock_assign.assert_called_once_with("E001", None)


@patch("src.app.assign_emergency_to_volunteer")
def test_assignment_rejects_missing_emergency_id(mock_assign):
    event = make_event(
        "POST",
        "/coordinator/emergencies//assign",
        groups=["coordinator"],
        body={"volunteerId": "V001"},
        path_parameters={},
    )
    result = coordinator_handler(event, None)

    assert result["statusCode"] == 400
    mock_assign.assert_called_once_with(None, "V001")
