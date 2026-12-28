from datetime import datetime, timezone

from app.core.config import get_settings
from app.core.database import check_database_connection
from app.schemas.health import DatabaseHealth, HealthResponse


def get_health_status() -> HealthResponse:
    """Collect application and database health status."""
    settings = get_settings()
    db_ok, db_detail = check_database_connection()

    return HealthResponse(
        status="healthy" if db_ok else "degraded",
        app_name=settings.APP_NAME,
        environment=settings.APP_ENV,
        database=DatabaseHealth(connected=db_ok, detail=db_detail),
        timestamp=datetime.now(timezone.utc).isoformat(),
    )
