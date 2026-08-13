"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useState } from "react";

import { DataList } from "@/components/data-list";
import ErrorState from "@/components/ui/ErrorState";
import LoadingState from "@/components/ui/LoadingState";
import {
  computePickupConversionRate,
  fetchWebsiteTelemetryReport,
  formatEventLabel,
  type WebsiteTelemetryReport,
} from "@/lib/website-analytics";

const WebsiteChatActivityChart = dynamic(
  () =>
    import("@/components/website-analytics/WebsiteChatActivityChart").then(
      (module) => module.WebsiteChatActivityChart,
    ),
  {
    ssr: false,
    loading: () => <p className="text-sm bo-muted">Loading chart…</p>,
  },
);

function isoDateDaysAgo(days: number): string {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() - days);
  return date.toISOString().slice(0, 10);
}

function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

export default function WebsiteAnalyticsPage(): React.JSX.Element {
  const [startDate, setStartDate] = useState(isoDateDaysAgo(7));
  const [endDate, setEndDate] = useState(todayIsoDate());
  const [report, setReport] = useState<WebsiteTelemetryReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async (start: string, end: string) => {
    setLoading(true);
    setError("");
    try {
      const nextReport = await fetchWebsiteTelemetryReport({
        startDate: `${start}T00:00:00Z`,
        endDate: `${end}T23:59:59Z`,
      });
      setReport(nextReport);
    } catch (caught) {
      setReport(null);
      setError(caught instanceof Error ? caught.message : String(caught));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load(startDate, endDate);
  }, [endDate, load, startDate]);

  const summary = report?.metrics.summary;
  const pickupConversion = useMemo(
    () => computePickupConversionRate(report?.metrics.pickup_funnel ?? []),
    [report?.metrics.pickup_funnel],
  );

  const chatByDayRows = useMemo(
    () => report?.metrics.chat_by_day ?? [],
    [report?.metrics.chat_by_day],
  );

  const chatbotErrorRows = useMemo(
    () =>
      (report?.metrics.chatbot_errors_by_kind ?? []).map((row) => ({
        label: formatEventLabel(row.error_kind),
        value: row.count,
      })),
    [report?.metrics.chatbot_errors_by_kind],
  );

  const sectionsViewedRows = useMemo(
    () =>
      (report?.metrics.sections_viewed ?? []).map((row) => ({
        label: row.section_id,
        value: row.count,
      })),
    [report?.metrics.sections_viewed],
  );

  const eventsByTypeRows = useMemo(
    () =>
      (report?.metrics.events_by_type ?? []).map((row) => ({
        label: formatEventLabel(row.event_type),
        value: row.count,
      })),
    [report?.metrics.events_by_type],
  );

  const languageRows = useMemo(
    () =>
      (report?.metrics.language_mix ?? []).map((row) => ({
        label: row.language.toUpperCase(),
        value: row.count,
      })),
    [report?.metrics.language_mix],
  );

  const funnelRows = useMemo(
    () =>
      (report?.metrics.pickup_funnel ?? []).map((row) => ({
        label: formatEventLabel(row.step),
        value: row.count,
      })),
    [report?.metrics.pickup_funnel],
  );

  const rangeCaption =
    report != null
      ? `${report.period.from.slice(0, 10)} → ${report.period.to.slice(0, 10)}`
      : `${startDate} → ${endDate}`;

  return (
    <main className="bo-page">
      <div className="mx-auto max-w-6xl space-y-6">
        <header className="bo-header">
          <p className="bo-eyebrow">Public site</p>
          <h1 className="mt-2 bo-title">Guest Journey Insights</h1>
          <p className="mt-2 max-w-3xl text-sm bo-muted">
            Track chat, pickup, Brasa Points CTAs, scroll depth, and language use across the public
            site.
          </p>
          <p className="mt-3 text-sm text-[color:var(--bo-fg-secondary)]">
            Live website events · choose a date range · browse the public site to generate activity,
            then refresh.
          </p>
        </header>

        <section className="bo-card">
          <form
            className="grid gap-4 md:grid-cols-3"
            onSubmit={(event) => {
              event.preventDefault();
              void load(startDate, endDate);
            }}
          >
            <label className="text-sm text-[color:var(--bo-fg)]">
              Start date
              <input
                type="date"
                value={startDate}
                onChange={(event) => setStartDate(event.target.value)}
                className="mt-1 w-full rounded-xl border border-[color:var(--bo-input-border)] bg-[color:var(--bo-input-bg)] px-3 py-2 text-[color:var(--bo-fg)] outline-none transition focus:border-[color:var(--bo-focus-border)] focus:ring-4 focus:ring-[color:var(--bo-focus-ring)]"
              />
              <span className="mt-1 block text-xs bo-muted">Inclusive UTC range start.</span>
            </label>

            <label className="text-sm text-[color:var(--bo-fg)]">
              End date
              <input
                type="date"
                value={endDate}
                onChange={(event) => setEndDate(event.target.value)}
                className="mt-1 w-full rounded-xl border border-[color:var(--bo-input-border)] bg-[color:var(--bo-input-bg)] px-3 py-2 text-[color:var(--bo-fg)] outline-none transition focus:border-[color:var(--bo-focus-border)] focus:ring-4 focus:ring-[color:var(--bo-focus-ring)]"
              />
              <span className="mt-1 block text-xs bo-muted">Inclusive UTC range end.</span>
            </label>

            <div className="flex items-end gap-2">
              <button
                type="submit"
                className="bo-btn-primary w-full rounded-xl px-3 py-2 text-sm normal-case tracking-normal"
                disabled={loading}
              >
                {loading ? "Loading…" : "Refresh reports"}
              </button>
              <Link
                href="/website-analytics"
                className="rounded-xl border border-[color:var(--bo-input-border)] px-3 py-2 text-sm bo-fg-secondary transition hover:bg-[color:var(--bo-accent-soft)]"
              >
                Reset
              </Link>
            </div>
          </form>
          {report ? (
            <p className="mt-3 text-xs bo-muted">Report period: {rangeCaption}</p>
          ) : null}
          {error ? (
            <p className="mt-3 text-sm text-[color:var(--bo-error-fg)]">{error}</p>
          ) : null}
        </section>

        {loading ? (
          <LoadingState label="Loading guest journey insights…" />
        ) : error && !summary ? (
          <ErrorState
            message={error}
            onRetry={() => void load(startDate, endDate)}
            showHomeLink={false}
          />
        ) : summary ? (
          <>
            <section className="grid gap-4 md:grid-cols-3 lg:grid-cols-4">
              <article className="bo-stat-accent">
                <p className="text-xs uppercase tracking-[0.12em] text-[color:var(--bo-accent-muted)]">
                  Total events
                </p>
                <p className="mt-1 text-3xl font-extrabold text-[color:var(--bo-heading)]">
                  {summary.total_events}
                </p>
                <p className="text-xs text-[color:var(--bo-muted)]">
                  Selected range · live website events
                </p>
              </article>
              <article className="bo-stat-info">
                <p className="bo-info-label text-xs uppercase tracking-[0.12em]">Chat opens</p>
                <p className="mt-1 text-3xl font-extrabold text-[color:var(--bo-heading)]">
                  {summary.chatbot_opened}
                </p>
                <p className="text-xs text-[color:var(--bo-muted)]">Selected range</p>
              </article>
              <article className="bo-stat-info">
                <p className="bo-info-label text-xs uppercase tracking-[0.12em]">Chat messages</p>
                <p className="mt-1 text-3xl font-extrabold text-[color:var(--bo-heading)]">
                  {summary.chatbot_message_sent}
                </p>
                <p className="text-xs text-[color:var(--bo-muted)]">Selected range</p>
              </article>
              <article className="bo-stat-success">
                <p className="text-xs uppercase tracking-[0.12em] text-[color:var(--bo-success-fg)]">
                  Orders placed (demo pickup)
                </p>
                <p className="mt-1 text-3xl font-extrabold text-[color:var(--bo-success)]">
                  {summary.pickup_order_placed}
                </p>
                <p className="text-xs text-[color:var(--bo-muted)]">Selected range</p>
              </article>
            </section>

            <section className="grid gap-4 md:grid-cols-3">
              <article className="bo-card">
                <p className="bo-eyebrow">Pickup conversion</p>
                <p className="mt-2 text-3xl font-extrabold text-[color:var(--bo-heading)]">
                  {(pickupConversion * 100).toFixed(1)}%
                </p>
                <p className="mt-1 text-xs bo-muted">
                  Orders placed ÷ checkout started (demo flow)
                </p>
              </article>
              <article className="bo-card">
                <p className="bo-eyebrow">Brasa Points CTA</p>
                <p className="mt-2 text-3xl font-extrabold text-[color:var(--bo-heading)]">
                  {summary.brasa_points_cta_clicked}
                </p>
                <p className="mt-1 text-xs bo-muted">Clicks in selected range</p>
              </article>
              <article className="bo-card">
                <p className="bo-eyebrow">Language switches</p>
                <p className="mt-2 text-3xl font-extrabold text-[color:var(--bo-heading)]">
                  {summary.language_switched}
                </p>
                <p className="mt-1 text-xs bo-muted">EN ↔ ES toggles</p>
              </article>
            </section>

            <section className="grid gap-4 md:grid-cols-3">
              <article className="bo-card">
                <p className="bo-eyebrow">Chat errors</p>
                <p className="mt-2 text-3xl font-extrabold text-[color:var(--bo-heading)]">
                  {summary.chatbot_error}
                </p>
                <p className="mt-1 text-xs bo-muted">Selected range</p>
              </article>
              <article className="bo-card">
                <p className="bo-eyebrow">Checkout abandoned</p>
                <p className="mt-2 text-3xl font-extrabold text-[color:var(--bo-heading)]">
                  {summary.pickup_checkout_abandoned}
                </p>
                <p className="mt-1 text-xs bo-muted">Demo pickup flow</p>
              </article>
              <article className="bo-card">
                <p className="bo-eyebrow">Section views</p>
                <p className="mt-2 text-3xl font-extrabold text-[color:var(--bo-heading)]">
                  {summary.website_section_viewed}
                </p>
                <p className="mt-1 text-xs bo-muted">Home scroll sections</p>
              </article>
            </section>

            <section className="bo-card">
              <p className="bo-eyebrow">Chat activity by day</p>
              <p className="mt-1 text-xs bo-muted">Selected range · opens and messages</p>
              <div className="mt-4">
                <WebsiteChatActivityChart rows={chatByDayRows} />
              </div>
            </section>

            <section className="grid gap-4 lg:grid-cols-2">
              <DataList title="Pickup funnel" caption="Selected range" rows={funnelRows} />
              <DataList title="Events by type" caption="Selected range" rows={eventsByTypeRows} />
              <DataList title="Language mix" caption="Selected range" rows={languageRows} />
              <DataList title="Chat errors by kind" caption="Selected range" rows={chatbotErrorRows} />
              <DataList
                title="Home sections viewed"
                caption="Selected range"
                rows={sectionsViewedRows}
              />
            </section>
          </>
        ) : (
          <p className="text-sm bo-muted">
            No guest activity in this range yet. Browse the public site (chat, pickup, language
            toggle), then refresh.
          </p>
        )}
      </div>
    </main>
  );
}
