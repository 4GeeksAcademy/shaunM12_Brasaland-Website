import {
  BrasaPointsRegistration,
  City,
  COUNTRY_TO_CITIES,
  Country,
  DietaryPreference,
  DiscoveryChannel,
  LOCATIONS_BY_COUNTRY_AND_CITY,
  RegistrationValidationErrors,
  RegistrationValidationResult,
} from "../types/models";
import {
  ALLOWED_DIETARY_PREFERENCES_DATA,
  ALLOWED_DISCOVERY_CHANNELS_DATA,
  EMAIL_REGEX,
  PHONE_REGEX,
} from "../validation-shared.js";

const ALLOWED_DIETARY_PREFERENCES: DietaryPreference[] =
  ALLOWED_DIETARY_PREFERENCES_DATA as DietaryPreference[];

const ALLOWED_DISCOVERY_CHANNELS: DiscoveryChannel[] =
  ALLOWED_DISCOVERY_CHANNELS_DATA as DiscoveryChannel[];

function hasAtLeastTwoWords(fullName: string): boolean {
  return fullName.trim().split(/\s+/).filter((part) => part.length > 0).length >= 2;
}

function isValidDate(dateOfBirth: string): boolean {
  return !Number.isNaN(new Date(dateOfBirth).getTime());
}

function isValidEmail(email: string): boolean {
  return EMAIL_REGEX.test(email.trim());
}

function isPhoneFormatValid(phone: string): boolean {
  return PHONE_REGEX.test(phone.trim());
}

export function calculateAge(dateOfBirth: string, referenceDate: Date = new Date()): number {
  const birthDate = new Date(dateOfBirth);

  if (Number.isNaN(birthDate.getTime())) {
    return -1;
  }

  let age = referenceDate.getUTCFullYear() - birthDate.getUTCFullYear();
  const monthDelta = referenceDate.getUTCMonth() - birthDate.getUTCMonth();
  const dayDelta = referenceDate.getUTCDate() - birthDate.getUTCDate();

  if (monthDelta < 0 || (monthDelta === 0 && dayDelta < 0)) {
    age -= 1;
  }

  return age;
}

export function getCitiesForCountry(country: Country): string[] {
  return [...COUNTRY_TO_CITIES[country]];
}

export function getFavoriteLocationsByCountryAndCity(
  country: Country,
  city: City,
): string[] {
  return [...LOCATIONS_BY_COUNTRY_AND_CITY[country][city]];
}

export function getFavoriteLocationsByCountry(
  country: Country,
): Array<{ name: string; city: City }> {
  const byCity = LOCATIONS_BY_COUNTRY_AND_CITY[country];
  const results: Array<{ name: string; city: City }> = [];

  for (const [city, names] of Object.entries(byCity)) {
    for (const name of names) {
      results.push({ name, city: city as City });
    }
  }

  return results.sort((first, second) => first.name.localeCompare(second.name, "en"));
}

export function resolveCityForFavoriteLocation(
  country: Country,
  locationName: string,
): City | null {
  const normalized = locationName.trim();
  if (!normalized) {
    return null;
  }

  for (const entry of getFavoriteLocationsByCountry(country)) {
    if (entry.name === normalized) {
      return entry.city;
    }
  }

  return null;
}

function hasCorrectCountryCode(phone: string, country: Country): boolean {
  const normalizedPhone = phone.trim();
  if (country === "Colombia") {
    return normalizedPhone.startsWith("+57");
  }

  return normalizedPhone.startsWith("+1");
}

function validatePhoneForCountry(phone: string, country: Country): boolean {
  if (!country || !isPhoneFormatValid(phone) || !hasCorrectCountryCode(phone, country)) {
    return false;
  }

  const digits = phone.replace(/\D/g, "");
  const dialCode = country === "Colombia" ? "57" : "1";
  const nationalDigits = digits.startsWith(dialCode)
    ? digits.slice(dialCode.length)
    : digits;

  return nationalDigits.length >= 10;
}

export function validateBrasaPointsRegistration(
  registration: BrasaPointsRegistration,
  referenceDate: Date = new Date(),
): RegistrationValidationResult {
  const errors: RegistrationValidationErrors = {};

  if (!hasAtLeastTwoWords(registration.fullName)) {
    errors.fullName = "Enter your full name (first and last name)";
  }

  if (!isValidEmail(registration.email)) {
    errors.email = "Enter a valid email (example: <name@email.com>)";
  }

  if (!validatePhoneForCountry(registration.phone, registration.country)) {
    errors.phone = "Enter a valid phone number for the selected country";
  }

  if (!registration.country) {
    errors.country = "Select your country";
  }

  const favoriteLocation = registration.favoriteBrasalandLocation?.trim() ?? "";
  if (!favoriteLocation) {
    errors.favoriteBrasalandLocation = "Select your favorite Brasaland location";
  } else if (registration.country) {
    const resolvedCity = resolveCityForFavoriteLocation(registration.country, favoriteLocation);
    if (!resolvedCity) {
      errors.favoriteBrasalandLocation = "Select a valid Brasaland location for your country";
    } else if (registration.city && registration.city !== resolvedCity) {
      errors.favoriteBrasalandLocation = "Select a valid Brasaland location for your country";
    }
  }

  const discoveryChannel = registration.howDidYouFindUs?.trim() ?? "";
  if (
    discoveryChannel &&
    !ALLOWED_DISCOVERY_CHANNELS.includes(discoveryChannel as DiscoveryChannel)
  ) {
    errors.howDidYouFindUs = "Select a valid option for how you found Brasaland";
  }

  if (!isValidDate(registration.dateOfBirth) || calculateAge(registration.dateOfBirth, referenceDate) < 18) {
    errors.dateOfBirth = "You must be 18 or older to register for Brasa Points";
  }

  if (!registration.acceptsProgramTerms) {
    errors.acceptsProgramTerms = "You must accept the Brasa Points program terms to continue";
  }

  registration.dietaryPreferences.forEach((preference) => {
    if (!ALLOWED_DIETARY_PREFERENCES.includes(preference)) {
      errors.dietaryPreferences = "Select valid dietary preferences";
    }
  });

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}
