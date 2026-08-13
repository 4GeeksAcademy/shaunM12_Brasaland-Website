"use client";

import { FormEvent, useMemo, useState } from "react";
import Link from "next/link";

import { BirthDatePicker } from "@/components/register/BirthDatePicker";
import {
  dialCodeForCountry,
  formatPhoneWithCountryCode,
} from "@/lib/brasa-points-phone";
import {
  getFavoriteLocationsByCountry,
  resolveCityForFavoriteLocation,
  validateBrasaPointsRegistration,
  type BrasaPointsRegistration,
  type City,
  type Country,
  type DietaryPreference,
  type DiscoveryChannel,
  type RegistrationValidationErrors,
} from "@/lib/brasa-points-form";
import type { SupportedLanguage } from "@/lib/home-content";
import {
  countNonEmptyRegistrationFields,
  trackRegistrationFailed,
  trackRegistrationSubmitted,
} from "@/lib/register-telemetry";
import {
  COUNTRY_OPTIONS,
  DIETARY_OPTIONS,
  DISCOVERY_CHANNEL_OPTIONS,
  registerContent,
} from "@/lib/register-content";
import { submitRegistration } from "@/lib/registrations";

interface RegisterFormProps {
  language: SupportedLanguage;
}

interface RegisterFormState {
  fullName: string;
  email: string;
  phoneLocal: string;
  country: Country | "";
  favoriteLocation: string;
  dietaryPreferences: DietaryPreference[];
  howDidYouFindUs: DiscoveryChannel | "";
  dateOfBirth: string;
  acceptsProgramTerms: boolean;
  wantsEmailOffers: boolean;
}

const EMPTY_FORM: RegisterFormState = {
  fullName: "",
  email: "",
  phoneLocal: "",
  country: "",
  favoriteLocation: "",
  dietaryPreferences: [],
  howDidYouFindUs: "",
  dateOfBirth: "",
  acceptsProgramTerms: false,
  wantsEmailOffers: false,
};

function buildRegistrationDraft(state: RegisterFormState): BrasaPointsRegistration {
  const country = state.country as Country;
  const favoriteLocation = state.favoriteLocation.trim();
  const resolvedCity =
    country && favoriteLocation
      ? resolveCityForFavoriteLocation(country, favoriteLocation)
      : null;
  const phone =
    country && state.phoneLocal.trim()
      ? formatPhoneWithCountryCode(country, state.phoneLocal)
      : "";

  return {
    fullName: state.fullName.trim(),
    email: state.email.trim(),
    phone,
    country,
    city: (resolvedCity ?? "") as City,
    favoriteBrasalandLocation: favoriteLocation,
    dietaryPreferences: state.dietaryPreferences,
    howDidYouFindUs: state.howDidYouFindUs,
    dateOfBirth: state.dateOfBirth,
    acceptsProgramTerms: state.acceptsProgramTerms,
    wantsEmailOffers: state.wantsEmailOffers,
    createdAt: new Date().toISOString(),
  };
}

function FieldError({ message }: { message?: string }): React.JSX.Element | null {
  if (!message) {
    return null;
  }

  return (
    <span className="register-field-error" role="alert">
      {message}
    </span>
  );
}

export function RegisterForm({ language }: RegisterFormProps): React.JSX.Element {
  const copy = registerContent[language];
  const [form, setForm] = useState<RegisterFormState>(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState<RegistrationValidationErrors>({});
  const [bannerError, setBannerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [birthDatePickerKey, setBirthDatePickerKey] = useState(0);

  const favoriteLocations = useMemo(() => {
    if (!form.country) {
      return [];
    }
    return getFavoriteLocationsByCountry(form.country);
  }, [form.country]);

  const dialCode = dialCodeForCountry(form.country);

  function updateForm(partial: Partial<RegisterFormState>): void {
    setForm((current) => ({ ...current, ...partial }));
    setFieldErrors({});
    setBannerError(null);
  }

  function handleCountryChange(country: Country | ""): void {
    setForm((current) => ({
      ...current,
      country,
      favoriteLocation: "",
      phoneLocal: country === current.country ? current.phoneLocal : "",
    }));
    setFieldErrors({});
    setBannerError(null);
  }

  function toggleDietary(preference: DietaryPreference, checked: boolean): void {
    setForm((current) => {
      const dietaryPreferences = checked
        ? [...current.dietaryPreferences, preference]
        : current.dietaryPreferences.filter((item) => item !== preference);
      return { ...current, dietaryPreferences };
    });
    setFieldErrors({});
  }

  function handleClear(): void {
    setForm(EMPTY_FORM);
    setFieldErrors({});
    setBannerError(null);
    setBirthDatePickerKey((current) => current + 1);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setBannerError(null);

    const draft = buildRegistrationDraft(form);
    const validation = validateBrasaPointsRegistration(draft);
    if (!validation.valid) {
      setFieldErrors(validation.errors);
      trackRegistrationFailed(
        language,
        "client_validation",
        Object.keys(validation.errors).length,
      );
      return;
    }

    setSubmitting(true);
    const fieldCount = countNonEmptyRegistrationFields({
      fullName: form.fullName,
      email: form.email,
      phone: draft.phone,
      country: form.country,
      favoriteLocation: form.favoriteLocation,
      dietaryPreferences: form.dietaryPreferences,
      howDidYouFindUs: form.howDidYouFindUs,
      dateOfBirth: form.dateOfBirth,
      acceptsProgramTerms: form.acceptsProgramTerms,
      wantsEmailOffers: form.wantsEmailOffers,
    });
    const { createdAt: _createdAt, ...payload } = draft;
    const result = await submitRegistration(payload);
    setSubmitting(false);

    if (result.ok) {
      trackRegistrationSubmitted(language, fieldCount);
      setSuccess(true);
      return;
    }

    if (result.kind === "validation") {
      setFieldErrors(result.errors);
      trackRegistrationFailed(
        language,
        "server_validation",
        Object.keys(result.errors).length,
      );
      return;
    }

    if (result.kind === "duplicate") {
      setBannerError(copy.duplicateError);
      trackRegistrationFailed(language, "duplicate", 0);
      return;
    }

    if (result.kind === "rate_limited") {
      setBannerError(copy.rateLimitError);
      trackRegistrationFailed(language, "rate_limited", 0);
      return;
    }

    if (result.kind === "network") {
      setBannerError(copy.networkError);
      trackRegistrationFailed(language, "network_error", 0);
      return;
    }

    setBannerError(copy.unknownError);
    trackRegistrationFailed(language, "unknown", 0);
  }

  if (success) {
    return (
      <section className="pickup-panel">
        <span className="pickup-confirm-badge">{copy.successTitle}</span>
        <h1 className="pickup-title brand-display uppercase">{copy.successTitle}</h1>
        <p className="pickup-lead">{copy.successBody}</p>
        <div className="pickup-actions">
          <Link href="/#brasa-points" className="button-primary inline-flex">
            {copy.successHomeLink}
            <span aria-hidden="true">→</span>
          </Link>
          <Link href="/" className="button-secondary inline-flex">
            {copy.backButton}
          </Link>
        </div>
      </section>
    );
  }

  const hasFieldErrors = Object.keys(fieldErrors).length > 0;

  return (
    <section className="pickup-panel">
      <h1 className="pickup-title brand-display uppercase">{copy.formTitle}</h1>
      <p className="pickup-lead">{copy.formSubtitle}</p>

      <p className="pickup-notice">
        {copy.orderNotice}{" "}
        <Link href="/pickup" className="register-inline-link">
          {copy.orderNoticePickupLink}
        </Link>
      </p>

      {bannerError ? (
        <p className="register-banner-error" role="alert">
          {bannerError}
        </p>
      ) : null}

      {hasFieldErrors ? (
        <p className="register-banner-error" role="alert">
          {copy.errorSummary}
        </p>
      ) : null}

      <form className="pickup-form register-form" onSubmit={handleSubmit} noValidate>
        <label className="pickup-field">
          <span>{copy.fullNameLabel}</span>
          <input
            value={form.fullName}
            onChange={(event) => updateForm({ fullName: event.target.value })}
            placeholder={copy.fullNamePlaceholder}
            autoComplete="name"
            aria-invalid={Boolean(fieldErrors.fullName)}
          />
          <FieldError message={fieldErrors.fullName} />
        </label>

        <label className="pickup-field">
          <span>{copy.emailLabel}</span>
          <input
            type="email"
            value={form.email}
            onChange={(event) => updateForm({ email: event.target.value })}
            placeholder={copy.emailPlaceholder}
            autoComplete="email"
            aria-invalid={Boolean(fieldErrors.email)}
          />
          <FieldError message={fieldErrors.email} />
        </label>

        <label className="pickup-field">
          <span>{copy.countryLabel}</span>
          <select
            value={form.country}
            onChange={(event) => handleCountryChange(event.target.value as Country | "")}
            aria-invalid={Boolean(fieldErrors.country)}
          >
            <option value="">{copy.countryPlaceholder}</option>
            {COUNTRY_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label[language]}
              </option>
            ))}
          </select>
          <FieldError message={fieldErrors.country} />
        </label>

        <label className="pickup-field">
          <span>{copy.phoneLabel}</span>
          <span className="register-field-help">{copy.phoneHelp}</span>
          <div className="register-phone-input">
            <span className="register-phone-prefix" aria-hidden="true">
              {dialCode || "—"}
            </span>
            <input
              type="tel"
              value={form.phoneLocal}
              disabled={!form.country}
              onChange={(event) =>
                updateForm({ phoneLocal: event.target.value.replace(/[^\d\s()-]/g, "") })
              }
              placeholder={form.country ? copy.phonePlaceholder : copy.countryPlaceholder}
              autoComplete="tel-national"
              aria-invalid={Boolean(fieldErrors.phone)}
            />
          </div>
          <FieldError message={fieldErrors.phone} />
        </label>

        <label className="pickup-field">
          <span>{copy.favoriteLocationLabel}</span>
          <select
            value={form.favoriteLocation}
            disabled={!form.country}
            onChange={(event) => updateForm({ favoriteLocation: event.target.value })}
            aria-invalid={Boolean(fieldErrors.favoriteBrasalandLocation)}
          >
            <option value="">{copy.favoriteLocationPlaceholder}</option>
            {favoriteLocations.map(({ name, city }) => (
              <option key={name} value={name}>
                {name} · {city}
              </option>
            ))}
          </select>
          <span className="register-field-help">{copy.favoriteLocationHelp}</span>
          <FieldError message={fieldErrors.favoriteBrasalandLocation} />
        </label>

        <label className="pickup-field">
          <span>
            {copy.discoveryLabel}
            <span className="register-optional-tag">{copy.discoveryOptionalLabel}</span>
          </span>
          <select
            value={form.howDidYouFindUs}
            onChange={(event) =>
              updateForm({ howDidYouFindUs: event.target.value as DiscoveryChannel | "" })
            }
            aria-invalid={Boolean(fieldErrors.howDidYouFindUs)}
          >
            <option value="">{copy.discoveryPlaceholder}</option>
            {DISCOVERY_CHANNEL_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {copy[option.labelKey]}
              </option>
            ))}
          </select>
          <FieldError message={fieldErrors.howDidYouFindUs} />
        </label>

        <BirthDatePicker
          key={birthDatePickerKey}
          language={language}
          value={form.dateOfBirth}
          onChange={(dateOfBirth) => updateForm({ dateOfBirth })}
          invalid={Boolean(fieldErrors.dateOfBirth)}
          errorMessage={fieldErrors.dateOfBirth}
        />

        <fieldset className="register-fieldset">
          <legend>{copy.dietaryLegend}</legend>
          <p className="register-field-help">{copy.dietaryHelp}</p>
          <div className="register-checkbox-grid">
            {DIETARY_OPTIONS.map((option) => (
              <label key={option.value} className="register-checkbox-label">
                <input
                  type="checkbox"
                  checked={form.dietaryPreferences.includes(option.value)}
                  onChange={(event) => toggleDietary(option.value, event.target.checked)}
                />
                <span>{copy[option.labelKey]}</span>
              </label>
            ))}
          </div>
          <FieldError message={fieldErrors.dietaryPreferences} />
        </fieldset>

        <fieldset className="register-fieldset">
          <legend>{copy.consentLegend}</legend>
          <label className="register-checkbox-label">
            <input
              type="checkbox"
              checked={form.acceptsProgramTerms}
              onChange={(event) => updateForm({ acceptsProgramTerms: event.target.checked })}
              aria-invalid={Boolean(fieldErrors.acceptsProgramTerms)}
            />
            <span>{copy.acceptTermsLabel}</span>
          </label>
          <FieldError message={fieldErrors.acceptsProgramTerms} />
          <label className="register-checkbox-label">
            <input
              type="checkbox"
              checked={form.wantsEmailOffers}
              onChange={(event) => updateForm({ wantsEmailOffers: event.target.checked })}
            />
            <span>{copy.emailOffersLabel}</span>
          </label>
        </fieldset>

        <div className="pickup-actions">
          <button type="submit" className="button-primary" disabled={submitting}>
            {submitting ? copy.submittingLabel : copy.submitButton}
          </button>
          <button type="button" className="button-secondary" onClick={handleClear} disabled={submitting}>
            {copy.clearButton}
          </button>
        </div>
      </form>
    </section>
  );
}
