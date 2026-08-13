"""Optional dev seed for Brasa Points registrations (context-31 D14 — manual run only)."""

from __future__ import annotations

from datetime import date

from sqlmodel import Session

import config
from database import get_engine
from registrations.models import ensure_registrations_schema
from registrations.repository import create_registration, get_by_email

DEMO_REGISTRATIONS: list[dict] = [
    {
        "full_name": "Ana Diaz",
        "email": "ana.demo@example.com",
        "phone": "+57 300 123 4567",
        "country": "Colombia",
        "city": "Medellín",
        "favorite_brasaland_location": "Brasaland Medellín Centro",
        "dietary_preferences": ["No restrictions"],
        "how_did_you_find_us": "Social media",
        "date_of_birth": date(1992, 5, 10),
        "accepts_program_terms": True,
        "wants_email_offers": True,
    },
    {
        "full_name": "Carlos Mendoza",
        "email": "carlos.demo@example.com",
        "phone": "+57 310 555 8899",
        "country": "Colombia",
        "city": "Bogotá",
        "favorite_brasaland_location": "Brasaland Bogotá Chapinero",
        "dietary_preferences": ["Vegetarian"],
        "how_did_you_find_us": "Friend or family",
        "date_of_birth": date(1988, 11, 3),
        "accepts_program_terms": True,
        "wants_email_offers": False,
    },
    {
        "full_name": "Maya Patel",
        "email": "maya.demo@example.com",
        "phone": "+1 305 555 0142",
        "country": "United States",
        "city": "Miami",
        "favorite_brasaland_location": "Brasaland Miami Brickell",
        "dietary_preferences": ["Gluten-free"],
        "how_did_you_find_us": "Google search",
        "date_of_birth": date(1995, 2, 18),
        "accepts_program_terms": True,
        "wants_email_offers": True,
    },
    {
        "full_name": "Dev Sample User",
        "email": "dev.sample@example.com",
        "phone": "+57 300 111 2222",
        "country": "Colombia",
        "city": "Medellín",
        "favorite_brasaland_location": "Brasaland Medellín Centro",
        "dietary_preferences": ["No restrictions"],
        "how_did_you_find_us": "Social media",
        "date_of_birth": date(1990, 1, 15),
        "accepts_program_terms": True,
        "wants_email_offers": False,
    },
]


def seed_dev_registration(*, email: str = "dev.sample@example.com") -> None:
    """Backward-compatible single-row seed (legacy CLI)."""
    match = next((row for row in DEMO_REGISTRATIONS if row["email"] == email), None)
    fields = match or {**DEMO_REGISTRATIONS[-1], "email": email.strip().lower()}
    _insert_one(dict(fields))


def seed_demo_registrations() -> tuple[int, int]:
    """Insert showcase registrations. Returns (created, skipped)."""
    if not config.DATABASE_URL:
        raise RuntimeError("DATABASE_URL must be set to seed registrations")

    created = 0
    skipped = 0
    with Session(get_engine()) as session:
        ensure_registrations_schema(session)
        for fields in DEMO_REGISTRATIONS:
            email = str(fields["email"]).strip().lower()
            if get_by_email(session, email) is not None:
                print(f"Registration already exists for {email}; skipping.")
                skipped += 1
                continue
            create_registration(session, fields=dict(fields))
            print(f"Seeded Brasa Points registration for {email}")
            created += 1
    return created, skipped


def _insert_one(fields: dict) -> None:
    if not config.DATABASE_URL:
        raise RuntimeError("DATABASE_URL must be set to seed registrations")

    normalized = str(fields["email"]).strip().lower()
    fields["email"] = normalized
    with Session(get_engine()) as session:
        ensure_registrations_schema(session)
        if get_by_email(session, normalized) is not None:
            print(f"Registration already exists for {normalized}; skipping seed.")
            return
        create_registration(session, fields=fields)
        print(f"Seeded Brasa Points registration for {normalized}")


if __name__ == "__main__":
    created, skipped = seed_demo_registrations()
    print(f"Registrations seed complete: created={created} skipped={skipped}")
