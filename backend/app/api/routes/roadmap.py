from fastapi import APIRouter, Depends, status
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models.user import User
from app.schemas.roadmap import (
    GenerateRoadmapRequest,
    LearningRoadmapResponse,
    LearningTaskResponse,
)
from app.services.roadmap_service import (
    generate_personalized_roadmap,
    get_latest_roadmap,
    toggle_roadmap_task,
)

router = APIRouter(prefix="/roadmap", tags=["Learning Roadmap"])


class ToggleTaskRequest(BaseModel):
    is_completed: bool


@router.get("", response_model=LearningRoadmapResponse | None)
def read_latest_roadmap(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> LearningRoadmapResponse | None:
    return get_latest_roadmap(db, current_user.id)


@router.post(
    "/generate",
    response_model=LearningRoadmapResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_roadmap(
    payload: GenerateRoadmapRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> LearningRoadmapResponse:
    return generate_personalized_roadmap(
        db, user_id=current_user.id, target_role=payload.target_role
    )


@router.patch("/tasks/{task_id}", response_model=LearningTaskResponse)
def update_task_completion(
    task_id: int,
    payload: ToggleTaskRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> LearningTaskResponse:
    return toggle_roadmap_task(
        db,
        user_id=current_user.id,
        task_id=task_id,
        is_completed=payload.is_completed,
    )
