from fastapi import APIRouter, Depends, status
from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.database import get_db
from app.core.exceptions import AppException
from app.models.coding import CodingQuestion, CodingSubmission
from app.models.user import User
from app.schemas.coding import (
    CodingQuestionDetail,
    CodingQuestionSummary,
    CodingSubmissionResponse,
    ExecuteCodeRequest,
    TestCaseResult,
)
from app.services.coding_sandbox import execute_in_sandbox

router = APIRouter(prefix="/coding", tags=["Live Coding Interview"])


@router.get("/questions", response_model=list[CodingQuestionSummary])
def list_coding_questions(
    _: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[CodingQuestionSummary]:
    rows = db.scalars(
        select(CodingQuestion)
        .where(CodingQuestion.is_active.is_(True))
        .order_by(CodingQuestion.id.asc())
    ).all()
    return [CodingQuestionSummary.model_validate(r) for r in rows]


@router.get("/questions/{question_id}", response_model=CodingQuestionDetail)
def get_coding_question(
    question_id: int,
    _: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> CodingQuestionDetail:
    q = db.scalar(
        select(CodingQuestion).where(
            CodingQuestion.id == question_id,
            CodingQuestion.is_active.is_(True),
        )
    )
    if q is None:
        raise AppException(
            message="Coding question not found.",
            status_code=status.HTTP_404_NOT_FOUND,
            code="coding_question_not_found",
        )
    return CodingQuestionDetail.model_validate(q)


@router.post("/questions/{question_id}/submit", response_model=CodingSubmissionResponse)
def submit_coding_solution(
    question_id: int,
    payload: ExecuteCodeRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> CodingSubmissionResponse:
    q = db.scalar(
        select(CodingQuestion).where(
            CodingQuestion.id == question_id,
            CodingQuestion.is_active.is_(True),
        )
    )
    if q is None:
        raise AppException(
            message="Coding question not found.",
            status_code=status.HTTP_404_NOT_FOUND,
            code="coding_question_not_found",
        )

    passed, total, exec_status, results, complexity_note = execute_in_sandbox(
        language=payload.language,
        code=payload.code,
        test_cases=q.test_cases,
    )

    sub = CodingSubmission(
        user_id=current_user.id,
        coding_question_id=q.id,
        language=payload.language,
        code=payload.code,
        passed_count=passed,
        total_count=total,
        status=exec_status,
        execution_output={"results": results, "complexity_note": complexity_note},
    )
    db.add(sub)
    db.commit()
    db.refresh(sub)

    return CodingSubmissionResponse(
        id=sub.id,
        coding_question_id=sub.coding_question_id,
        language=sub.language,
        passed_count=sub.passed_count,
        total_count=sub.total_count,
        status=sub.status,
        results=[TestCaseResult(**r) for r in results],
        complexity_note=complexity_note,
        created_at=sub.created_at,
    )


@router.get("/submissions", response_model=list[CodingSubmissionResponse])
def list_user_submissions(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[CodingSubmissionResponse]:
    rows = db.scalars(
        select(CodingSubmission)
        .where(CodingSubmission.user_id == current_user.id)
        .order_by(desc(CodingSubmission.created_at))
        .limit(25)
    ).all()
    return [
        CodingSubmissionResponse(
            id=r.id,
            coding_question_id=r.coding_question_id,
            language=r.language,
            passed_count=r.passed_count,
            total_count=r.total_count,
            status=r.status,
            results=[
                TestCaseResult(**item)
                for item in (r.execution_output or {}).get("results", [])
            ],
            complexity_note=(r.execution_output or {}).get("complexity_note", ""),
            created_at=r.created_at,
        )
        for r in rows
    ]
