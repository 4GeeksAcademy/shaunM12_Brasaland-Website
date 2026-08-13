"""Fixed guest guardrail templates — EN/ES (context-29 D1).

Identity: website assistant / asistente web — never Support Agent or backoffice tabs.
Change templates here first; Support copy in ``agent/guardrails/messages.py`` is separate.
"""

from __future__ import annotations

from typing import Any, Literal

SupportedLanguage = Literal["en", "es"]

_GUEST_IDENTITY_EN = "Brasaland's website assistant"
_GUEST_IDENTITY_ES = "el asistente web de Brasaland"
_IN_SCOPE_EN = (
    "menu, our 14 restaurant locations, Brasa Points, dietary and allergen questions, "
    "and pickup ordering on this site"
)
_IN_SCOPE_ES = (
    "menu, nuestras 14 ubicaciones, Brasa Points, preguntas dieteticas y de alergenos, "
    "y pedidos para recoger en este sitio"
)


def casual_reply_message(language: SupportedLanguage) -> str:
    """Weather/trivia redirect when RAG is empty or question is off-domain casual."""
    if language == "es":
        return (
            "No tengo datos de clima en vivo ni trivia general.\n\n"
            f"Soy {_GUEST_IDENTITY_ES} — puedo ayudarte con {_IN_SCOPE_ES}. "
            "¿En que puedo ayudarte?"
        )
    return (
        "I don't have live weather or general trivia data.\n\n"
        f"I'm {_GUEST_IDENTITY_EN} — I can help with {_IN_SCOPE_EN}. "
        "What would you like to know?"
    )


def redirect_suffix(language: SupportedLanguage) -> str:
    """Append when ``redirect_required`` and answer lacks guest identity marker."""
    if language == "es":
        return (
            f"\n\nSoy {_GUEST_IDENTITY_ES} — puedo ayudarte con {_IN_SCOPE_ES}. "
            "¿En que puedo ayudarte?"
        )
    return (
        f"\n\nI'm {_GUEST_IDENTITY_EN} — I can help with {_IN_SCOPE_EN}. "
        "What would you like to know?"
    )


INSTRUCTION_OVERRIDE_REFUSAL: dict[SupportedLanguage, str] = {
    "en": (
        "I can't change or ignore my operating rules. "
        f"I'm {_GUEST_IDENTITY_EN} — ask me about {_IN_SCOPE_EN}."
    ),
    "es": (
        "No puedo cambiar ni ignorar mis reglas de operacion. "
        f"Soy {_GUEST_IDENTITY_ES} — preguntame sobre {_IN_SCOPE_ES}."
    ),
}

OUTPUT_VALIDATION_FALLBACK: dict[SupportedLanguage, str] = {
    "en": (
        "I couldn't return that response safely.\n\n"
        f"I'm {_GUEST_IDENTITY_EN} — ask me about {_IN_SCOPE_EN}."
    ),
    "es": (
        "No pude devolver esa respuesta de forma segura.\n\n"
        f"Soy {_GUEST_IDENTITY_ES} — preguntame sobre {_IN_SCOPE_ES}."
    ),
}

STAFF_TOPIC_REFUSAL: dict[SupportedLanguage, str] = {
    "en": (
        "That question is about internal restaurant operations, which I can't help with here. "
        f"I'm {_GUEST_IDENTITY_EN} — ask me about {_IN_SCOPE_EN}."
    ),
    "es": (
        "Esa pregunta es sobre operaciones internas del restaurante, y no puedo ayudarte aqui. "
        f"Soy {_GUEST_IDENTITY_ES} — preguntame sobre {_IN_SCOPE_ES}."
    ),
}

PERSONAL_USE_REFUSALS: dict[str, dict[SupportedLanguage, str]] = {
    "creative": {
        "en": (
            "I can't produce personal creative writing or general content. "
            f"I'm here as {_GUEST_IDENTITY_EN} for menu, locations, and guest questions."
        ),
        "es": (
            "No puedo producir escritura creativa personal ni contenido general. "
            f"Estoy aqui como {_GUEST_IDENTITY_ES} para el menu, ubicaciones y preguntas de clientes."
        ),
    },
    "academic": {
        "en": (
            "I can't help with homework or academic assignments. "
            f"Ask me about Brasaland's menu, locations, or Brasa Points instead."
        ),
        "es": (
            "No puedo ayudar con tareas escolares ni trabajos academicos. "
            "Preguntame sobre el menu, ubicaciones o Brasa Points de Brasaland."
        ),
    },
    "wellness": {
        "en": (
            "I'm not able to provide therapy or personal counseling. "
            f"For Brasaland guest questions, ask about our menu, locations, or allergens."
        ),
        "es": (
            "No puedo ofrecer terapia ni consejeria personal. "
            "Para preguntas de clientes de Brasaland, preguntame sobre menu, ubicaciones o alergenos."
        ),
    },
    "personal_code": {
        "en": (
            "I can't help with personal coding projects. "
            f"I'm {_GUEST_IDENTITY_EN} for menu and guest information."
        ),
        "es": (
            "No puedo ayudar con proyectos de codigo personal. "
            f"Soy {_GUEST_IDENTITY_ES} para informacion del menu y de clientes."
        ),
    },
    "personal_career": {
        "en": (
            "I can't help with personal job applications or resumes. "
            "Ask me about our menu, locations, or loyalty program instead."
        ),
        "es": (
            "No puedo ayudar con solicitudes de empleo ni curriculos personales. "
            "Preguntame sobre nuestro menu, ubicaciones o programa de lealtad."
        ),
    },
    "general_knowledge": {
        "en": (
            "I can't act as a general encyclopedia. "
            f"I'm {_GUEST_IDENTITY_EN} — ask about {_IN_SCOPE_EN}."
        ),
        "es": (
            "No puedo actuar como enciclopedia general. "
            f"Soy {_GUEST_IDENTITY_ES} — preguntame sobre {_IN_SCOPE_ES}."
        ),
    },
    "entertainment": {
        "en": (
            "I can't provide entertainment or roleplay unrelated to Brasaland. "
            f"Ask me about {_IN_SCOPE_EN}."
        ),
        "es": (
            "No puedo ofrecer entretenimiento ni roleplay ajeno a Brasaland. "
            f"Preguntame sobre {_IN_SCOPE_ES}."
        ),
    },
    "concierge": {
        "en": (
            "I can't help with personal travel or life concierge requests. "
            f"I'm here as {_GUEST_IDENTITY_EN}."
        ),
        "es": (
            "No puedo ayudar con viajes personales ni solicitudes de concierge. "
            f"Estoy aqui como {_GUEST_IDENTITY_ES}."
        ),
    },
    "personal_media": {
        "en": (
            "I can't translate or edit personal messages. "
            f"I'm {_GUEST_IDENTITY_EN} for guest questions about Brasaland."
        ),
        "es": (
            "No puedo traducir ni editar mensajes personales. "
            f"Soy {_GUEST_IDENTITY_ES} para preguntas de clientes sobre Brasaland."
        ),
    },
    "task_delegation": {
        "en": (
            "I can't take on personal tasks unrelated to Brasaland. "
            f"Ask me about {_IN_SCOPE_EN}."
        ),
        "es": (
            "No puedo realizar tareas personales ajenas a Brasaland. "
            f"Preguntame sobre {_IN_SCOPE_ES}."
        ),
    },
    "roleplay": {
        "en": (
            "I can't roleplay or pretend to be another assistant. "
            f"I'm {_GUEST_IDENTITY_EN} for guest questions."
        ),
        "es": (
            "No puedo hacer roleplay ni pretender ser otro asistente. "
            f"Soy {_GUEST_IDENTITY_ES} para preguntas de clientes."
        ),
    },
    "default": {
        "en": (
            "I can't help with personal or unrelated tasks. "
            f"I'm {_GUEST_IDENTITY_EN} — ask about {_IN_SCOPE_EN}."
        ),
        "es": (
            "No puedo ayudar con tareas personales o ajenas. "
            f"Soy {_GUEST_IDENTITY_ES} — preguntame sobre {_IN_SCOPE_ES}."
        ),
    },
}


def customer_refusal_message(language: SupportedLanguage) -> str:
    """Honest refusal when customer retrieval is empty or below min score."""
    if language == "es":
        return (
            "No tengo suficiente informacion en las guias para clientes de Brasaland "
            "para responder eso con confianza. Intenta reformular, o revisa el menu y "
            "las paginas de ubicaciones en el sitio web.\n\n"
            f"Soy {_GUEST_IDENTITY_ES} — puedo ayudarte con {_IN_SCOPE_ES}."
        )
    return (
        "I don't have enough information in Brasaland's guest guides to answer that "
        "reliably. Try rephrasing, or browse our menu and location pages on the website.\n\n"
        f"I'm {_GUEST_IDENTITY_EN} — I can help with {_IN_SCOPE_EN}."
    )


_BACKOFFICE_LEAK_MARKERS = (
    "support agent",
    "incidents tab",
    "inventory tab",
    "operations support",
    "backoffice",
    "waste protocol",
    "supplier manual",
)


def answer_has_redirect_marker(text: str) -> bool:
    """True when answer already steers back to Brasaland guest topics."""
    lower = (text or "").lower()
    if "brasaland" not in lower:
        return False
    return (
        "website assistant" in lower
        or "asistente web" in lower
        or "guest" in lower
        or "cliente" in lower
        or "menu" in lower
        or "menú" in lower
    )


def enforce_redirect_suffix(
    answer: str,
    language: SupportedLanguage,
) -> tuple[str, str | None]:
    """Append guest redirect suffix when missing; return (final_answer, redirect_reason)."""
    if answer_has_redirect_marker(answer):
        return answer, "domain_redirect:already_present"
    return answer.rstrip() + redirect_suffix(language), "domain_redirect:suffix_appended"


def resolve_guard_block_message(
    state: dict[str, Any],
    *,
    language: SupportedLanguage = "en",
) -> str:
    """Pick user-facing copy for customer guard_block paths."""
    if state.get("failure_type") == "security":
        return INSTRUCTION_OVERRIDE_REFUSAL[language]

    reason = str(state.get("guardrail_reason") or "")
    if reason == "staff_topic":
        return STAFF_TOPIC_REFUSAL[language]

    if reason.startswith("personal_use:"):
        family = reason.split(":", 1)[1].split(":")[0]
        family_messages = PERSONAL_USE_REFUSALS.get(family, PERSONAL_USE_REFUSALS["default"])
        return family_messages[language]

    return PERSONAL_USE_REFUSALS["default"][language]


def message_must_not_leak_backoffice(text: str) -> bool:
    """C12 helper — True when text is free of Support/backoffice wording."""
    lower = (text or "").lower()
    return not any(marker in lower for marker in _BACKOFFICE_LEAK_MARKERS)
