"""Customer chatbot LLM generation (context-29 D8)."""

from __future__ import annotations

from typing import Literal

from customer_chat.guardrails.prompts import (
    build_customer_user_prompt,
    customer_system_prompt,
)
from data.pipelines.rag import _generation_settings, generation_client

SupportedLanguage = Literal["en", "es"]


def generate_customer_answer(
    question: str,
    context: str,
    *,
    language: SupportedLanguage = "en",
) -> str:
    """Generate a guest answer from sanitized RAG context."""
    if not question or not question.strip():
        raise ValueError("generate_customer_answer() requires a non-empty question")
    if not context or not context.strip():
        raise ValueError("generate_customer_answer() requires non-empty context")

    lang: SupportedLanguage = "es" if language == "es" else "en"
    user_prompt = build_customer_user_prompt(
        question=question.strip(),
        context=context,
        language=lang,
    )

    _, _, model_id = _generation_settings()
    client = generation_client()
    response = client.chat.completions.create(
        model=model_id,
        messages=[
            {"role": "system", "content": customer_system_prompt(lang)},
            {"role": "user", "content": user_prompt},
        ],
        temperature=0.2,
    )
    answer = (response.choices[0].message.content or "").strip()
    if not answer:
        raise RuntimeError("Generation model returned an empty answer")
    return answer
