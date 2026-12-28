from datetime import date, datetime
from pydantic import BaseModel, Field, field_validator

APPLICATION_STATUSES = [
    "Applied",
    "Shortlisted",
    "Interview Scheduled",
    "Selected",
    "Rejected",
]


class JobApplicationCreate(BaseModel):
    company: str = Field(..., min_length=1, max_length=160)
    role: str = Field(..., min_length=2, max_length=160)
    status: str = Field(default="Applied")
    applied_date: date
    interview_date: date | None = None
    notes: str | None = Field(default=None, max_length=3000)

    @field_validator("status")
    @classmethod
    def validate_status(cls, value: str) -> str:
        if value not in APPLICATION_STATUSES:
            raise ValueError(f"Status must be one of: {', '.join(APPLICATION_STATUSES)}")
        return value


class JobApplicationUpdate(BaseModel):
    company: str | None = Field(default=None, min_length=1, max_length=160)
    role: str | None = Field(default=None, min_length=2, max_length=160)
    status: str | None = None
    applied_date: date | None = None
    interview_date: date | None = None
    notes: str | None = Field(default=None, max_length=3000)

    @field_validator("status")
    @classmethod
    def validate_status(cls, value: str | None) -> str | None:
        if value is not None and value not in APPLICATION_STATUSES:
            raise ValueError(f"Status must be one of: {', '.join(APPLICATION_STATUSES)}")
        return value


class JobApplicationResponse(BaseModel):
    id: int
    company: str
    role: str
    status: str
    applied_date: date
    interview_date: date | None
    notes: str | None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class JobApplicationListResponse(BaseModel):
    items: list[JobApplicationResponse]
    total: int
    counts_by_status: dict[str, int]
