/** Brasa Points registration list client (context-31 P31-2). */

import type { BrasaPointsRegistration } from "@/app/registration-analytics/registration-core/types";
import { formatApiError } from "@/lib/api-error";
import { authorizedFetch } from "@/lib/http";

interface RegistrationListResponse {
  registrations: BrasaPointsRegistration[];
}

function getBaseUrl(): string {
  const configured = process.env.NEXT_PUBLIC_REGISTRATIONS_API_BASE_URL?.trim();
  if (configured) {
    return configured.replace(/\/$/, "");
  }
  return "";
}

function registrationsPath(): string {
  return getBaseUrl() ? "/registrations" : "/api/registrations";
}

function normalizeRegistration(row: BrasaPointsRegistration): BrasaPointsRegistration {
  const dateOfBirth =
    typeof row.dateOfBirth === "string"
      ? row.dateOfBirth.slice(0, 10)
      : row.dateOfBirth;

  const createdAt =
    typeof row.createdAt === "string"
      ? row.createdAt
      : new Date(row.createdAt as unknown as string).toISOString();

  return {
    ...row,
    dateOfBirth,
    createdAt,
    favoriteBrasalandLocation: row.favoriteBrasalandLocation ?? undefined,
    dietaryPreferences: row.dietaryPreferences ?? [],
  };
}

export async function fetchRegistrations(): Promise<BrasaPointsRegistration[]> {
  let response: Response;
  try {
    response = await authorizedFetch(`${getBaseUrl()}${registrationsPath()}`);
  } catch (caught) {
    if (caught instanceof Error && caught.message.toLowerCase().includes("session")) {
      throw caught;
    }
    throw new Error(
      caught instanceof Error ? caught.message : "Failed to load registrations",
    );
  }

  if (!response.ok) {
    const body = await response.text();
    throw new Error(formatApiError(response.status, body));
  }

  const data = (await response.json()) as RegistrationListResponse;
  return (data.registrations ?? []).map(normalizeRegistration);
}
