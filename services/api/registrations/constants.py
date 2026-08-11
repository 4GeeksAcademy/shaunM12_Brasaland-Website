"""Shared validation constants for Brasa Points registration (mirrors src/validation-shared.js)."""

from __future__ import annotations

EMAIL_REGEX = r"^[^\s@]+@[^\s@]+\.[^\s@]+$"
PHONE_REGEX = r"^\+\d{1,3}[\s\d-]+$"

ALLOWED_DIETARY_PREFERENCES: tuple[str, ...] = (
    "No restrictions",
    "Vegetarian",
    "Gluten-free",
    "Other",
)

ALLOWED_DISCOVERY_CHANNELS: tuple[str, ...] = (
    "Social media",
    "Recommendation",
    "Walked by",
    "Internet search",
    "Other",
)

COUNTRY_TO_CITIES: dict[str, tuple[str, ...]] = {
    "Colombia": ("Barranquilla", "Bogotá", "Cali", "Envigado", "Medellín"),
    "United States": (
        "Fort Lauderdale",
        "Jacksonville",
        "Miami",
        "Miami Beach",
        "Orlando",
        "Tampa",
        "West Palm Beach",
    ),
}

LOCATIONS_BY_COUNTRY_AND_CITY: dict[str, dict[str, tuple[str, ...]]] = {
    "Colombia": {
        "Barranquilla": ("Brasaland Barranquilla Norte",),
        "Bogotá": ("Brasaland Bogotá Chapinero", "Brasaland Bogotá Usaquén"),
        "Cali": ("Brasaland Cali Granada",),
        "Envigado": ("Brasaland Medellín Envigado",),
        "Medellín": ("Brasaland Medellín Centro", "Brasaland Medellín Laureles"),
    },
    "United States": {
        "Fort Lauderdale": ("Brasaland Fort Lauderdale",),
        "Jacksonville": ("Brasaland Jacksonville",),
        "Miami": ("Brasaland Miami Brickell",),
        "Miami Beach": ("Brasaland Miami Beach",),
        "Orlando": ("Brasaland Orlando I-Drive",),
        "Tampa": ("Brasaland Tampa Bay",),
        "West Palm Beach": ("Brasaland West Palm Beach",),
    },
}

DUPLICATE_EMAIL_MESSAGE = (
    "This email is already registered for Brasa Points. Sign in at the restaurant "
    "or contact hello@brasaland.com for help."
)

RATE_LIMIT_MESSAGE = "Too many registration attempts. Please try again later."

STORAGE_UNAVAILABLE_MESSAGE = (
    "Registration is temporarily unavailable. Please try again later."
)
