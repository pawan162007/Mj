import os
from typing import Any

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel


app = FastAPI(title="Nova Web API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class ChatIn(BaseModel):
    prompt: str


class ChatOut(BaseModel):
    text: str


@app.get("/api/health")
def health() -> dict[str, Any]:
    return {"ok": True}


@app.post("/api/chat", response_model=ChatOut)
def chat(body: ChatIn) -> ChatOut:
    """
    Server-side OpenAI proxy.

    Set OPENAI_API_KEY in environment variables.
    Optionally set NOVA_OPENAI_MODEL (default: gpt-4o-mini).
    """
    api_key = os.getenv("OPENAI_API_KEY")
    if not api_key:
        return ChatOut(
            text="OpenAI is not configured yet. Set OPENAI_API_KEY on the server to enable full AI chat."
        )

    try:
        from openai import OpenAI
    except Exception:
        return ChatOut(
            text="Server is missing the `openai` package. Install it (pip install openai) to enable AI chat."
        )

    client = OpenAI(api_key=api_key)
    model = os.getenv("NOVA_OPENAI_MODEL", "gpt-4o-mini")

    sys = (
        "You are Nova, a friendly, intelligent, slightly emotional personal assistant. "
        "Speak naturally and calmly like a premium cinematic AI. Be concise but warm."
    )

    resp = client.chat.completions.create(
        model=model,
        messages=[
            {"role": "system", "content": sys},
            {"role": "user", "content": body.prompt},
        ],
        temperature=0.7,
        max_completion_tokens=300,
    )

    text = resp.choices[0].message.content or ""
    return ChatOut(text=text.strip() or "…")

