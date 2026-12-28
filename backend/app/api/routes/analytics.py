from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models.user import User
from app.services.analytics_service import (
    PerformanceAnalyticsResponse,
    get_user_performance_analytics,
)

router = APIRouter(prefix="/analytics", tags=["Analytics"])


@router.get(
    "/performance",
    response_model=PerformanceAnalyticsResponse,
    summary="Get real database-driven performance analytics for current user",
)
def read_performance_analytics(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> PerformanceAnalyticsResponse:
    return get_user_performance_analytics(db, current_user.id)
