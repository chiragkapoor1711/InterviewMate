from datetime import datetime
from pydantic import BaseModel, Field


class GenerateRoadmapRequest(BaseModel):
    target_role: str = Field(default="Software Engineer", min_length=2, max_length=120)


class LearningTaskResponse(BaseModel):
    id: int
    day_number: int
    topic: str
    title: str
    description: str
    recommended_question_ids: list[int]
    is_completed: bool
    completed_at: datetime | None

    model_config = {"from_attributes": True}


class LearningRoadmapResponse(BaseModel):
    id: int
    title: str
    target_role: str
    weak_topics: list[str]
    completed_tasks: int
    total_tasks: int
    completion_pct: float
    tasks: list[LearningTaskResponse]
    created_at: datetime
