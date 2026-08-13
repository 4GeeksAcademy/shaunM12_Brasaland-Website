import { describe, expect, it } from "vitest";
import {
  buildDataProcessingDashboard,
  DATA_PROCESSING_COUNTRY_OPTIONS,
} from "../lib/data-processing";
import {
  SAMPLE_MENU_ITEMS,
  SAMPLE_OPERATIONS_LOCATIONS,
  SAMPLE_SALES,
  SAMPLE_WASTE,
  scoreLocationPerformance,
} from "../app/data-processing/data-processing-core";

describe("data processing dashboard adapter", () => {
  it("builds the full 14-site network totals", () => {
    const report = buildDataProcessingDashboard({
      country: "",
      referenceDate: "2026-04-28",
    });

    expect(report.totalLocations).toBe(14);
    expect(report.opsLocationsCount).toBe(14);
    expect(report.locationOptions).toHaveLength(14);
    expect(report.locationsByCountry).toEqual([
      { label: "Colombia", value: 7 },
      { label: "United States", value: 7 },
    ]);
    expect(report.samplePeriodStart).toBe("2026-04-15");
    expect(report.samplePeriodEnd).toBe("2026-04-28");
    expect(report.datesWithSales.length).toBe(14);
    expect(report.dailyRevenueUSD).toBeGreaterThan(30000);
    expect(report.averageTicketUSD).toBeGreaterThan(25);
    expect(report.locationPerformance).toHaveLength(14);
  });

  it("supports country filtering for the US half of the network", () => {
    const report = buildDataProcessingDashboard({
      country: "United States",
      referenceDate: "2026-04-28",
    });

    expect(report.countryFilter).toBe("United States");
    expect(report.totalLocations).toBe(7);
    expect(report.opsLocationsCount).toBe(7);
    expect(report.locationOptions).toHaveLength(7);
    expect(report.locationOptions.every((row) => row.country === "USA")).toBe(true);
    expect(report.locationsByCity.some((row) => row.label === "Miami Beach")).toBe(true);
    expect(report.locationPerformance.some((row) => row.label.includes("Miami Beach"))).toBe(
      true,
    );
    expect(report.countryRevenueUSD.every((row) => row.label === "USA")).toBe(true);
  });

  it("scopes KPIs to a single ops location", () => {
    const network = buildDataProcessingDashboard({
      referenceDate: "2026-04-28",
    });
    const brickell = buildDataProcessingDashboard({
      location: "LOC-09",
      referenceDate: "2026-04-28",
    });

    expect(brickell.locationFilter).toBe("LOC-09");
    expect(brickell.opsLocationsCount).toBe(1);
    expect(brickell.focusLocationName).toContain("Brickell");
    expect(brickell.locationPerformance).toHaveLength(1);
    expect(brickell.dailyRevenueUSD).toBeGreaterThan(2000);
    expect(brickell.dailyRevenueUSD).toBeLessThan(network.dailyRevenueUSD);
    expect(brickell.salesOnDateCount).toBeLessThan(network.salesOnDateCount);
  });

  it("clears an out-of-country location selection", () => {
    const report = buildDataProcessingDashboard({
      country: "Colombia",
      location: "LOC-09",
      referenceDate: "2026-04-28",
    });

    expect(report.locationFilter).toBe("All");
    expect(report.opsLocationsCount).toBe(7);
    expect(report.focusLocationName).toContain("Network");
  });

  it("scopes Colombia sales to Colombian restaurants only", () => {
    const report = buildDataProcessingDashboard({
      country: "Colombia",
      referenceDate: "2026-04-28",
    });

    expect(report.opsLocationsCount).toBe(7);
    expect(report.countryRevenueUSD.every((row) => row.label === "Colombia")).toBe(true);
    expect(report.locationPerformance.every((row) => !row.label.includes("Miami"))).toBe(true);
    expect(report.revenueByDayUSD).toHaveLength(14);
    expect(report.quickDayChips.map((chip) => chip.date)).toEqual([
      "2026-04-15",
      "2026-04-21",
      "2026-04-28",
    ]);
  });

  it("falls back to defaults for unknown filters and invalid dates", () => {
    const report = buildDataProcessingDashboard({
      country: "Unknown",
      location: "LOC-999",
      referenceDate: "invalid-date",
    });

    expect(report.countryFilter).toBe("All");
    expect(report.locationFilter).toBe("All");
    expect(report.referenceDate).toBe("2026-04-28");
    expect(report.salesOnDateCount).toBeGreaterThan(0);
  });

  it("scopes average ticket to the selected reference date", () => {
    const withSales = buildDataProcessingDashboard({
      referenceDate: "2026-04-15",
    });
    const emptyDay = buildDataProcessingDashboard({
      referenceDate: "2026-05-01",
    });

    expect(withSales.averageTicketUSD).toBeGreaterThan(0);
    expect(withSales.dailyRevenueUSD).toBeGreaterThan(0);
    expect(emptyDay.averageTicketUSD).toBe(0);
    expect(emptyDay.dailyRevenueUSD).toBe(0);
    expect(emptyDay.salesOnDateCount).toBe(0);
  });

  it("builds a full-window revenue trend and day chips", () => {
    const report = buildDataProcessingDashboard();

    expect(report.revenueByDayUSD).toHaveLength(14);
    expect(report.revenueByDayUSD.every((row) => row.value >= 0)).toBe(true);
    expect(report.revenueByDayUSD.some((row) => row.value > 0)).toBe(true);
    expect(report.quickDayChips).toHaveLength(3);
  });

  it("exports the expected country options", () => {
    expect(DATA_PROCESSING_COUNTRY_OPTIONS).toEqual(["All", "Colombia", "United States"]);
  });

  it("exposes context3 collection/search/validation outputs", () => {
    const report = buildDataProcessingDashboard({
      country: "",
      referenceDate: "2026-04-15",
    });

    expect(report.salesByLocationCount).toBeGreaterThan(0);
    expect(report.salesOnDateCount).toBeGreaterThan(0);
    expect(report.meatItemsCount).toBe(2);
    expect(report.activeLocationsCount).toBe(14);
    expect(report.locationByIdFound).toBe(true);
    expect(report.menuItemByNameFound).toBe(true);
    expect(report.capacityBinarySearchIndex).toBeGreaterThanOrEqual(0);
    expect(report.menuValidationPassed).toBe(true);
    expect(report.saleValidationPassed).toBe(true);
    expect(report.locationValidationPassed).toBe(true);
  });

  it("normalizes location scoring against peer locations", () => {
    const medellin = SAMPLE_OPERATIONS_LOCATIONS.find((location) => location.id === "LOC-01");
    const miami = SAMPLE_OPERATIONS_LOCATIONS.find((location) => location.id === "LOC-08");

    expect(medellin).toBeDefined();
    expect(miami).toBeDefined();

    const medellinScore = scoreLocationPerformance(
      medellin!,
      SAMPLE_SALES,
      SAMPLE_WASTE,
      SAMPLE_MENU_ITEMS,
    );
    const miamiScore = scoreLocationPerformance(
      miami!,
      SAMPLE_SALES,
      SAMPLE_WASTE,
      SAMPLE_MENU_ITEMS,
    );

    expect(medellinScore).toBeGreaterThanOrEqual(0);
    expect(miamiScore).toBeGreaterThanOrEqual(0);
    expect(medellinScore).toBeLessThanOrEqual(100);
    expect(miamiScore).toBeLessThanOrEqual(100);
    expect(medellinScore).not.toBe(miamiScore);
  });
});
