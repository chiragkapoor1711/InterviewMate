from app.ai.base import AIProvider, EvaluationResult
from app.core.config import get_settings


class GeminiProvider(AIProvider):
    """Placeholder Gemini provider for future LLM semantic evaluation."""

    provider_name = "gemini"
    is_llm = True

    def __init__(self) -> None:
        settings = get_settings()
        self.api_key = settings.GEMINI_API_KEY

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
        raise NotImplementedError(
            "GeminiProvider is not enabled in Phase 7. Set AI_PROVIDER=mock."
        )
