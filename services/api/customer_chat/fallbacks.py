"""Slim guest fallback messages (context-29 D10).

No incident, inventory, SKU, or backoffice tab strings — website assistant tone only.
"""

from __future__ import annotations

from typing import Any, Literal

from customer_chat.guardrails.messages import (
    OUTPUT_VALIDATION_FALLBACK,
    customer_refusal_message,
)

SupportedLanguage = Literal["en", "es"]

EMPTY_CONTEXT_AFTER_SANITIZE: dict[SupportedLanguage, str] = {
    "en": (
        "I couldn't use the retrieved guest content safely after filtering untrusted text. "
        "Please try again with a narrower question about our menu, locations, or Brasa Points."
    ),
    "es": (
        "No pude usar el contenido recuperado de forma segura tras filtrar texto no confiable. "
        "Intenta de nuevo con una pregunta mas especifica sobre menu, ubicaciones o Brasa Points."
    ),
}

GENERATION_PROVIDER_ERROR: dict[SupportedLanguage, str] = {
    "en": (
        "I couldn't reach the answer service right now. Please try again shortly, "
        "or browse our menu and location pages on the website."
    ),
    "es": (
        "No pude conectar con el servicio de respuestas ahora. Intenta de nuevo en un momento, "
        "o revisa el menu y las paginas de ubicaciones en el sitio web."
    ),
}

RETRIEVAL_EMPTY: dict[SupportedLanguage, str] = {
    "en": customer_refusal_message("en"),
    "es": customer_refusal_message("es"),
}


def resolve_customer_fallback_message(
    state: dict[str, Any],
    *,
    language: SupportedLanguage = "en",
) -> tuple[str, str]:
    """Pick user-facing fallback copy for the customer graph. Returns (message, reason)."""
    lang: SupportedLanguage = "es" if language == "es" else "en"
    fallback_reason = state.get("fallback_reason")

    if fallback_reason == "empty_context_after_sanitize":
        return EMPTY_CONTEXT_AFTER_SANITIZE[lang], fallback_reason

    if fallback_reason == "generation_provider_error":
        return GENERATION_PROVIDER_ERROR[lang], fallback_reason

    if fallback_reason in ("retrieval_empty", "empty", "both_tool_and_rag_empty"):
        return RETRIEVAL_EMPTY[lang], fallback_reason or "retrieval_empty"

    if fallback_reason == "output_validation":
        return OUTPUT_VALIDATION_FALLBACK[lang], fallback_reason

    return GENERATION_PROVIDER_ERROR[lang], str(fallback_reason or "unknown")
