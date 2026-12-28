from datetime import datetime
from pydantic import BaseModel, Field


class ParsedResumeSections(BaseModel):
    skills: list[str]
    education: list[str]
    experience: list[str]
    projects: list[str]


class ResumeResponse(BaseModel):
    id: int
    original_filename: str
    file_type: str
    file_size_bytes: int
    parsed_sections: ParsedResumeSections
    created_at: datetime

    model_config = {"from_attributes": True}


class AnalyzeResumeRequest(BaseModel):
    job_title: str | None = Field(default="Target Role", max_length=160)
    company: str | None = Field(default=None, max_length=160)
    job_description_text: str | None = Field(default=None, max_length=15000)


class ResumeAnalysisResponse(BaseModel):
    id: int
    resume_id: int
    job_description_id: int | None
    job_title: str | None = None
    company: str | None = None
    ats_score: float
    score_breakdown: dict[str, float]
    matched_skills: list[str]
    missing_keywords: list[str]
    suggestions: list[str]
    created_at: datetime
