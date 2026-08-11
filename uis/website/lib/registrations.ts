/** Guest Brasa Points registration submit client (context-31 P31-3). */

import type { BrasaPointsRegistration } from "@/lib/brasa-points-form";

export type RegistrationSubmitPayload = Omit<BrasaPointsRegistration, "createdAt">;

export type RegistrationSubmitResult =
  | { ok: true; id: string; createdAt: string }
  | { ok: false; kind: "validation"; errors: Record<string, string> }
  | { ok: false; kind: "duplicate"; message: string }
  | { ok: false; kind: "rate_limited"; message: string }
  | { ok: false; kind: "network" | "unknown"; message: string };

export function resolveRegistrationsEndpoint(): string {
  const configured = process.env.NEXT_PUBLIC_REGISTRATIONS_API_BASE_URL?.trim();
  if (configured) {
    return `${configured.replace(/\/$/, "")}/registrations`;
  }
  return "/api/registrations";
}

export async function submitRegistration(
  payload: RegistrationSubmitPayload,
): Promise<RegistrationSubmitResult> {
  let response: Response;
  try {
    response = await fetch(resolveRegistrationsEndpoint(), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(payload),
    });
  } catch {
    return {
      ok: false,
      kind: "network",
      message: "network",
    };
  }

  let body: unknown = null;
  try {
    body = await response.json();
  } catch {
    body = null;
  }

  if (response.status === 201 && body && typeof body === "object") {
    const record = body as { id?: string; createdAt?: string };
    if (record.id && record.createdAt) {
      return { ok: true, id: record.id, createdAt: record.createdAt };
    }
  }

  if (response.status === 422 && body && typeof body === "object") {
    const errors = (body as { errors?: Record<string, string> }).errors ?? {};
    return { ok: false, kind: "validation", errors };
  }

  if (response.status === 409 && body && typeof body === "object") {
    const message =
      typeof (body as { message?: string }).message === "string"
        ? (body as { message: string }).message
        : "duplicate";
    return { ok: false, kind: "duplicate", message };
  }

  if (response.status === 429 && body && typeof body === "object") {
    const message =
      typeof (body as { message?: string }).message === "string"
        ? (body as { message: string }).message
        : "rate_limited";
    return { ok: false, kind: "rate_limited", message };
  }

  return { ok: false, kind: "unknown", message: "unknown" };
}
