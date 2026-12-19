
import json
from unittest.mock import patch

from src.app import lambda_handler, volunteer_handler


VALID_REQUEST = {
    "category": "medical",
    "priority": "high",
    "description": "A person needs medical assistance",
    "latitude": 13.0827,
    "longitude": 80.2707,
    "requiredSkills": ["medical"],
    "preferredLanguage": "English",
}

SAMPLE_VOLUNTEERS = [
    {
        "volunteerId": "V001",
        "name": "Test Volunteer",
        "verified": True,
        "availability": "available",
        "skills": ["medical"],
        "latitude": 13.0830,
        "longitude": 80.2710,
        "reliabilityScore": 95,
        "languages": ["English"],
    }
]


@patch("src.app.save_emergency")
@patch("src.app.get_available_volunteers")
def test_lambda_success(mock_volunteers, mock_save):
    mock_volunteers.return_value = SAMPLE_VOLUNTEERS

    response = lambda_handler(
        {"body": json.dumps(VALID_REQUEST)}, None
    )

    body = json.loads(response["body"])

    assert response["statusCode"] == 201
    assert body["candidateCount"] == 1
    assert body["candidates"][0]["volunteerId"] == "V001"
    assert body["dispatchStatus"] == "awaiting_coordinator_approval"

    mock_save.assert_called_once()


@patch("src.app.get_available_volunteers")
def test_lambda_invalid_request(mock_volunteers):
    invalid_request = VALID_REQUEST.copy()
    invalid_request["category"] = "invalid_category"

    response = lambda_handler(
        authenticated_event(json.dumps(invalid_request)), None
    )

    assert response["statusCode"] == 400
    mock_volunteers.assert_not_called()


@patch("src.app.get_available_volunteers")
def test_lambda_invalid_json(mock_volunteers):
    response = lambda_handler(
        authenticated_event("{invalid json"), None
    )

    assert response["statusCode"] == 400
    mock_volunteers.assert_not_called()


@patch("src.app.get_available_volunteers")
def test_lambda_database_error(mock_volunteers):
    mock_volunteers.side_effect = RuntimeError(
        "Database unavailable"
    )

    response = lambda_handler(
        {"body": json.dumps(VALID_REQUEST)}, None
    )

    assert response["statusCode"] == 500


@patch("src.app.save_emergency")
@patch("src.app.get_available_volunteers")
def test_lambda_no_volunteers(mock_volunteers, mock_save):
    mock_volunteers.return_value = []

    response = lambda_handler(
        {"body": json.dumps(VALID_REQUEST)}, None
    )

    body = json.loads(response["body"])

    assert response["statusCode"] == 201
    assert body["candidateCount"] == 0
    assert body["dispatchStatus"] == "no_volunteers_found"

    mock_save.assert_called_once()


# Volunteer registration tests


VALID_VOLUNTEER_REQUEST = {
    "name": "Test Volunteer",
    "email": "volunteer@example.com",
    "phone": "9876543210",
    "skills": ["medical", "first aid"],
    "languages": ["English"],
    "latitude": 13.0827,
    "longitude": 80.2707,
}


def authenticated_event(body):
    return {
        "body": body,
        "requestContext": {
            "authorizer": {
                "claims": {
                    "sub": "test-cognito-sub-123"
                }
            }
        }
    }



@patch("src.app.save_volunteer")
def test_volunteer_handler_success(mock_save):
    response = volunteer_handler(
        authenticated_event(json.dumps(VALID_VOLUNTEER_REQUEST)), None
    )

    body = json.loads(response["body"])
    volunteer = body["volunteer"]

    assert response["statusCode"] == 201
    assert body["message"] == "Volunteer registered successfully"
    assert "volunteerId" in volunteer
    assert volunteer["availability"] == "offline"
    assert volunteer["verified"] is False

    # Personal information must not be returned.
    assert "name" not in volunteer
    assert "email" not in volunteer
    assert "phone" not in volunteer

    mock_save.assert_called_once()


@patch("src.app.save_volunteer")
def test_volunteer_handler_invalid_request(mock_save):
    invalid_request = VALID_VOLUNTEER_REQUEST.copy()
    invalid_request["name"] = ""

    response = volunteer_handler(
        authenticated_event(json.dumps(invalid_request)), None
    )

    assert response["statusCode"] == 400
    mock_save.assert_not_called()


@patch("src.app.save_volunteer")
def test_volunteer_handler_invalid_json(mock_save):
    response = volunteer_handler(
        authenticated_event("{invalid json"), None
    )

    assert response["statusCode"] == 400
    mock_save.assert_not_called()


@patch("src.app.save_volunteer")
def test_volunteer_handler_database_error(mock_save):
    mock_save.side_effect = RuntimeError(
        "Database unavailable"
    )

    response = volunteer_handler(
        authenticated_event(json.dumps(VALID_VOLUNTEER_REQUEST)), None
    )

    assert response["statusCode"] == 500


@patch("src.app.save_volunteer")
def test_volunteer_handler_response_structure(mock_save):
    response = volunteer_handler(
        authenticated_event(json.dumps(VALID_VOLUNTEER_REQUEST)), None
    )

    body = json.loads(response["body"])
    volunteer = body["volunteer"]

    assert response["statusCode"] == 201

    expected_fields = {
        "volunteerId",
        "availability",
        "verified",
        "createdAt",
    }

    assert set(volunteer.keys()) == expected_fields

    assert "email" not in volunteer
    assert "phone" not in volunteer
    assert "name" not in volunteer
    assert "skills" not in volunteer
    assert "reliabilityScore" not in volunteer

