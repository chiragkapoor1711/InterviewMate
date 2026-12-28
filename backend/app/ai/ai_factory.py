from app.ai.base import AIProvider
from app.ai.gemini_provider import GeminiProvider
from app.ai.mock_ai import MockAIProvider
from app.ai.openai_provider import OpenAIProvider
from app.core.config import get_settings


def get_ai_provider() -> AIProvider:
    """Instantiate the configured AI evaluation provider."""
    provider_name = get_settings().AI_PROVIDER.strip().lower()
    if provider_name == "openai":
        return OpenAIProvider()
    if provider_name == "gemini":
        return GeminiProvider()
    return MockAIProvider()
