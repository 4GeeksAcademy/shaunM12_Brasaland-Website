import { afterEach, describe, expect, it, vi } from "vitest";

import { resolveRegistrationsEndpoint, submitRegistration } from "@/lib/registrations";

describe("website registrations client", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("defaults to same-origin registrations proxy path", () => {
    vi.stubEnv("NEXT_PUBLIC_REGISTRATIONS_API_BASE_URL", "");
    expect(resolveRegistrationsEndpoint()).toBe("/api/registrations");
  });

  it("builds direct API URL when base is configured", () => {
    vi.stubEnv("NEXT_PUBLIC_REGISTRATIONS_API_BASE_URL", "http://127.0.0.1:8000");
    expect(resolveRegistrationsEndpoint()).toBe("http://127.0.0.1:8000/registrations");
  });

  it("returns success payload on 201", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        status: 201,
        json: async () => ({
          id: "reg-123",
          createdAt: "2026-04-23T12:00:00.000Z",
        }),
      }),
    );

    const result = await submitRegistration({
      fullName: "Ana Diaz",
      email: "ana@example.com",
      phone: "+57 300 123 4567",
      country: "Colombia",
      city: "Medellín",
      dietaryPreferences: ["No restrictions"],
      howDidYouFindUs: "Social media",
      dateOfBirth: "1995-05-10",
      acceptsProgramTerms: true,
      wantsEmailOffers: false,
    });

    expect(result).toEqual({
      ok: true,
      id: "reg-123",
      createdAt: "2026-04-23T12:00:00.000Z",
    });
  });

  it("maps 422 validation errors", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        status: 422,
        json: async () => ({
          valid: false,
          errors: { email: "Enter a valid email (example: <name@email.com>)" },
        }),
      }),
    );

    const result = await submitRegistration({
      fullName: "Ana Diaz",
      email: "bad",
      phone: "+57 300 123 4567",
      country: "Colombia",
      city: "Medellín",
      dietaryPreferences: [],
      howDidYouFindUs: "Social media",
      dateOfBirth: "1995-05-10",
      acceptsProgramTerms: true,
      wantsEmailOffers: false,
    });

    expect(result).toEqual({
      ok: false,
      kind: "validation",
      errors: { email: "Enter a valid email (example: <name@email.com>)" },
    });
  });

  it("maps duplicate and rate limit responses", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        status: 409,
        json: async () => ({ message: "duplicate" }),
      })
      .mockResolvedValueOnce({
        status: 429,
        json: async () => ({ message: "rate_limited" }),
      });
    vi.stubGlobal("fetch", fetchMock);

    const payload = {
      fullName: "Ana Diaz",
      email: "ana@example.com",
      phone: "+57 300 123 4567",
      country: "Colombia" as const,
      city: "Medellín" as const,
      dietaryPreferences: ["No restrictions" as const],
      howDidYouFindUs: "Social media" as const,
      dateOfBirth: "1995-05-10",
      acceptsProgramTerms: true,
      wantsEmailOffers: false,
    };

    await expect(submitRegistration(payload)).resolves.toEqual({
      ok: false,
      kind: "duplicate",
      message: "duplicate",
    });

    await expect(submitRegistration(payload)).resolves.toEqual({
      ok: false,
      kind: "rate_limited",
      message: "rate_limited",
    });
  });
});
