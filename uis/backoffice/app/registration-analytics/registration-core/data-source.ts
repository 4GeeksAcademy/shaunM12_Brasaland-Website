import { fetchRegistrations } from "@/lib/registrations-api";

import { BrasaPointsRegistration } from "./types";

/**
 * Single source of truth for registration analytics data.
 *
 * Loads live rows from JWT-protected GET /registrations via the backoffice
 * /api/registrations proxy (context-31 P31-2).
 */
export async function getRegistrations(): Promise<BrasaPointsRegistration[]> {
  return fetchRegistrations();
}
