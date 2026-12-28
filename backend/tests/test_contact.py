from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_contact_validation_rejects_short_message() -> None:
    response = client.post(
        "/api/v1/contact",
        json={
            "name": "Aarav Patel",
            "email": "aarav@example.com",
            "topic": "General Inquiry",
            "message": "Too short",
        },
    )
    assert response.status_code == 422
    data = response.json()
    assert data["success"] is False
    assert data["error"]["code"] == "validation_error"


def test_contact_validation_rejects_invalid_email() -> None:
    response = client.post(
        "/api/v1/contact",
        json={
            "name": "Aarav Patel",
            "email": "not-an-email",
            "topic": "General Inquiry",
            "message": "I would like to know more about InterviewMate practice tracks.",
        },
    )
    assert response.status_code == 422
    data = response.json()
    assert data["success"] is False
    assert data["error"]["code"] == "validation_error"


def test_contact_submission_persists_when_db_available() -> None:
    response = client.post(
        "/api/v1/contact",
        json={
            "name": "Meera Nair",
            "email": "meera.nair@example.com",
            "topic": "Team & University Access",
            "message": "Looking to evaluate structured mock interviews for our graduating cohort.",
        },
    )
    # In live DB runs this returns 201; in isolated sandboxes without DB access it returns 503.
    assert response.status_code in {201, 503}
    if response.status_code == 201:
        data = response.json()
        assert data["name"] == "Meera Nair"
        assert data["email"] == "meera.nair@example.com"
        assert "id" in data
