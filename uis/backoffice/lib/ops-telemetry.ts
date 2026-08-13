/** Ops / inventory telemetry report client (`GET /telemetry/report`). */

import { formatApiError } from "@/lib/api-error";
import { authorizedFetch } from "@/lib/http";

export interface OpsTelemetryPeriod {
  from: string;
  to: string;
}

export interface DailyConsumptionRow {
  date: string;
  product_id: number;
  location_id: number;
  quantity: number;
}

export interface StockOutFrequencyRow {
  date: string;
  product_id: number;
  location_id: number;
  count: number;
}

export interface WasteLossRatioRow {
  date: string;
  location_id: number;
  waste_quantity: number;
  total_quantity: number;
  ratio: number;
}

export interface AuthFailureRateRow {
  date: string;
  total: number;
  failed: number;
  failure_rate: number;
}

export interface OpsTelemetryReport {
  period: OpsTelemetryPeriod;
  metrics: {
    daily_consumption_by_product_and_location: DailyConsumptionRow[];
    stock_out_frequency: StockOutFrequencyRow[];
    waste_loss_ratio: WasteLossRatioRow[];
    auth_failure_rate_per_day: AuthFailureRateRow[];
  };
}

export interface OpsTelemetrySummary {
  consumptionRows: number;
  consumptionQuantity: number;
  stockOutEvents: number;
  wasteRatioAverage: number;
  authFailureRateAverage: number;
}

function getBaseUrl(): string {
  const configured = process.env.NEXT_PUBLIC_TELEMETRY_API_BASE_URL?.trim();
  if (configured) {
    return configured.replace(/\/$/, "");
  }
  return "";
}

export function opsReportPath(startDate?: string, endDate?: string): string {
  const prefix = getBaseUrl() ? "/telemetry" : "/api/telemetry";
  const params = new URLSearchParams();
  if (startDate) {
    params.set("start_date", startDate);
  }
  if (endDate) {
    params.set("end_date", endDate);
  }
  const query = params.toString();
  return `${prefix}/report${query ? `?${query}` : ""}`;
}

export async function fetchOpsTelemetryReport(options?: {
  startDate?: string;
  endDate?: string;
}): Promise<OpsTelemetryReport> {
  let response: Response;
  try {
    response = await authorizedFetch(
      `${getBaseUrl()}${opsReportPath(options?.startDate, options?.endDate)}`,
    );
  } catch (caught) {
    if (caught instanceof Error && caught.message.toLowerCase().includes("session")) {
      throw caught;
    }
    throw new Error(
      "Cannot reach the telemetry API. Start it with: npm run api:dev",
    );
  }

  const body = await response.text();
  if (!response.ok) {
    throw new Error(formatApiError(response.status, body));
  }
  return JSON.parse(body) as OpsTelemetryReport;
}

export function summarizeOpsTelemetry(
  report: OpsTelemetryReport | null,
): OpsTelemetrySummary {
  const metrics = report?.metrics;
  const consumption = metrics?.daily_consumption_by_product_and_location ?? [];
  const stockOuts = metrics?.stock_out_frequency ?? [];
  const waste = metrics?.waste_loss_ratio ?? [];
  const auth = metrics?.auth_failure_rate_per_day ?? [];

  const consumptionQuantity = consumption.reduce(
    (sum, row) => sum + (Number(row.quantity) || 0),
    0,
  );
  const stockOutEvents = stockOuts.reduce(
    (sum, row) => sum + (Number(row.count) || 0),
    0,
  );
  const wasteRatioAverage =
    waste.length === 0
      ? 0
      : waste.reduce((sum, row) => sum + (Number(row.ratio) || 0), 0) / waste.length;
  const authFailureRateAverage =
    auth.length === 0
      ? 0
      : auth.reduce((sum, row) => sum + (Number(row.failure_rate) || 0), 0) /
        auth.length;

  return {
    consumptionRows: consumption.length,
    consumptionQuantity,
    stockOutEvents,
    wasteRatioAverage,
    authFailureRateAverage,
  };
}

export function formatRatioPercent(ratio: number): string {
  return `${(ratio * 100).toFixed(1)}%`;
}
