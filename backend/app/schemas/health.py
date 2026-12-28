from pydantic import BaseModel


class DatabaseHealth(BaseModel):
    """Database connectivity status."""

    connected: bool
    detail: str


class HealthResponse(BaseModel):
    """Health-check API response payload."""

    status: str
    app_name: str
    environment: str
    database: DatabaseHealth
    timestamp: str
