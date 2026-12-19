from types import SimpleNamespace
from unittest.mock import Mock, patch

import pytest

from src.services.dynamodb_service import (
    create_assignment_transaction,
    respond_to_assignment_transaction,
)


@pytest.fixture
def assignment():
    return {
        "assignmentId": "A001",
        "emergencyId": "E001",
        "volunteerId": "V001",
        "status": "assigned",
        "createdAt": "2026-12-17T10:00:00+00:00",
    }


def create_mock_tables():
    client = Mock()

    assignments_table = SimpleNamespace(
        name="Assignments",
        meta=SimpleNamespace(client=client),
    )

    volunteers_table = SimpleNamespace(
        name="Volunteers",
        meta=SimpleNamespace(client=client),
    )

    emergencies_table = SimpleNamespace(
        name="Emergencies",
        meta=SimpleNamespace(client=client),
    )

    return (
        client,
        assignments_table,
        volunteers_table,
        emergencies_table,
    )


@patch("src.services.dynamodb_service.get_dynamodb_client")
@patch("src.services.dynamodb_service.get_table")
def test_assignment_transaction_writes_all_three_records(
    mock_get_table,
    mock_get_dynamodb_client,
    assignment,
):
    client, assignments, volunteers, emergencies = create_mock_tables()
    mock_get_dynamodb_client.return_value = client

    mock_get_table.side_effect = [
        assignments,
        volunteers,
        emergencies,
    ]

    result = create_assignment_transaction(assignment)

    assert result == assignment
    client.transact_write_items.assert_called_once()

    transaction = client.transact_write_items.call_args.kwargs[
        "TransactItems"
    ]

    assert len(transaction) == 3

    assert transaction[0]["Put"]["TableName"] == "Assignments"
    assert transaction[1]["Update"]["TableName"] == "Volunteers"
    assert transaction[2]["Update"]["TableName"] == "Emergencies"


@patch("src.services.dynamodb_service.get_dynamodb_client")
@patch("src.services.dynamodb_service.get_table")
def test_assignment_transaction_propagates_dynamodb_failure(
    mock_get_table,
    mock_get_dynamodb_client,
    assignment,
):
    client, assignments, volunteers, emergencies = create_mock_tables()
    mock_get_dynamodb_client.return_value = client

    mock_get_table.side_effect = [
        assignments,
        volunteers,
        emergencies,
    ]

    client.transact_write_items.side_effect = RuntimeError(
        "Simulated transaction failure"
    )

    with pytest.raises(RuntimeError):
        create_assignment_transaction(assignment)


@patch("src.services.dynamodb_service.get_dynamodb_client")
@patch("src.services.dynamodb_service.get_table")
def test_volunteer_accepts_assignment(
    mock_get_table,
    mock_get_dynamodb_client,
    assignment,
):
    client, assignments, volunteers, emergencies = create_mock_tables()
    mock_get_dynamodb_client.return_value = client

    mock_get_table.side_effect = [
        assignments,
        volunteers,
        emergencies,
    ]

    result = respond_to_assignment_transaction(
        assignment,
        "cognito-user-123",
        "accepted",
    )

    assert result["status"] == "accepted"
    assert result["assignmentId"] == "A001"
    assert "respondedAt" in result

    client.transact_write_items.assert_called_once()

    transaction = client.transact_write_items.call_args.kwargs[
        "TransactItems"
    ]

    assert len(transaction) == 2

    assert transaction[0]["Update"]["TableName"] == "Assignments"
    assert transaction[1]["ConditionCheck"]["TableName"] == "Volunteers"

    assert (
        transaction[1]["ConditionCheck"]["ExpressionAttributeValues"][
            ":cognito_sub"
        ]
        == {"S": "cognito-user-123"}
    )


@patch("src.services.dynamodb_service.get_dynamodb_client")
@patch("src.services.dynamodb_service.get_table")
def test_volunteer_rejects_assignment(
    mock_get_table,
    mock_get_dynamodb_client,
    assignment,
):
    client, assignments, volunteers, emergencies = create_mock_tables()
    mock_get_dynamodb_client.return_value = client

    mock_get_table.side_effect = [
        assignments,
        volunteers,
        emergencies,
    ]

    result = respond_to_assignment_transaction(
        assignment,
        "cognito-user-123",
        "rejected",
    )

    assert result["status"] == "rejected"
    assert "respondedAt" in result

    client.transact_write_items.assert_called_once()

    transaction = client.transact_write_items.call_args.kwargs[
        "TransactItems"
    ]

    assert len(transaction) == 3

    assert transaction[0]["Update"]["TableName"] == "Assignments"
    assert transaction[1]["Update"]["TableName"] == "Volunteers"
    assert transaction[2]["Update"]["TableName"] == "Emergencies"

    assert (
        transaction[1]["Update"]["ExpressionAttributeValues"][
            ":available"
        ]
        == {"S": "available"}
    )

    assert (
        transaction[2]["Update"]["ExpressionAttributeValues"][
            ":pending"
        ]
        == {"S": "pending"}
    )


def test_assignment_response_rejects_invalid_action(assignment):
    with pytest.raises(ValueError, match="Invalid assignment response"):
        respond_to_assignment_transaction(
            assignment,
            "cognito-user-123",
            "cancelled",
        )


@patch("src.services.dynamodb_service.get_dynamodb_client")
@patch("src.services.dynamodb_service.get_table")
def test_assignment_response_propagates_dynamodb_failure(
    mock_get_table,
    mock_get_dynamodb_client,
    assignment,
):
    client, assignments, volunteers, emergencies = create_mock_tables()
    mock_get_dynamodb_client.return_value = client

    mock_get_table.side_effect = [
        assignments,
        volunteers,
        emergencies,
    ]

    client.transact_write_items.side_effect = RuntimeError(
        "Simulated transaction failure"
    )

    with pytest.raises(RuntimeError):
        respond_to_assignment_transaction(
            assignment,
            "cognito-user-123",
            "accepted",
        )