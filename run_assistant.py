"""
Simple advanced text assistant runner.

This boots Nova in "LLM-only" mode (no STT/TTS required) and uses the OpenAI engine
if available.
"""

import os

from nova import Nova

from app.inference_engines import InferenceEngineOpenAI
from app.llm_data import Conversation, LLMConditioning, Message


def main() -> None:
    if not os.getenv("OPENAI_API_KEY"):
        raise SystemExit("Set OPENAI_API_KEY first (e.g. in PowerShell: $env:OPENAI_API_KEY='...').")

    nova = Nova()

    engine = InferenceEngineOpenAI()
    conditioning = LLMConditioning(
        model=os.getenv("NOVA_MODEL", "gpt-4o-mini"),
        temperature=float(os.getenv("NOVA_TEMPERATURE", "0.7")),
        max_completion_tokens=int(os.getenv("NOVA_MAX_TOKENS", "512")),
        add_default_sys_prompt=True,
    )

    nova.configure_llm(engine, conditioning)
    nova.apply_config_llm()

    tools = nova.load_tools(load_internal_tools=True)

    convo = Conversation()
    print("Nova assistant ready. Type 'exit' to quit.\n")

    while True:
        user_text = input("you> ").strip()
        if not user_text:
            continue
        if user_text.lower() in {"exit", "quit"}:
            break

        convo.add_message(Message(author="user", content=user_text))
        resp = nova.run_llm(conversation=convo, tools=tools)

        if resp.tool_calls:
            nova.execute_tool_calls(resp)
            nova.add_llm_response_to_context(resp)
            # Tool results are written into context by tool system; ask model again for final.
            ctx = nova.get_context()
            resp = nova.run_llm(conversation=ctx.to_conversation(), tools=tools, instruction="Respond to the user using the tool results above.")

        print(f"nova> {resp.message}\n")
        convo.add_message(Message(author="assistant", content=resp.message))


if __name__ == "__main__":
    main()

