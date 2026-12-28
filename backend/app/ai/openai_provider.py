from app.ai.base import AIProvider, EvaluationResult
from app.core.config import get_settings


class OpenAIProvider(AIProvider):
    """Placeholder OpenAI provider for future LLM semantic evaluation."""

    provider_name = "openai"
    is_llm = True

    def __init__(self) -> None:
        settings = get_settings()
        self.api_key = settings.OPENAI_API_KEY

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
        follow_up_question: str | None = None,
        follow_up_answer: str | None = None,
    ) -> EvaluationResult:
        raise NotImplementedError(
            "OpenAIProvider is not enabled. Set AI_PROVIDER=gemini or mock."
        )
