import { beforeEach, describe, expect, it, vi } from "vitest";

import type { BrasaPointsRegistration } from "@/app/registration-analytics/registration-core/types";
import { fetchRegistrations } from "@/lib/registrations-api";

const SAMPLE_ROW: BrasaPointsRegistration = {
  fullName: "Ana Diaz",
  email: "ana@example.com",
  phone: "+57 300 123 4567",
  country: "Colombia",
  city: "Medellín",
  favoriteBrasalandLocation: "Brasaland El Poblado",
  dietaryPreferences: ["No restrictions"],
  howDidYouFindUs: "Social media",
  dateOfBirth: "1995-05-10",
  acceptsProgramTerms: true,
  wantsEmailOffers: true,
  createdAt: "2026-04-10T12:00:00.000Z",
};

vi.mock("@/lib/http", () => ({
  authorizedFetch: vi.fn(),
}));

import { authorizedFetch } from "@/lib/http";

describe("fetchRegistrations", () => {
  beforeEach(() => {
    vi.mocked(authorizedFetch).mockReset();
  });

  it("loads registrations from the same-origin proxy path by default", async () => {
    vi.mocked(authorizedFetch).mockResolvedValue(
      new Response(JSON.stringify({ registrations: [SAMPLE_ROW] }), { status: 200 }),
    );

    const rows = await fetchRegistrations();

    expect(authorizedFetch).toHaveBeenCalledWith("/api/registrations");
    expect(rows).toHaveLength(1);
    expect(rows[0]?.fullName).toBe("Ana Diaz");
    expect(rows[0]?.dateOfBirth).toBe("1995-05-10");
  });

  it("throws a readable error when the API rejects the request", async () => {
    vi.mocked(authorizedFetch).mockResolvedValue(
      new Response(JSON.stringify({ detail: "Unauthorized" }), { status: 401 }),
    );

    await expect(fetchRegistrations()).rejects.toThrow(/Unauthorized/i);
  });
});
