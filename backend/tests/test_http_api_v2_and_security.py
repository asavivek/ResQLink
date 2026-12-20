from decimal import Decimal
import json
from unittest.mock import MagicMock, patch

from botocore.exceptions import ClientError

from src.app import (
    coordinator_handler,
    lambda_handler,
    volunteer_assignment_handler,
    volunteer_handler,
)


def _v2_event(method, path, body=None, claims=None, path_params=None):
    event = {
        "rawPath": path,
        "requestContext": {
            "http": {"method": method, "path": path},
        },
    }
    if body is not None:
        event["body"] = json.dumps(body) if isinstance(body, dict) else body
    if claims is not None:
        event["requestContext"]["authorizer"] = {"jwt": {"claims": claims}}
    if path_params is not None:
        event["pathParameters"] = path_params
    return event


def _conditional_error():
    return ClientError(
        {"Error": {"Code": "ConditionalCheckFailedException", "Message": "Condition failed"}},
        "PutItem",
    )


# --- Emergency Lambda ---

def test_emergency_options_preflight_v2():
    res = lambda_handler(_v2_event("OPTIONS", "/emergencies"), None)
    assert res["statusCode"] == 200
    assert json.loads(res["body"]) == {"ok": True}
    assert res["headers"]["Access-Control-Allow-Origin"] == "*"


@patch("src.services.dynamodb_service.paginate")
@patch("src.services.dynamodb_service.get_table")
def test_emergency_get_empty_database(mock_get_table, mock_paginate):
    mock_get_table.return_value = MagicMock()
    mock_paginate.return_value = []

    res = lambda_handler(_v2_event("GET", "/emergencies"), None)
    assert res["statusCode"] == 200
    assert json.loads(res["body"]) == {"emergencies": []}


@patch("src.services.dynamodb_service.paginate")
@patch("src.services.dynamodb_service.get_table")
def test_emergency_get_serializes_decimal(mock_get_table, mock_paginate):
    mock_get_table.return_value = MagicMock()
    mock_paginate.return_value = [
        {"emergencyId": "em-1", "latitude": Decimal("13.0827"), "longitude": Decimal("80.2707")}
    ]

    res = lambda_handler(_v2_event("GET", "/emergencies"), None)
    assert res["statusCode"] == 200
    data = json.loads(res["body"])
    assert data["emergencies"][0]["latitude"] == 13.0827
    assert isinstance(data["emergencies"][0]["latitude"], float)


@patch("src.services.dynamodb_service.get_table", side_effect=RuntimeError("boom"))
def test_emergency_get_dynamodb_failure(mock_get_table):
    res = lambda_handler(_v2_event("GET", "/emergencies"), None)
    assert res["statusCode"] == 500
    assert json.loads(res["body"]) == {"error": "Internal server error"}


def test_emergency_post_missing_coordinates_returns_400():
    event = _v2_event(
        "POST",
        "/emergencies",
        body={"category": "medical", "priority": "high", "description": "Need help"},
    )
    res = lambda_handler(event, None)
    assert res["statusCode"] == 400


# --- Volunteer Lambda ---

def test_volunteer_options_preflight_v2():
    res = volunteer_handler(_v2_event("OPTIONS", "/volunteers"), None)
    assert res["statusCode"] == 200


@patch("src.app.save_volunteer")
def test_volunteer_v2_jwt_claims_success(mock_save):
    event = _v2_event(
        "POST",
        "/volunteers",
        claims={"sub": "user-sub-123"},
        body={
            "name": "Test Volunteer",
            "email": "vol@example.com",
            "phone": "+919840011223",
            "skills": ["medical"],
            "languages": ["English"],
            "latitude": 13.08,
            "longitude": 80.27,
        },
    )
    res = volunteer_handler(event, None)
    assert res["statusCode"] == 201
    mock_save.assert_called_once()


def test_volunteer_missing_auth_returns_401():
    event = _v2_event("POST", "/volunteers", body={"name": "No Auth"})
    res = volunteer_handler(event, None)
    assert res["statusCode"] == 401


@patch("src.app.save_volunteer", side_effect=_conditional_error())
def test_volunteer_duplicate_returns_409(mock_save):
    event = _v2_event(
        "POST",
        "/volunteers",
        claims={"sub": "user-sub-dup"},
        body={
            "name": "Dup Volunteer",
            "email": "dup@example.com",
            "phone": "+919840011223",
            "skills": ["medical"],
            "languages": ["English"],
            "latitude": 13.08,
            "longitude": 80.27,
        },
    )
    res = volunteer_handler(event, None)
    assert res["statusCode"] == 409


# --- Coordinator Lambda ---

def test_coordinator_options_preflight_v2():
    res = coordinator_handler(_v2_event("OPTIONS", "/coordinator/volunteers/pending"), None)
    assert res["statusCode"] == 200


@patch("src.app.list_pending_volunteers")
def test_coordinator_v2_stringified_group_allowed(mock_list):
    mock_list.return_value = []
    event = _v2_event(
        "GET",
        "/coordinator/volunteers/pending",
        claims={"sub": "coord-1", "cognito:groups": "[coordinator]"},
    )
    res = coordinator_handler(event, None)
    assert res["statusCode"] == 200
    assert json.loads(res["body"]) == {"volunteers": []}


def test_coordinator_citizen_rejected_403():
    event = _v2_event(
        "GET",
        "/coordinator/volunteers/pending",
        claims={"sub": "cit-1", "cognito:groups": ["citizen"]},
    )
    res = coordinator_handler(event, None)
    assert res["statusCode"] == 403


def test_coordinator_missing_volunteer_id_returns_400():
    event = _v2_event(
        "POST",
        "/coordinator/volunteers//approve",
        claims={"sub": "coord-1", "cognito:groups": ["COORDINATOR"]},
    )
    res = coordinator_handler(event, None)
    assert res["statusCode"] == 400


# --- Volunteer Assignment Lambda ---

def test_assignment_options_preflight_v2():
    res = volunteer_assignment_handler(
        _v2_event("OPTIONS", "/volunteer/assignments/a1/accept"), None
    )
    assert res["statusCode"] == 200


@patch("src.app.respond_to_assignment")
def test_assignment_v2_accept_and_reject(mock_respond):
    mock_respond.return_value = {"assignmentId": "a1", "status": "accepted"}
    res = volunteer_assignment_handler(
        _v2_event(
            "POST",
            "/volunteer/assignments/a1/accept",
            claims={"sub": "vol-sub-1"},
            path_params={"assignmentId": "a1"},
        ),
        None,
    )
    assert res["statusCode"] == 200
    mock_respond.assert_called_with("a1", "vol-sub-1", "accepted")

    mock_respond.return_value = {"assignmentId": "a1", "status": "rejected"}
    res_rej = volunteer_assignment_handler(
        _v2_event(
            "POST",
            "/volunteer/assignments/a1/reject",
            claims={"sub": "vol-sub-1"},
            path_params={"assignmentId": "a1"},
        ),
        None,
    )
    assert res_rej["statusCode"] == 200
    mock_respond.assert_called_with("a1", "vol-sub-1", "rejected")


def test_assignment_invalid_http_method_returns_405():
    res = volunteer_assignment_handler(
        _v2_event(
            "GET",
            "/volunteer/assignments/a1/accept",
            claims={"sub": "vol-sub-1"},
            path_params={"assignmentId": "a1"},
        ),
        None,
    )
    assert res["statusCode"] == 405


@patch("src.app.respond_to_assignment", side_effect=_conditional_error())
def test_assignment_wrong_owner_or_state_returns_409(mock_respond):
    res = volunteer_assignment_handler(
        _v2_event(
            "POST",
            "/volunteer/assignments/a1/accept",
            claims={"sub": "other-volunteer-sub"},
            path_params={"assignmentId": "a1"},
        ),
        None,
    )
    assert res["statusCode"] == 409
