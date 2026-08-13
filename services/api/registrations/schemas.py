"""Pydantic schemas for Brasa Points registration API (camelCase wire format — D29)."""

from __future__ import annotations

from datetime import date, datetime

from pydantic import BaseModel, ConfigDict, Field


class RegistrationValidationErrorResponse(BaseModel):
    valid: bool = False
    errors: dict[str, str]


class RegistrationMessageResponse(BaseModel):
    message: str


class RegistrationCreateResponse(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    id: str
    created_at: datetime = Field(serialization_alias="createdAt")


class RegistrationRecord(BaseModel):
    """Full registration object returned on GET (P31-2)."""

    model_config = ConfigDict(populate_by_name=True)

    full_name: str = Field(serialization_alias="fullName")
    email: str
    phone: str
    country: str
    city: str
    favorite_brasaland_location: str | None = Field(
        default=None,
        serialization_alias="favoriteBrasalandLocation",
    )
    dietary_preferences: list[str] = Field(
        default_factory=list,
        serialization_alias="dietaryPreferences",
    )
    how_did_you_find_us: str = Field(serialization_alias="howDidYouFindUs")
    date_of_birth: date = Field(serialization_alias="dateOfBirth")
    accepts_program_terms: bool = Field(serialization_alias="acceptsProgramTerms")
    wants_email_offers: bool = Field(serialization_alias="wantsEmailOffers")
    created_at: datetime = Field(serialization_alias="createdAt")


class RegistrationListResponse(BaseModel):
    registrations: list[RegistrationRecord]
