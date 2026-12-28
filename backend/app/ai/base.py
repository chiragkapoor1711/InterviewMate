from abc import ABC, abstractmethod
from dataclasses import dataclass


@dataclass
class EvaluationResult:
    """Structured per-question evaluation output."""

    score: float
    keyword_score: float
    completeness_score: float
    accuracy_score: float
    clarity_score: float
    matched_concepts: list[str]
    missing_concepts: list[str]
    feedback: str
    improvement_suggestions: list[str]
    evaluation_method: str


class AIProvider(ABC):
    """Common interface for answer evaluation providers."""

    provider_name: str = "base"
    is_llm: bool = False

    @abstractmethod
    def evaluate_answer(
        self,
        *,
        question_text: str,
        category: str,
        difficulty: str,
        expected_concepts: list[str],
        evaluation_keywords: list[str],
        sample_answer: str,
        answer_text: str | None,
    ) -> EvaluationResult:
        """Evaluate a candidate's answer and return structured scores and feedback."""
