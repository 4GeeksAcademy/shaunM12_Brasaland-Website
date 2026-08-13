import { beforeEach, describe, expect, it, vi } from "vitest";

import { SAMPLE_REGISTRATIONS } from "@/app/registration-analytics/registration-core/sample-data";
import {
  buildRegistrationDashboard,
  REGISTRATION_COUNTRY_OPTIONS,
} from "@/lib/registration-analytics";

vi.mock("@/app/registration-analytics/registration-core/data-source", () => ({
  getRegistrations: vi.fn(async () => SAMPLE_REGISTRATIONS),
}));

describe("registration analytics dashboard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("builds deterministic registration totals for all countries", async () => {
    const report = await buildRegistrationDashboard({
      country: "",
      referenceDate: "2026-04-23",
    });

    expect(report.totalRegistrations).toBe(6);
    expect(report.emailOptInCount).toBe(4);
    expect(report.emailOptInRate).toBe(66.67);
    expect(report.registrationsByCountry).toEqual([
      { label: "Colombia", value: 4 },
      { label: "United States", value: 2 },
    ]);
  });

  it("supports country filtering and keeps empty rows out of city charts", async () => {
    const report = await buildRegistrationDashboard({
      country: "United States",
      referenceDate: "2026-04-23",
    });

    expect(report.countryFilter).toBe("United States");
    expect(report.totalRegistrations).toBe(2);
    expect(report.registrationsByCity).toEqual([
      { label: "Miami", value: 1 },
      { label: "Orlando", value: 1 },
    ]);
  });

  it("summarizes ages, favorite locations, and city signup snapshot", async () => {
    const report = await buildRegistrationDashboard({
      country: "",
      referenceDate: "2026-04-23",
    });

    expect(report.ageAverage).toBeGreaterThan(0);
    expect(report.ageMinimum).toBeLessThanOrEqual(report.ageMaximum);
    expect(report.favoriteLocationSelections.length).toBeGreaterThan(0);
    expect(report.favoriteLocationSelections.every((row) => row.value > 0)).toBe(true);
    expect(report.cityRegistrationSummary).toEqual([
      { label: "Cities with signups", value: expect.any(Number) },
      { label: "Average signups per city", value: expect.any(Number) },
      { label: "Quietest city", value: expect.any(Number) },
      { label: "Busiest city", value: expect.any(Number) },
    ]);
    expect(report.cityRegistrationSummary[0]?.value).toBeGreaterThan(0);
  });

  it("falls back to defaults for unknown filters and invalid dates", async () => {
    const report = await buildRegistrationDashboard({
      country: "Unknown",
      referenceDate: "invalid-date",
    });

    const today = new Date().toISOString().slice(0, 10);

    expect(report.countryFilter).toBe("All");
    expect(report.referenceDate).toBe(today);
  });

  it("defaults the reference date to today when omitted", async () => {
    const report = await buildRegistrationDashboard({
      country: "",
    });

    expect(report.referenceDate).toBe(new Date().toISOString().slice(0, 10));
  });

  it("exports the expected country options", () => {
    expect(REGISTRATION_COUNTRY_OPTIONS).toEqual(["All", "Colombia", "United States"]);
  });
});
