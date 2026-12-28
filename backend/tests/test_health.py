from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_root_health_endpoint() -> None:
    response = client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert data["app_name"] == "InterviewMate"
    assert data["status"] in {"healthy", "degraded"}
    assert "database" in data
    assert isinstance(data["database"]["connected"], bool)
    assert "timestamp" in data


def test_v1_health_endpoint() -> None:
    response = client.get("/api/v1/health")
    assert response.status_code == 200
    data = response.json()
    assert data["app_name"] == "InterviewMate"
    assert data["status"] in {"healthy", "degraded"}


def test_not_found_error_envelope() -> None:
    response = client.get("/api/v1/nonexistent-route")
    assert response.status_code == 404
    data = response.json()
    assert data["success"] is False
    assert data["error"]["code"] == "http_error"
    assert "message" in data["error"]


def test_cors_allows_localhost_dev_ports() -> None:
    preflight = client.options(
        "/api/v1/auth/register",
        headers={
            "Origin": "http://127.0.0.1:5174",
            "Access-Control-Request-Method": "POST",
            "Access-Control-Request-Headers": "content-type",
        },
    )
    assert preflight.status_code == 200
    assert preflight.headers.get("access-control-allow-origin") == "http://127.0.0.1:5174"
