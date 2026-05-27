import os

from .inference_base_llm import InferenceEngineBaseLLM
from ...llm_data import Conversation, LLMConditioning, LLMResponse
from ...tool_data import LLMTool


class InferenceEngineOpenAI(InferenceEngineBaseLLM):
    """
    OpenAI Chat Completions engine.

    Uses the `openai` Python SDK and reads the API key from the environment:
    - OPENAI_API_KEY
    """

    def __init__(self) -> None:
        self._client = None
        self._model = None
        super().__init__()
        self.is_local = False

    def initialize_model(self, conditioning: LLMConditioning) -> None:
        try:
            from openai import OpenAI  # type: ignore
        except ImportError as e:
            raise ImportError("OpenAI engine requires `openai` to be installed.") from e

        api_key = os.getenv("OPENAI_API_KEY")
        if not api_key:
            raise ValueError("OPENAI_API_KEY is not set in environment variables.")

        self._client = OpenAI(api_key=api_key)
        self._model = conditioning.model
        self._conditioning = conditioning

    def run_inference(self, conversation: Conversation, tools: list[LLMTool] | None) -> LLMResponse:
        if self._client is None or self._model is None:
            raise RuntimeError("OpenAI engine is not initialized. Call initialize_model() first.")

        messages = conversation.conversation_to_llm_format()

        kwargs = {
            "model": self._model,
            "messages": messages,
        }

        if getattr(self, "_conditioning", None) is not None:
            kwargs["temperature"] = self._conditioning.temperature
            # Newer SDKs use max_completion_tokens; older used max_tokens.
            kwargs["max_completion_tokens"] = self._conditioning.max_completion_tokens

        if tools:
            kwargs["tools"] = [t.to_json() for t in tools]

        resp = self._client.chat.completions.create(**kwargs)

        out = LLMResponse()
        out.response_to_LLMResponse_format(resp)
        return out

    def get_current_model(self) -> str | None:
        return self._model

