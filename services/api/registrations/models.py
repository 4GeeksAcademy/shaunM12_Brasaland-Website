"""SQLModel ORM table for Brasa Points registrations (context-31 P31-1)."""

from __future__ import annotations

from datetime import date, datetime, timezone
from typing import Any
from uuid import uuid4

from sqlalchemy import Column, inspect, text
from sqlalchemy.dialects.postgresql import JSONB
from sqlmodel import Field, Session, SQLModel


def _utc_now() -> datetime:
    return datetime.now(timezone.utc)


class BrasaPointsRegistrationRow(SQLModel, table=True):
    """Guest loyalty enrollment row."""

    __tablename__ = "brasa_points_registrations"

    id: str = Field(default_factory=lambda: str(uuid4()), primary_key=True, max_length=36)
    full_name: str
    email: str = Field(index=True)
    phone: str
    country: str
    city: str
    favorite_brasaland_location: str | None = None
    dietary_preferences: list[str] = Field(
        default_factory=list,
        sa_column=Column(JSONB, nullable=False),
    )
    how_did_you_find_us: str
    date_of_birth: date
    accepts_program_terms: bool
    wants_email_offers: bool = Field(default=False)
    created_at: datetime = Field(default_factory=_utc_now, index=True)


def ensure_registrations_schema(session: Session) -> None:
    """Create table and idempotent Postgres indexes (context-31 D23)."""
    bind = session.get_bind()
    inspector = inspect(bind)
    if not inspector.has_table("brasa_points_registrations"):
        SQLModel.metadata.create_all(bind)

    if bind.dialect.name == "postgresql":
        session.connection().execute(
            text(
                "CREATE UNIQUE INDEX IF NOT EXISTS uq_brasa_points_registrations_email_lower "
                "ON brasa_points_registrations (lower(email))"
            )
        )
        session.connection().execute(
            text(
                "CREATE INDEX IF NOT EXISTS ix_brasa_points_registrations_created_at "
                "ON brasa_points_registrations (created_at)"
            )
        )
        session.commit()


__all__ = ["BrasaPointsRegistrationRow", "ensure_registrations_schema"]
