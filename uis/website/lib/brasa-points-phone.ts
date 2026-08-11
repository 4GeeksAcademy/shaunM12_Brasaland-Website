import type { Country } from "@/lib/brasa-points-form";

export const COUNTRY_DIAL_CODES: Record<Country, string> = {
  Colombia: "+57",
  "United States": "+1",
};

export function dialCodeForCountry(country: Country | ""): string {
  if (!country) {
    return "";
  }
  return COUNTRY_DIAL_CODES[country];
}

export function formatPhoneWithCountryCode(
  country: Country,
  localNumber: string,
): string {
  const digits = localNumber.replace(/\D/g, "");
  if (!digits) {
    return "";
  }

  return `${COUNTRY_DIAL_CODES[country]} ${digits}`;
}

export function stripCountryCodeFromPhone(
  country: Country,
  phone: string,
): string {
  const prefix = COUNTRY_DIAL_CODES[country];
  const normalized = phone.trim();

  if (normalized.startsWith(prefix)) {
    return normalized.slice(prefix.length).trim();
  }

  return normalized.replace(/^\+\d{1,3}\s*/, "").trim();
}
