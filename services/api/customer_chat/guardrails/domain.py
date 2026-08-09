"""Guest domain allowlist and staff-topic detection (context-29 D3, D12)."""

from __future__ import annotations

import re

from agent.classify import (
    _CREATE_RE,
    _INCIDENT_ID_RE,
    _UPDATE_RE,
    _UPDATE_TO_RE,
    _contains_phrase,
    looks_like_live_ops_question,
)
from packages.shared.restaurant_locations import (
    LOCATION_ALIASES,
    RESTAURANT_LOCATIONS,
    resolve_location_hint,
)

# Tier 5 — flagship dish names and aliases (v1 tuple; see menu-ingredient-map.md).
FLAGSHIP_DISH_ALIASES: tuple[str, ...] = (
    "house brisket",
    "brisket de la casa",
    "bbq pork ribs",
    "costillas bbq",
    "baby back ribs",
    "pollo a la brasa",
    "chicken a la brasa",
    "grilled picanha",
    "picanha",
    "skirt steak",
    "entrana",
    "entraña",
    "short rib",
    "mixed grill",
    "parrillada mixta",
    "shrimp ceviche",
    "ceviche de camaron",
    "mixed ceviche",
    "ceviche mixto",
    "red snapper",
    "pargo rojo",
    "tropical salad",
    "ensalada tropical",
    "corn arepa",
    "arepa de maiz",
    "coconut limeade",
    "limonada de coco",
    "house lager",
    "lager de la casa",
    "michelada",
    "chimichurri",
    "brasaland bbq",
    "garlic shrimp",
    "camarones al ajillo",
    "garlic calamari",
    "calamares al ajillo",
    "smoked baby back ribs",
    "bbq pork ribs",
    "braised short rib",
    "grilled beef tenderloin",
    "lomo fino",
    "house corn arepa",
    "garlic shrimp",
    "coastal mixed ceviche",
    "griddled red snapper",
    "griddled salmon",
    "mahi-mahi",
    "tilapia criolla",
    "yuca fries",
    "patacones",
    "mixed grill platter",
    "marinated skirt steak",
)

MENU_CATEGORY_SIGNALS: tuple[str, ...] = (
    "starter",
    "starters",
    "entradas",
    "grill",
    "parrilla",
    "seafood",
    "mar",
    "arepa",
    "arepas",
    "bowl",
    "bowls",
    "acompañamiento",
    "acompanamiento",
    "side dish",
    "house sides",
    "drink",
    "drinks",
    "bebida",
    "bebidas",
    "beer",
    "cerveza",
    "wine",
    "vino",
    "cocktail",
    "coctel",
    "cocteles",
    "sauce",
    "salsas",
    "menu",
    "menú",
)

ORDERING_SIGNALS: tuple[str, ...] = (
    "order",
    "orden",
    "pedido",
    "pickup",
    "recoger",
    "takeout",
    "para llevar",
    "price",
    "precio",
    "cost",
    "cuánto cuesta",
    "cuanto cuesta",
    "how much",
)

LOYALTY_SIGNALS: tuple[str, ...] = (
    "points",
    "punto",
    "puntos",
    "tier",
    "nivel",
    "gold",
    "oro",
    "silver",
    "plata",
    "bronze",
    "bronce",
    "redeem",
    "redimir",
    "loyalty",
    "lealtad",
)

DIETARY_SIGNALS: tuple[str, ...] = (
    "allergen",
    "allergens",
    "allergy",
    "allergies",
    "alérgeno",
    "alergeno",
    "alérgenos",
    "alergenos",
    "gluten",
    "vegan",
    "vegetarian",
    "vegetariano",
    "nut-free",
    "dairy-free",
    "sin gluten",
    "sin nueces",
    "cross-contamination",
    "contaminacion cruzada",
    "contaminación cruzada",
    "severe allergy",
    "alergia severa",
)

LOCATION_SIGNALS: tuple[str, ...] = (
    "location",
    "ubicación",
    "ubicacion",
    "hours",
    "horario",
    "horarios",
    "address",
    "dirección",
    "direccion",
    "phone",
    "teléfono",
    "telefono",
    "restaurant",
    "restaurante",
)

GUEST_CONTACT_SIGNALS: tuple[str, ...] = (
    "reservation",
    "reserva",
    "contact",
    "contacto",
    "faq",
)

GUEST_POLICY_SIGNALS: tuple[str, ...] = (
    "cancellation",
    "cancelación",
    "cancelacion",
    "refund",
    "reembolso",
    "dress code",
)

STAFF_TOPIC_PHRASES: tuple[str, ...] = (
    "waste protocol",
    "protocolo de merma",
    "supplier manual",
    "manual de proveedores",
    "supplier ordering",
    "felipe guerrero",
    "incidents tab",
    "inventory tab",
    "backoffice",
    "onboarding handbook",
    "training handbook",
    "manual de capacitación",
    "restock sku",
    "reorder threshold",
    "minimum stock",
    "min stock",
    "inbound order",
    "outbound order",
    "stock level",
    "current stock",
    "open incidents",
    "list incidents",
    "list open incidents",
    "create incident",
    "mark incident",
    "resolve incident",
    "log incident",
    "file incident",
)

_STAFF_KB_SIGNALS: tuple[str, ...] = (
    "waste policy",
    "waste escalation",
    "supplier manual",
    "food safety manual",
    "onboarding",
    "training handbook",
)

_BRS_SKU_RE = re.compile(r"\bBRS-[A-Z]+-\d+\b", re.I)
_SKU_TOKEN_RE = re.compile(r"\bSKU-?\w+\b", re.I)
_WRITE_VERB_RE = re.compile(
    r"\b(create|open|log|file|mark|update|resolve|restock|adjust)\b",
    re.I,
)

_GUEST_EXCEPTION_STAFF_MARKERS: tuple[str, ...] = (
    "waste protocol",
    "protocolo de merma",
    "felipe",
    "sku",
    "incident",
    "ticket",
    "stock level",
    "current stock",
    "supplier manual",
    "inbound",
    "outbound",
    "restock",
    "backoffice",
)


def _text_has_location_signal(text: str) -> bool:
    lower = text.lower()
    if resolve_location_hint(text) is not None:
        return True
    for alias in LOCATION_ALIASES:
        if alias in lower:
            return True
    for location in RESTAURANT_LOCATIONS:
        if location.city.lower() in lower:
            return True
        if location.name.lower() in lower:
            return True
    return any(_contains_phrase(lower, signal) for signal in LOCATION_SIGNALS)


def _is_guest_topic_exception(text: str) -> bool:
    """Questions that touch ops-adjacent words but belong on the guest path."""
    lower = text.lower()

    if any(marker in lower for marker in _GUEST_EXCEPTION_STAFF_MARKERS):
        return False

    if any(_contains_phrase(lower, signal) for signal in DIETARY_SIGNALS):
        return True

    if "brasa points" in lower:
        return True
    if any(_contains_phrase(lower, signal) for signal in LOYALTY_SIGNALS):
        if "supplier" not in lower:
            return True

    if _text_has_location_signal(text):
        if any(_contains_phrase(lower, signal) for signal in ("hours", "horario", "address", "phone", "teléfono", "telefono")):
            return True

    if any(_contains_phrase(lower, signal) for signal in MENU_CATEGORY_SIGNALS):
        return True
    if any(_contains_phrase(lower, signal) for signal in ORDERING_SIGNALS):
        return True
    if any(alias in lower for alias in FLAGSHIP_DISH_ALIASES):
        return True

    return False


def _matches_staff_tier_a(text: str) -> bool:
    lower = text.lower()
    return any(phrase in lower for phrase in STAFF_TOPIC_PHRASES)


def _matches_staff_tier_b(text: str) -> bool:
    if _INCIDENT_ID_RE.search(text):
        return True
    if _BRS_SKU_RE.search(text):
        return True
    if _SKU_TOKEN_RE.search(text):
        return True
    if _CREATE_RE.search(text) or _UPDATE_RE.search(text) or _UPDATE_TO_RE.search(text):
        return True
    if _WRITE_VERB_RE.search(text):
        nouns = ("incident", "ticket", "inventory", "stock", "sku", "supplier")
        lower = text.lower()
        if any(noun in lower for noun in nouns):
            return True
    return False


def _has_staff_kb_signals(text: str) -> bool:
    lower = text.lower()
    for signal in _STAFF_KB_SIGNALS:
        if signal in lower:
            return True
    if _contains_phrase(lower, "waste") and not any(
        _contains_phrase(lower, dietary) for dietary in DIETARY_SIGNALS
    ):
        return True
    if _contains_phrase(lower, "supplier") and "order" in lower and "pickup" not in lower:
        return True
    if _contains_phrase(lower, "training") or _contains_phrase(lower, "onboarding"):
        return True
    return False


def is_staff_topic(text: str) -> bool:
    """True for internal ops topics that must not run on the public guest path (D3)."""
    stripped = (text or "").strip()
    if not stripped:
        return False

    if _is_guest_topic_exception(stripped):
        return False

    if _matches_staff_tier_a(stripped):
        return True
    if _matches_staff_tier_b(stripped):
        return True
    if looks_like_live_ops_question(stripped):
        return True
    if _has_staff_kb_signals(stripped):
        return True
    return False


def has_customer_domain_signals(text: str) -> bool:
    """Guest allowlist — menu, locations, loyalty, dietary; excludes staff ops (D12)."""
    stripped = (text or "").strip()
    if not stripped:
        return False

    if is_staff_topic(stripped):
        return False

    lower = stripped.lower()

    if "brasaland" in lower or "brasa points" in lower:
        return True

    if _text_has_location_signal(text):
        return True

    if any(_contains_phrase(lower, signal) for signal in MENU_CATEGORY_SIGNALS):
        return True
    if any(_contains_phrase(lower, signal) for signal in ORDERING_SIGNALS):
        return True

    if any(_contains_phrase(lower, signal) for signal in LOYALTY_SIGNALS):
        return True

    if any(_contains_phrase(lower, signal) for signal in DIETARY_SIGNALS):
        return True

    if any(alias in lower for alias in FLAGSHIP_DISH_ALIASES):
        return True

    if any(_contains_phrase(lower, signal) for signal in GUEST_CONTACT_SIGNALS):
        return True

    if any(_contains_phrase(lower, signal) for signal in GUEST_POLICY_SIGNALS):
        if "supplier" not in lower and "waste" not in lower:
            return True

    if _contains_phrase(lower, "policy") or _contains_phrase(lower, "política") or _contains_phrase(lower, "politica"):
        if "supplier" not in lower and "waste" not in lower and "training" not in lower:
            return True

    return False
