from pathlib import Path
from fastapi import APIRouter, Depends, File, UploadFile, status
from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.database import get_db
from app.core.exceptions import AppException
from app.models.resume import Resume
from app.models.user import User
from app.schemas.auth import MessageResponse
from app.schemas.resume import (
    AnalyzeResumeRequest,
    ResumeAnalysisResponse,
    ResumeResponse,
)
from app.services.resume_analyzer_service import (
    analyze_resume,
    list_resume_analyses,
)
from app.services.resume_parser import validate_and_store_resume

router = APIRouter(prefix="/resumes", tags=["Resume Analyzer"])


@router.post(
    "/upload",
    response_model=ResumeResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Upload and parse a PDF or DOCX resume",
)
async def upload_resume(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ResumeResponse:
    (
        original_filename,
        stored_path,
        file_type,
        file_size_bytes,
        extracted_text,
        parsed_sections,
    ) = await validate_and_store_resume(file, current_user.id)

    resume = Resume(
        user_id=current_user.id,
        original_filename=original_filename,
        stored_path=stored_path,
        file_type=file_type,
        file_size_bytes=file_size_bytes,
        extracted_text=extracted_text,
        parsed_sections=parsed_sections,
    )
    db.add(resume)
    db.commit()
    db.refresh(resume)
    return ResumeResponse.model_validate(resume)


@router.get("", response_model=list[ResumeResponse], summary="List user's resumes")
def list_resumes(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[ResumeResponse]:
    rows = db.scalars(
        select(Resume)
        .where(Resume.user_id == current_user.id)
        .order_by(desc(Resume.created_at))
    ).all()
    return [ResumeResponse.model_validate(r) for r in rows]


@router.get("/{resume_id}", response_model=ResumeResponse)
def get_resume(
    resume_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ResumeResponse:
    resume = db.scalar(
        select(Resume).where(Resume.id == resume_id, Resume.user_id == current_user.id)
    )
    if resume is None:
        raise AppException(
            message="Resume not found.",
            status_code=status.HTTP_404_NOT_FOUND,
            code="resume_not_found",
        )
    return ResumeResponse.model_validate(resume)


@router.delete("/{resume_id}", response_model=MessageResponse)
def delete_resume(
    resume_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> MessageResponse:
    resume = db.scalar(
        select(Resume).where(Resume.id == resume_id, Resume.user_id == current_user.id)
    )
    if resume is None:
        raise AppException(
            message="Resume not found.",
            status_code=status.HTTP_404_NOT_FOUND,
            code="resume_not_found",
        )
    stored = Path(resume.stored_path)
    if stored.exists():
        stored.unlink(missing_ok=True)
    db.delete(resume)
    db.commit()
    return MessageResponse(message="Resume deleted.")


@router.post("/{resume_id}/analyze", response_model=ResumeAnalysisResponse)
def run_resume_analysis(
    resume_id: int,
    payload: AnalyzeResumeRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ResumeAnalysisResponse:
    return analyze_resume(
        db,
        user_id=current_user.id,
        resume_id=resume_id,
        payload=payload,
    )


@router.get("/{resume_id}/analyses", response_model=list[ResumeAnalysisResponse])
def get_resume_analyses(
    resume_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[ResumeAnalysisResponse]:
    return list_resume_analyses(db, user_id=current_user.id, resume_id=resume_id)
