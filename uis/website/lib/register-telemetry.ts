/** Registration funnel telemetry helpers (context-31 P31-5, D12). */

import type { SupportedLanguage } from "@/lib/home-content";
import { currentPagePath, track } from "@/lib/telemetry";

export type RegistrationFailureKind =
  | "client_validation"
  | "server_validation"
  | "duplicate"
  | "rate_limited"
  | "network_error"
  | "unknown";

export interface RegistrationFieldSnapshot {
  fullName: string;
  email: string;
  phone: string;
  country: string;
  favoriteLocation: string;
  dietaryPreferences: unknown[];
  howDidYouFindUs: string;
  dateOfBirth: string;
  acceptsProgramTerms: boolean;
  wantsEmailOffers: boolean;
}

export function countNonEmptyRegistrationFields(fields: RegistrationFieldSnapshot): number {
  let count = 0;
  if (fields.fullName.trim()) count += 1;
  if (fields.email.trim()) count += 1;
  if (fields.phone.trim()) count += 1;
  if (fields.country.trim()) count += 1;
  if (fields.favoriteLocation.trim()) count += 1;
  if (fields.howDidYouFindUs.trim()) count += 1;
  if (fields.dateOfBirth.trim()) count += 1;
  if (fields.dietaryPreferences.length > 0) count += 1;
  if (fields.acceptsProgramTerms) count += 1;
  if (fields.wantsEmailOffers) count += 1;
  return count;
}

export function trackRegistrationStarted(language: SupportedLanguage): void {
  track("registration_started", {
    page_path: currentPagePath(),
    language,
  });
}

export function trackRegistrationSubmitted(
  language: SupportedLanguage,
  fieldCount: number,
): void {
  track("registration_submitted", {
    page_path: currentPagePath(),
    language,
    field_count: Math.max(1, fieldCount),
  });
}

export function trackRegistrationFailed(
  language: SupportedLanguage,
  failureKind: RegistrationFailureKind,
  fieldErrorCount: number,
): void {
  track("registration_failed", {
    page_path: currentPagePath(),
    language,
    failure_kind: failureKind,
    field_error_count: Math.max(0, fieldErrorCount),
  });
}
