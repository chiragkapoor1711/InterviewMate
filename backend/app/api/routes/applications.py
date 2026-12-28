from fastapi import APIRouter, Depends, status
from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.database import get_db
from app.core.exceptions import AppException
from app.models.job_application import JobApplication
from app.models.user import User
from app.schemas.auth import MessageResponse
from app.schemas.job_application import (
    APPLICATION_STATUSES,
    JobApplicationCreate,
    JobApplicationListResponse,
    JobApplicationResponse,
    JobApplicationUpdate,
)

router = APIRouter(prefix="/applications", tags=["Job Application Tracker"])


@router.get("", response_model=JobApplicationListResponse)
def list_applications(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> JobApplicationListResponse:
    rows = db.scalars(
        select(JobApplication)
        .where(JobApplication.user_id == current_user.id)
        .order_by(desc(JobApplication.applied_date), desc(JobApplication.id))
    ).all()
    counts = {s: 0 for s in APPLICATION_STATUSES}
    for row in rows:
        counts[row.status] = counts.get(row.status, 0) + 1
    return JobApplicationListResponse(
        items=[JobApplicationResponse.model_validate(r) for r in rows],
        total=len(rows),
        counts_by_status=counts,
    )


@router.post(
    "",
    response_model=JobApplicationResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_application(
    payload: JobApplicationCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> JobApplicationResponse:
    app_row = JobApplication(
        user_id=current_user.id,
        company=payload.company.strip(),
        role=payload.role.strip(),
        status=payload.status,
        applied_date=payload.applied_date,
        interview_date=payload.interview_date,
        notes=payload.notes.strip() if payload.notes else None,
    )
    db.add(app_row)
    db.commit()
    db.refresh(app_row)
    return JobApplicationResponse.model_validate(app_row)


@router.put("/{application_id}", response_model=JobApplicationResponse)
def update_application(
    application_id: int,
    payload: JobApplicationUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> JobApplicationResponse:
    app_row = db.scalar(
        select(JobApplication).where(
            JobApplication.id == application_id,
            JobApplication.user_id == current_user.id,
        )
    )
    if app_row is None:
        raise AppException(
            message="Job application not found.",
            status_code=status.HTTP_404_NOT_FOUND,
            code="application_not_found",
        )
    for field, val in payload.model_dump(exclude_unset=True).items():
        setattr(app_row, field, val.strip() if isinstance(val, str) else val)
    db.commit()
    db.refresh(app_row)
    return JobApplicationResponse.model_validate(app_row)


@router.delete("/{application_id}", response_model=MessageResponse)
def delete_application(
    application_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> MessageResponse:
    app_row = db.scalar(
        select(JobApplication).where(
            JobApplication.id == application_id,
            JobApplication.user_id == current_user.id,
        )
    )
    if app_row is None:
        raise AppException(
            message="Job application not found.",
            status_code=status.HTTP_404_NOT_FOUND,
            code="application_not_found",
        )
    db.delete(app_row)
    db.commit()
    return MessageResponse(message="Job application deleted.")
