from collections import defaultdict

from app.ai.ai_factory import get_ai_provider
from app.models.interview import Interview
from app.schemas.interview import (
    CategoryScoreItem,
    InterviewReportResponse,
    QuestionEvaluationItem,
)

RULE_BASED_DISCLAIMER = (
    "Evaluated using rule-based keyword, concept, completeness, and structure "
    "heuristics (not genuine LLM semantic analysis)."
)

LLM_DISCLAIMER = (
    "Evaluated dynamically by Google Gemini LLM based on your responses and "
    "follow-up answers."
)


def evaluate_interview(interview: Interview) -> None:
    """Evaluate all questions in an interview session using the active AIProvider."""
    provider = get_ai_provider()
    question_scores: list[float] = []
    category_buckets: dict[str, list[float]] = defaultdict(list)

    all_matched: list[str] = []
    all_missing: list[str] = []
    tip_candidates: list[str] = []

    kw_totals: list[float] = []
    comp_totals: list[float] = []
    acc_totals: list[float] = []
    clar_totals: list[float] = []

    for sq in interview.session_questions:
        q = sq.question
        result = provider.evaluate_answer(
            question_text=q.question_text,
            category=q.category,
            difficulty=q.difficulty,
            expected_concepts=q.expected_concepts or [],
            evaluation_keywords=q.evaluation_keywords or [],
            sample_answer=q.sample_answer,
            answer_text=sq.answer_text if sq.is_submitted else None,
            follow_up_question=sq.follow_up_question,
            follow_up_answer=sq.follow_up_answer if sq.follow_up_submitted else None,
        )

        sq.score = result.score
        sq.keyword_score = result.keyword_score
        sq.completeness_score = result.completeness_score
        sq.accuracy_score = result.accuracy_score
        sq.clarity_score = result.clarity_score
        sq.matched_concepts = result.matched_concepts
        sq.missing_concepts = result.missing_concepts
        sq.feedback = result.feedback
        sq.improvement_suggestions = result.improvement_suggestions

        question_scores.append(result.score)
        category_buckets[q.category].append(result.score)

        kw_totals.append(result.keyword_score)
        comp_totals.append(result.completeness_score)
        acc_totals.append(result.accuracy_score)
        clar_totals.append(result.clarity_score)

        all_matched.extend(result.matched_concepts)
        all_missing.extend(result.missing_concepts)
        tip_candidates.extend(result.improvement_suggestions)

    overall_score = (
        round(sum(question_scores) / len(question_scores), 1)
        if question_scores
        else 0.0
    )

    category_scores = [
        {"category": cat, "average_score": round(sum(vals) / len(vals), 1), "question_count": len(vals)}
        for cat, vals in sorted(category_buckets.items())
    ]

    # Strengths & weaknesses from actual rubric dimensions
    strengths: list[str] = []
    weaknesses: list[str] = []

    if kw_totals and (sum(kw_totals) / len(kw_totals)) >= 18.0:
        strengths.append("Strong use of domain-relevant terminology and keywords.")
    elif kw_totals:
        weaknesses.append("Low keyword relevance against expected technical/domain terms.")

    if acc_totals and (sum(acc_totals) / len(acc_totals)) >= 15.0:
        strengths.append("Solid coverage of expected core concepts.")
    elif acc_totals:
        weaknesses.append("Several expected core concepts were omitted or under-explained.")

    if comp_totals and (sum(comp_totals) / len(comp_totals)) >= 16.0:
        strengths.append("Responses showed thorough depth and completeness.")
    elif comp_totals:
        weaknesses.append("Answers were brief relative to target difficulty expectations.")

    if clar_totals and (sum(clar_totals) / len(clar_totals)) >= 13.0:
        strengths.append("Clear, well-structured explanation style.")
    elif clar_totals:
        weaknesses.append("Structure and explicit reasoning/STAR framing can be tightened.")

    if not strengths:
        strengths.append("Completed session setup and recorded baseline responses for review.")
    if not weaknesses and overall_score < 85.0:
        weaknesses.append("Minor gaps in concept coverage or keyword precision.")

    # Deduplicate improvement tips while preserving order
    unique_tips: list[str] = []
    for tip in tip_candidates:
        if tip not in unique_tips:
            unique_tips.append(tip)
        if len(unique_tips) >= 5:
            break

    interview.score = overall_score
    interview.evaluation_summary = {
        "provider_name": provider.provider_name,
        "evaluation_method": "llm" if provider.is_llm else "rule_based",
        "is_llm_evaluation": provider.is_llm,
        "disclaimer": LLM_DISCLAIMER if provider.is_llm else RULE_BASED_DISCLAIMER,
        "category_scores": category_scores,
        "strengths": strengths,
        "weaknesses": weaknesses,
        "improvement_tips": unique_tips,
    }


def build_interview_report(
    interview: Interview, effective_role: str, title: str
) -> InterviewReportResponse:
    """Build the full performance report response from persisted evaluation data."""
    summary = interview.evaluation_summary or {}
    category_scores = [
        CategoryScoreItem(**item)
        for item in summary.get("category_scores", [])
    ]

    question_items = [
        QuestionEvaluationItem(
            order_index=sq.order_index,
            question_id=sq.question_id,
            question_text=sq.question.question_text,
            category=sq.question.category,
            difficulty=sq.question.difficulty,
            answer_text=sq.answer_text,
            is_submitted=sq.is_submitted,
            follow_up_question=sq.follow_up_question,
            follow_up_answer=sq.follow_up_answer,
            score=sq.score or 0.0,
            keyword_score=sq.keyword_score or 0.0,
            completeness_score=sq.completeness_score or 0.0,
            accuracy_score=sq.accuracy_score or 0.0,
            clarity_score=sq.clarity_score or 0.0,
            matched_concepts=sq.matched_concepts or [],
            missing_concepts=sq.missing_concepts or [],
            feedback=sq.feedback or "",
            improvement_suggestions=sq.improvement_suggestions or [],
        )
        for sq in interview.session_questions
    ]

    answered_count = sum(1 for sq in interview.session_questions if sq.is_submitted)

    return InterviewReportResponse(
        interview_id=interview.id,
        title=title,
        effective_role=effective_role,
        experience_level=interview.experience_level,
        interview_type=interview.interview_type,
        difficulty=interview.difficulty,
        status=interview.status,
        overall_score=interview.score if interview.score is not None else 0.0,
        total_duration_seconds=interview.elapsed_seconds or 0,
        question_count=interview.question_count,
        answered_count=answered_count,
        provider_name=summary.get("provider_name", "mock"),
        evaluation_method=summary.get("evaluation_method", "rule_based"),
        is_llm_evaluation=summary.get("is_llm_evaluation", False),
        disclaimer=summary.get("disclaimer", RULE_BASED_DISCLAIMER),
        category_scores=category_scores,
        strengths=summary.get("strengths", []),
        weaknesses=summary.get("weaknesses", []),
        improvement_tips=summary.get("improvement_tips", []),
        questions=question_items,
        completed_at=interview.completed_at,
    )
