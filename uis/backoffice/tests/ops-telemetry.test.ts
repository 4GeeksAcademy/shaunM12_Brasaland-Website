import { describe, expect, it } from "vitest";

import {
  formatRatioPercent,
  opsReportPath,
  summarizeOpsTelemetry,
  type OpsTelemetryReport,
} from "@/lib/ops-telemetry";

const sampleReport: OpsTelemetryReport = {
  period: { from: "2026-08-01", to: "2026-08-08" },
  metrics: {
    daily_consumption_by_product_and_location: [
      { date: "2026-08-01", product_id: 7, location_id: 3, quantity: 4 },
      { date: "2026-08-02", product_id: 7, location_id: 3, quantity: 6 },
    ],
    stock_out_frequency: [
      { date: "2026-08-01", product_id: 7, location_id: 3, count: 2 },
    ],
    waste_loss_ratio: [
      {
        date: "2026-08-01",
        location_id: 3,
        waste_quantity: 1,
        total_quantity: 4,
        ratio: 0.25,
      },
      {
        date: "2026-08-02",
        location_id: 3,
        waste_quantity: 2,
        total_quantity: 8,
        ratio: 0.25,
      },
    ],
    auth_failure_rate_per_day: [
      { date: "2026-08-01", total: 10, failed: 2, failure_rate: 0.2 },
      { date: "2026-08-02", total: 5, failed: 0, failure_rate: 0 },
    ],
  },
};

describe("ops-telemetry helpers", () => {
  it("builds the same-origin report path with date filters", () => {
    expect(opsReportPath("2026-08-01T00:00:00Z", "2026-08-08T23:59:59Z")).toBe(
      "/api/telemetry/report?start_date=2026-08-01T00%3A00%3A00Z&end_date=2026-08-08T23%3A59%3A59Z",
    );
  });

  it("summarizes KPI totals from the report payload", () => {
    expect(summarizeOpsTelemetry(sampleReport)).toEqual({
      consumptionRows: 2,
      consumptionQuantity: 10,
      stockOutEvents: 2,
      wasteRatioAverage: 0.25,
      authFailureRateAverage: 0.1,
    });
  });

  it("formats ratios as percents", () => {
    expect(formatRatioPercent(0.25)).toBe("25.0%");
  });
});
