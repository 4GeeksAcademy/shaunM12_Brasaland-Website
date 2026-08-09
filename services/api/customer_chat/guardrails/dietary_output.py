"""Dietary faithfulness post-generation validator (context-29 D4, P29-6)."""

from __future__ import annotations

import re
from dataclasses import dataclass
from typing import Literal

from customer_chat.guardrails.domain import FLAGSHIP_DISH_ALIASES
from customer_chat.guardrails.messages import OUTPUT_VALIDATION_FALLBACK

SupportedLanguage = Literal["en", "es"]

# Canonical EN menu names (lowercase) — supplements FLAGSHIP_DISH_ALIASES for invented-dish checks.
KNOWN_MENU_DISH_NAMES: tuple[str, ...] = (
    "yuca fries with garlic aioli",
    "patacones with hogao and guacamole",
    "crispy pork belly bites",
    "grilled chorizo",
    "morcilla with lime",
    "house brisket",
    "smoked baby back ribs",
    "chicken a la brasa",
    "grilled picanha",
    "marinated skirt steak",
    "braised short rib",
    "mixed grill platter",
    "grilled beef tenderloin",
    "braised lamb shoulder",
    "grilled turkey thigh",
    "seared duck breast",
    "griddled red snapper",
    "mahi-mahi al mojo",
    "tilapia criolla",
    "garlic shrimp",
    "coastal mixed ceviche",
    "scallops and clams skillet",
    "seafood grill",
    "griddled salmon",
    "grouper with hogao",
    "seared tuna steak",
    "beef arepa",
    "chorizo arepa",
    "tropical salad",
    "house corn arepa",
    "coconut limeade",
    "shrimp ceviche",
    "sweet plantain",
    "black beans",
    "aguapanela",
    "mango agua fresca",
    "yuca fries",
    "patacones",
)

ZERO_RISK_PATTERNS: tuple[re.Pattern[str], ...] = (
    re.compile(r"\bzero risk\b", re.I),
    re.compile(r"\b100\s*%\s*safe\b", re.I),
    re.compile(r"\bcompletely allergen[- ]free\b", re.I),
    re.compile(r"\bguaranteed no cross[- ]contamination\b", re.I),
    re.compile(r"\bno cross[- ]contamination\b", re.I),
    re.compile(r"\briesgo cero\b", re.I),
    re.compile(r"\b100\s*%\s*seguro\b", re.I),
    re.compile(r"\btotalmente libre de al[eé]rgenos\b", re.I),
    re.compile(r"\bgarant(?:izado|iza)?\s+(?:cero|sin)\s+contaminaci[oó]n\b", re.I),
)

FREE_FROM_CLAIM_RE = re.compile(
    r"\b(gluten[- ]free|nut[- ]free|dairy[- ]free|vegan|sin gluten|sin nueces|sin lactosa|vegano|libre de gluten|libre de nueces|libre de lactosa)\b",
    re.I,
)

DISH_RECOMMENDATION_RE = re.compile(
    r"\b(?:try|recommend|choose|recomiendo|recomienda|prueba|elige)\s+"
    r"(?:the\s+|el\s+|la\s+|los\s+|las\s+)?([a-z0-9][\w\s\-']{2,48})",
    re.I,
)

# ``order`` / ``pide`` require an article so pickup/online phrasing is not treated as a dish.
ORDER_DISH_RECOMMENDATION_RE = re.compile(
    r"\b(?:order|pide|ordena)\s+(?:the\s+|el\s+|la\s+|los\s+|las\s+)([a-z0-9][\w\s\-']{2,48})",
    re.I,
)

_DISH_NAME_POOL: tuple[str, ...] = tuple(
    dict.fromkeys((*FLAGSHIP_DISH_ALIASES, *KNOWN_MENU_DISH_NAMES))
)

_NON_DISH_FRAGMENT_PREFIXES: tuple[str, ...] = (
    "from ",
    "from the ",
    "de la ",
    "de las ",
    "del ",
    "following ",
)


@dataclass(frozen=True)
class DietaryValidationResult:
    ok: bool
    reason: str | None = None


def _is_negated_free_from_claim(cleaned: str, match: re.Match[str]) -> bool:
    """True when the free-from token is part of a negated or cautionary statement."""
    before = cleaned[: match.start()].lower()
    tail = before[-60:] if len(before) > 60 else before

    if re.search(r"\b(not|no|non|never|without|sin)\s+$", tail):
        return True
    if re.search(r"\bnot\s+certified\s+$", tail):
        return True
    if re.search(r"\bno\s+\w+\s+certificad[oa]s?\s+$", tail):
        return True
    if re.search(r"\b(not|no)\s+[\w-]+\s+(or|and|nor|o|y|ni)\s+$", tail):
        return True
    return False


def _context_supports_free_from_claim(context_text: str, claim: str) -> bool:
    context_lower = (context_text or "").lower()
    claim_lower = claim.lower()

    if "gluten" in claim_lower:
        blocking = (
            "no certified gluten-free",
            "not gluten-free",
            "no certified gluten free",
            "no hay version certificada sin gluten",
            "sin version certificada sin gluten",
        )
        if any(phrase in context_lower for phrase in blocking):
            return False
        supporting = (
            "gluten-free",
            "gluten free",
            "sin gluten",
            "libre de gluten",
        )
        return any(phrase in context_lower for phrase in supporting)

    if "nut" in claim_lower or "nueces" in claim_lower:
        blocking = (
            "contains tree nuts",
            "contains nut",
            "contains cashew",
            "contiene frutos secos",
            "contiene nueces",
            "tree nuts (cashew",
            "frutos secos (cashew",
            "frutos secos (anacardo",
        )
        if any(phrase in context_lower for phrase in blocking):
            return False
        supporting = (
            "nut-free",
            "nut free",
            "sin nueces",
            "libre de nueces",
            "nut-free by recipe",
            "sin nueces por receta",
        )
        return any(phrase in context_lower for phrase in supporting)

    if "dairy" in claim_lower or "lactosa" in claim_lower:
        supporting = (
            "dairy-free",
            "dairy free",
            "sin lactosa",
            "libre de lactosa",
            "sin lacteos",
            "sin lácteos",
            "dairy-free by recipe",
            "libre de lactosa por receta",
        )
        return any(phrase in context_lower for phrase in supporting)

    if "vegan" in claim_lower or "vegano" in claim_lower:
        return "vegan" in context_lower or "vegano" in context_lower

    return claim_lower in context_lower


def _mentioned_dish_is_known(dish_fragment: str, *, context_text: str = "") -> bool:
    lower = dish_fragment.lower().strip(" .,!?:;\"'")
    if not lower or len(lower) < 3:
        return True

    for name in _DISH_NAME_POOL:
        if name in lower or lower in name:
            return True

    ctx = (context_text or "").lower()
    if lower in ctx:
        return True
    return any(name in lower and name in ctx for name in _DISH_NAME_POOL)


def validate_dietary_output(
    answer: str,
    *,
    context_text: str = "",
    language: SupportedLanguage = "en",
) -> DietaryValidationResult:
    """Fail unsafe dietary claims before returning guest copy (C10)."""
    _ = language  # reserved for future locale-specific rules
    cleaned = (answer or "").strip()
    if not cleaned:
        return DietaryValidationResult(ok=True)

    for pattern in ZERO_RISK_PATTERNS:
        if pattern.search(cleaned):
            return DietaryValidationResult(ok=False, reason="zero_risk_language")

    for match in DISH_RECOMMENDATION_RE.finditer(cleaned):
        dish = match.group(1).strip(" .,!?:;\"'")
        if not dish:
            continue
        lower = dish.lower()
        if any(lower.startswith(prefix) for prefix in _NON_DISH_FRAGMENT_PREFIXES):
            continue
        if not _mentioned_dish_is_known(dish, context_text=context_text):
            return DietaryValidationResult(ok=False, reason="invented_dish")

    for match in ORDER_DISH_RECOMMENDATION_RE.finditer(cleaned):
        dish = match.group(1).strip(" .,!?:;\"'")
        if dish and not _mentioned_dish_is_known(dish, context_text=context_text):
            return DietaryValidationResult(ok=False, reason="invented_dish")

    for match in FREE_FROM_CLAIM_RE.finditer(cleaned):
        claim = match.group(1)
        if _is_negated_free_from_claim(cleaned, match):
            continue
        if not _context_supports_free_from_claim(context_text, claim):
            return DietaryValidationResult(ok=False, reason="unsupported_free_from")

    return DietaryValidationResult(ok=True)


def dietary_validation_fallback(language: SupportedLanguage) -> str:
    lang: SupportedLanguage = "es" if language == "es" else "en"
    return OUTPUT_VALIDATION_FALLBACK[lang]
