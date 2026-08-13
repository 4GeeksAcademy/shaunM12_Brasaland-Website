/** Website public telemetry report client (context-30 P30-3). */

import { formatApiError } from "@/lib/api-error";
import { authorizedFetch } from "@/lib/http";

export interface WebsiteTelemetrySummary {
  chatbot_opened: number;
  chatbot_message_sent: number;
  chatbot_error: number;
  pickup_cart_item_added: number;
  pickup_checkout_started: number;
  pickup_checkout_abandoned: number;
  pickup_order_placed: number;
  brasa_points_cta_clicked: number;
  language_switched: number;
  website_section_viewed: number;
  total_events: number;
}

export interface WebsiteChatByDayRow {
  date: string;
  chatbot_opened: number;
  chatbot_message_sent: number;
}

export interface WebsiteFunnelStep {
  step: string;
  count: number;
}

export interface WebsiteEventTypeRow {
  event_type: string;
  count: number;
}

export interface WebsiteLanguageRow {
  language: string;
  count: number;
}

export interface WebsiteChatbotErrorRow {
  error_kind: string;
  count: number;
}

export interface WebsiteSectionViewRow {
  section_id: string;
  count: number;
}

export interface WebsiteTelemetryReport {
  period: {
    from: string;
    to: string;
  };
  metrics: {
    summary: WebsiteTelemetrySummary;
    chat_by_day: WebsiteChatByDayRow[];
    pickup_funnel: WebsiteFunnelStep[];
    events_by_type: WebsiteEventTypeRow[];
    language_mix: WebsiteLanguageRow[];
    chatbot_errors_by_kind: WebsiteChatbotErrorRow[];
    sections_viewed: WebsiteSectionViewRow[];
  };
}

function getBaseUrl(): string {
  const configured = process.env.NEXT_PUBLIC_TELEMETRY_API_BASE_URL?.trim();
  if (configured) {
    return configured.replace(/\/$/, "");
  }
  return "";
}

function websiteReportPath(startDate?: string, endDate?: string): string {
  const prefix = getBaseUrl() ? "/telemetry" : "/api/telemetry";
  const params = new URLSearchParams();
  if (startDate) {
    params.set("start_date", startDate);
  }
  if (endDate) {
    params.set("end_date", endDate);
  }
  const query = params.toString();
  return `${prefix}/report/website${query ? `?${query}` : ""}`;
}

export async function fetchWebsiteTelemetryReport(options?: {
  startDate?: string;
  endDate?: string;
}): Promise<WebsiteTelemetryReport> {
  let response: Response;
  try {
    response = await authorizedFetch(
      `${getBaseUrl()}${websiteReportPath(options?.startDate, options?.endDate)}`,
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
  return JSON.parse(body) as WebsiteTelemetryReport;
}

export function formatEventLabel(eventType: string): string {
  return eventType.replaceAll("_", " ");
}

export function computePickupConversionRate(funnel: WebsiteFunnelStep[]): number {
  const started =
    funnel.find((step) => step.step === "pickup_checkout_started")?.count ?? 0;
  const placed =
    funnel.find((step) => step.step === "pickup_order_placed")?.count ?? 0;
  if (started === 0) {
    return 0;
  }
  return placed / started;
}
