from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models.user import User
from app.schemas.interview import (
    CompleteInterviewRequest,
    ConfigureInterviewRequest,
    InterviewConfigPayload,
    InterviewOptionsResponse,
    InterviewReportResponse,
    InterviewResponse,
    InterviewSessionDetail,
    PreferenceResponse,
    SubmitAnswerRequest,
)
from app.services.interview_service import (
    complete_interview_session,
    configure_interview,
    get_interview_options,
    get_interview_report,
    get_interview_session,
    get_user_preferences,
    list_user_interviews,
    start_interview_session,
    submit_interview_answer,
    upsert_user_preferences,
)

router = APIRouter(prefix="/interviews", tags=["Interviews"])


@router.get(
    "/options",
    response_model=InterviewOptionsResponse,
    summary="List available interview configuration options",
)
def read_interview_options() -> InterviewOptionsResponse:
    return get_interview_options()


@router.get(
    "/preferences",
    response_model=PreferenceResponse,
    summary="Get saved interview preferences for current user",
)
def read_preferences(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> PreferenceResponse:
    return get_user_preferences(db, current_user.id)


@router.put(
    "/preferences",
    response_model=PreferenceResponse,
    summary="Save default interview preferences for current user",
)
def save_preferences(
    payload: InterviewConfigPayload,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> PreferenceResponse:
    return upsert_user_preferences(db, current_user.id, payload)


@router.post(
    "/configure",
    response_model=InterviewResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Validate and save a configured interview preset",
)
def create_configured_interview(
    payload: ConfigureInterviewRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> InterviewResponse:
    return configure_interview(db, current_user.id, payload)


@router.post(
    "",
    response_model=InterviewSessionDetail,
    status_code=status.HTTP_201_CREATED,
    summary="Create and start an in-progress mock interview session",
)
def create_interview_session(
    payload: ConfigureInterviewRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> InterviewSessionDetail:
    return start_interview_session(db, current_user.id, payload)


@router.get(
    "",
    response_model=list[InterviewResponse],
    summary="List interviews for current user",
)
def read_user_interviews(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[InterviewResponse]:
    return list_user_interviews(db, current_user.id)


@router.get(
    "/{interview_id}",
    response_model=InterviewSessionDetail,
    summary="Get full interview session state and questions",
)
def read_interview_session(
    interview_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> InterviewSessionDetail:
    return get_interview_session(db, current_user.id, interview_id)


@router.post(
    "/{interview_id}/answers",
    response_model=InterviewSessionDetail,
    summary="Submit an answer for the current question in sequence",
)
def submit_answer(
    interview_id: int,
    payload: SubmitAnswerRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> InterviewSessionDetail:
    return submit_interview_answer(db, current_user.id, interview_id, payload)


@router.post(
    "/{interview_id}/complete",
    response_model=InterviewSessionDetail,
    summary="Complete or abandon an in-progress interview session",
)
def complete_interview(
    interview_id: int,
    payload: CompleteInterviewRequest | None = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> InterviewSessionDetail:
    abandoned = payload.abandoned if payload is not None else False
    return complete_interview_session(
        db, current_user.id, interview_id, abandoned=abandoned
    )


@router.get(
    "/{interview_id}/report",
    response_model=InterviewReportResponse,
    summary="Get persisted evaluation report for a completed interview",
)
def read_interview_report(
    interview_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> InterviewReportResponse:
    return get_interview_report(db, current_user.id, interview_id)
