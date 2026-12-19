import json
from unittest.mock import patch

from src.app import volunteer_assignment_handler


def make_event(method="POST", path="/volunteer/assignments/A001/accept",
               cognito_sub="user-123", assignment_id="A001"):
    return {
        "httpMethod": method,
        "path": path,
        "pathParameters": (
            {"assignmentId": assignment_id}
            if assignment_id else {}
        ),
        "requestContext": {
            "authorizer": {
                "claims": {"sub": cognito_sub} if cognito_sub else {}
            }
        },
    }


@patch("src.app.respond_to_assignment")
def test_volunteer_can_accept_assignment(mock_respond):
    mock_respond.return_value = {
        "assignmentId": "A001",
        "status": "accepted",
    }

    result = volunteer_assignment_handler(make_event(), None)
    body = json.loads(result["body"])

    assert result["statusCode"] == 200
    assert body["assignment"]["status"] == "accepted"
    mock_respond.assert_called_once_with(
        "A001", "user-123", "accepted"
    )


@patch("src.app.respond_to_assignment")
def test_volunteer_can_reject_assignment(mock_respond):
    mock_respond.return_value = {
        "assignmentId": "A001",
        "status": "rejected",
    }

    event = make_event(
        path="/volunteer/assignments/A001/reject"
    )
    result = volunteer_assignment_handler(event, None)
    body = json.loads(result["body"])

    assert result["statusCode"] == 200
    assert body["assignment"]["status"] == "rejected"
    mock_respond.assert_called_once_with(
        "A001", "user-123", "rejected"
    )


def test_unauthenticated_volunteer_is_rejected():
    result = volunteer_assignment_handler(
        make_event(cognito_sub=None), None
    )

    assert result["statusCode"] == 401


def test_missing_assignment_id_is_rejected():
    result = volunteer_assignment_handler(
        make_event(assignment_id=None), None
    )

    assert result["statusCode"] == 400


def test_invalid_assignment_endpoint_is_rejected():
    event = make_event(
        path="/volunteer/assignments/A001/invalid"
    )

    result = volunteer_assignment_handler(event, None)

    assert result["statusCode"] == 404


@patch("src.app.respond_to_assignment")
def test_already_responded_assignment_returns_conflict(mock_respond):
    mock_respond.side_effect = ValueError(
        "Assignment has already been responded to"
    )

    result = volunteer_assignment_handler(make_event(), None)

    assert result["statusCode"] == 409
