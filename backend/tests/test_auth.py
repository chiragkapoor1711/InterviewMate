from uuid import uuid4

from fastapi.testclient import TestClient
from sqlalchemy import delete

from app.core.database import SessionLocal
from app.main import app
from app.models.user import User

client = TestClient(app)


def _unique_email() -> str:
    return f"test-{uuid4().hex[:10]}@example.com"


def _cleanup_user(email: str) -> None:
    with SessionLocal() as db:
        db.execute(delete(User).where(User.email == email))
        db.commit()


def test_register_success_and_never_exposes_password() -> None:
    email = _unique_email()
    try:
        response = client.post(
            "/api/v1/auth/register",
            json={
                "full_name": "Riya Sharma",
                "email": email,
                "password": "StrongPassword123",
                "confirm_password": "StrongPassword123",
            },
        )
        assert response.status_code == 201
        data = response.json()
        assert data["token_type"] == "bearer"
        assert isinstance(data["access_token"], str) and len(data["access_token"]) > 20
        assert data["user"]["email"] == email
        assert data["user"]["full_name"] == "Riya Sharma"
        assert "password" not in data["user"]
        assert "hashed_password" not in data["user"]
    finally:
        _cleanup_user(email)


def test_register_duplicate_email_rejected() -> None:
    email = _unique_email()
    payload = {
        "full_name": "Riya Sharma",
        "email": email,
        "password": "StrongPassword123",
        "confirm_password": "StrongPassword123",
    }
    try:
        first = client.post("/api/v1/auth/register", json=payload)
        assert first.status_code == 201

        duplicate = client.post("/api/v1/auth/register", json=payload)
        assert duplicate.status_code == 409
        err = duplicate.json()
        assert err["success"] is False
        assert err["error"]["code"] == "email_already_exists"
    finally:
        _cleanup_user(email)


def test_register_password_mismatch_rejected() -> None:
    response = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Riya Sharma",
            "email": _unique_email(),
            "password": "StrongPassword123",
            "confirm_password": "DifferentPassword123",
        },
    )
    assert response.status_code == 422
    assert response.json()["error"]["code"] == "validation_error"


def test_login_and_protected_me_endpoint() -> None:
    email = _unique_email()
    try:
        reg = client.post(
            "/api/v1/auth/register",
            json={
                "full_name": "Karan Mehta",
                "email": email,
                "password": "SecurePass999",
                "confirm_password": "SecurePass999",
            },
        )
        assert reg.status_code == 201

        # Invalid password
        bad_login = client.post(
            "/api/v1/auth/login",
            json={"email": email, "password": "WrongPassword"},
        )
        assert bad_login.status_code == 401
        assert bad_login.json()["error"]["code"] == "invalid_credentials"

        # Valid login
        good_login = client.post(
            "/api/v1/auth/login",
            json={"email": email, "password": "SecurePass999"},
        )
        assert good_login.status_code == 200
        token = good_login.json()["access_token"]

        # Unauthenticated /me
        unauth = client.get("/api/v1/auth/me")
        assert unauth.status_code == 401

        # Invalid token /me
        bad_token = client.get(
            "/api/v1/auth/me",
            headers={"Authorization": "Bearer not-a-real-jwt"},
        )
        assert bad_token.status_code == 401
        assert bad_token.json()["error"]["code"] == "invalid_token"

        # Authenticated /me
        me = client.get(
            "/api/v1/auth/me",
            headers={"Authorization": f"Bearer {token}"},
        )
        assert me.status_code == 200
        me_data = me.json()
        assert me_data["email"] == email
        assert me_data["full_name"] == "Karan Mehta"
        assert "hashed_password" not in me_data
    finally:
        _cleanup_user(email)


def test_forgot_and_reset_password_flow() -> None:
    email = _unique_email()
    try:
        reg = client.post(
            "/api/v1/auth/register",
            json={
                "full_name": "Neha Verma",
                "email": email,
                "password": "OldPassword123",
                "confirm_password": "OldPassword123",
            },
        )
        assert reg.status_code == 201

        forgot = client.post("/api/v1/auth/forgot-password", json={"email": email})
        assert forgot.status_code == 200
        dev_url = forgot.json().get("dev_reset_url")
        assert dev_url is not None and "token=" in dev_url
        raw_token = dev_url.split("token=")[-1]

        reset = client.post(
            "/api/v1/auth/reset-password",
            json={
                "token": raw_token,
                "new_password": "NewPassword456",
                "confirm_password": "NewPassword456",
            },
        )
        assert reset.status_code == 200

        # Old password must fail
        old_login = client.post(
            "/api/v1/auth/login",
            json={"email": email, "password": "OldPassword123"},
        )
        assert old_login.status_code == 401

        # New password must succeed
        new_login = client.post(
            "/api/v1/auth/login",
            json={"email": email, "password": "NewPassword456"},
        )
        assert new_login.status_code == 200

        # Reusing the same token must fail
        reuse = client.post(
            "/api/v1/auth/reset-password",
            json={
                "token": raw_token,
                "new_password": "AnotherPassword789",
                "confirm_password": "AnotherPassword789",
            },
        )
        assert reuse.status_code == 400
        assert reuse.json()["error"]["code"] == "invalid_reset_token"
    finally:
        _cleanup_user(email)
