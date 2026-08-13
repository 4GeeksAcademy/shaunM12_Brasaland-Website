import {
  buildRegistrationReport,
  Country,
  getRegistrations,
  summarizeNumbers,
} from "../app/registration-analytics/registration-core";
import type { BrasaPointsRegistration } from "../../../src/types/models";

const ALL_COUNTRIES_FILTER = "All" as const;

type CountryFilter = Country | typeof ALL_COUNTRIES_FILTER;

export interface ChartDatum {
  label: string;
  value: number;
}

export interface RegistrationDashboard {
  countryFilter: CountryFilter;
  referenceDate: string;
  totalRegistrations: number;
  emailOptInCount: number;
  emailOptInRate: number;
  ageAverage: number;
  ageMinimum: number;
  ageMaximum: number;
  registrationsByCountry: ChartDatum[];
  registrationsByCity: ChartDatum[];
  registrationsByDiscoveryChannel: ChartDatum[];
  dietaryPreferenceSelections: ChartDatum[];
  favoriteLocationSelections: ChartDatum[];
  cityRegistrationSummary: ChartDatum[];
}

function toChartData<T extends string>(
  source: Record<T, number>,
  includeZeroValues = false,
): ChartDatum[] {
  return (Object.entries(source) as Array<[T, number]>)
    .filter(([, value]) => includeZeroValues || value > 0)
    .sort((a, b) => b[1] - a[1])
    .map(([label, value]) => ({ label, value }));
}

function countFavoriteLocations(registrations: BrasaPointsRegistration[]): ChartDatum[] {
  const counts = new Map<string, number>();

  for (const registration of registrations) {
    const label = registration.favoriteBrasalandLocation?.trim();
    if (!label) {
      continue;
    }
    counts.set(label, (counts.get(label) ?? 0) + 1);
  }

  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([label, value]) => ({ label, value }));
}

function normalizeCountryFilter(value?: string): CountryFilter {
  if (value === "Colombia" || value === "United States") {
    return value;
  }

  return ALL_COUNTRIES_FILTER;
}

function startOfUtcDay(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

function todayUtc(): Date {
  return startOfUtcDay(new Date());
}

function normalizeReferenceDate(value?: string): Date {
  if (!value) {
    return todayUtc();
  }

  const parsed = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime())) {
    return todayUtc();
  }

  return parsed;
}

function filterByCountry<T extends { country: Country }>(
  rows: T[],
  countryFilter: CountryFilter,
): T[] {
  if (countryFilter === ALL_COUNTRIES_FILTER) {
    return rows;
  }

  return rows.filter((row) => row.country === countryFilter);
}

export async function buildRegistrationDashboard(options?: {
  country?: string;
  referenceDate?: string;
}): Promise<RegistrationDashboard> {
  const countryFilter = normalizeCountryFilter(options?.country);
  const referenceDate = normalizeReferenceDate(options?.referenceDate);

  const allRegistrations = await getRegistrations();
  const registrations = filterByCountry(allRegistrations, countryFilter);

  const registrationReport = buildRegistrationReport(registrations, referenceDate);

  const cityCounts = Object.values(registrationReport.registrationsByCity).filter(
    (count) => count > 0,
  );
  const citySummary = summarizeNumbers(cityCounts);

  return {
    countryFilter,
    referenceDate: referenceDate.toISOString().slice(0, 10),
    totalRegistrations: registrationReport.totalRegistrations,
    emailOptInCount: registrationReport.emailOptInCount,
    emailOptInRate:
      registrationReport.totalRegistrations === 0
        ? 0
        : Number(
            ((registrationReport.emailOptInCount / registrationReport.totalRegistrations) * 100).toFixed(
              2,
            ),
          ),
    ageAverage: registrationReport.ageSummary.average,
    ageMinimum: registrationReport.ageSummary.minimum,
    ageMaximum: registrationReport.ageSummary.maximum,
    registrationsByCountry: toChartData(registrationReport.registrationsByCountry, true),
    registrationsByCity: toChartData(registrationReport.registrationsByCity),
    registrationsByDiscoveryChannel: toChartData(registrationReport.registrationsByDiscoveryChannel),
    dietaryPreferenceSelections: toChartData(registrationReport.dietaryPreferenceSelections),
    favoriteLocationSelections: countFavoriteLocations(registrations),
    cityRegistrationSummary: [
      { label: "Cities with signups", value: cityCounts.length },
      { label: "Average signups per city", value: citySummary.average },
      { label: "Quietest city", value: citySummary.minimum },
      { label: "Busiest city", value: citySummary.maximum },
    ],
  };
}

export const REGISTRATION_COUNTRY_OPTIONS: Array<CountryFilter> = [
  ALL_COUNTRIES_FILTER,
  "Colombia",
  "United States",
];
