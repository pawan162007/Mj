"""
Inference engines package.

Many engines depend on optional third-party libraries (cloud SDKs, GPU builds, etc.).
Importing them unconditionally makes `import app` fail in environments where not all
optional dependencies are installed.

We therefore attempt to import each engine, but allow ImportError so the rest of the
project can still run (you can still use the engines that are available).
"""

from .inference_tts.inference_base_tts import InferenceEngineBaseTTS
from .inference_llm.inference_base_llm import InferenceEngineBaseLLM

__all__ = [
    "InferenceEngineBaseTTS",
    "InferenceEngineBaseLLM",
]

# TTS engines
try:
    from .inference_tts.inference_zonos import InferenceEngineZonos  # noqa: F401

    __all__.append("InferenceEngineZonos")
except ImportError:
    pass

try:
    from .inference_tts.inference_elevenlabs import InferenceEngineElevenlabs  # noqa: F401

    __all__.append("InferenceEngineElevenlabs")
except ImportError:
    pass

# LLM engines
try:
    from .inference_llm.inference_groq import InferenceEngineGroq  # noqa: F401

    __all__.append("InferenceEngineGroq")
except ImportError:
    pass

try:
    from .inference_llm.inference_llamacpp import InferenceEngineLlamaCpp  # noqa: F401

    __all__.append("InferenceEngineLlamaCpp")
except ImportError:
    pass

try:
    from .inference_llm.inference_openai import InferenceEngineOpenAI  # noqa: F401

    __all__.append("InferenceEngineOpenAI")
except ImportError:
    pass