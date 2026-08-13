"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";

import ErrorState from "@/components/ui/ErrorState";
import LoadingState from "@/components/ui/LoadingState";
import { formatLocationLabel } from "@/lib/inventory-constants";
import {
  fetchOpsTelemetryReport,
  formatRatioPercent,
  summarizeOpsTelemetry,
  type OpsTelemetryReport,
} from "@/lib/ops-telemetry";

const PAGE_SIZE = 15;

function isoDateDaysAgo(days: number): string {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() - days);
  return date.toISOString().slice(0, 10);
}

function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

function locationLabel(locationId: number): string {
  return formatLocationLabel(locationId) || `Location ${locationId}`;
}

function usePagedRows<T>(rows: T[], resetKey: string): {
  page: number;
  setPage: (page: number) => void;
  totalPages: number;
  slice: T[];
  total: number;
  from: number;
  to: number;
} {
  const [page, setPage] = useState(1);

  useEffect(() => {
    setPage(1);
  }, [resetKey]);

  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const safePage = Math.min(Math.max(page, 1), totalPages);
  const start = (safePage - 1) * PAGE_SIZE;
  const slice = rows.slice(start, start + PAGE_SIZE);
  const from = rows.length === 0 ? 0 : start + 1;
  const to = Math.min(start + PAGE_SIZE, rows.length);

  return {
    page: safePage,
    setPage,
    totalPages,
    slice,
    total: rows.length,
    from,
    to,
  };
}

function TablePagination({
  page,
  totalPages,
  from,
  to,
  total,
  onPageChange,
}: {
  page: number;
  totalPages: number;
  from: number;
  to: number;
  total: number;
  onPageChange: (page: number) => void;
}): React.JSX.Element | null {
  if (total <= PAGE_SIZE) {
    return total > 0 ? (
      <p className="mt-3 text-xs bo-muted">
        Showing {from}–{to} of {total}
      </p>
    ) : null;
  }

  return (
    <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
      <p className="text-xs bo-muted">
        Showing {from}–{to} of {total}
      </p>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          className="rounded-lg border border-[color:var(--bo-input-border)] px-3 py-1.5 text-sm bo-fg-secondary transition hover:bg-[color:var(--bo-accent-soft)] disabled:cursor-not-allowed disabled:opacity-40"
        >
          Previous
        </button>
        <span className="text-xs bo-muted">
          Page {page} of {totalPages}
        </span>
        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
          className="rounded-lg border border-[color:var(--bo-input-border)] px-3 py-1.5 text-sm bo-fg-secondary transition hover:bg-[color:var(--bo-accent-soft)] disabled:cursor-not-allowed disabled:opacity-40"
        >
          Next
        </button>
      </div>
    </div>
  );
}

export default function OperationsAnalyticsPage(): React.JSX.Element {
  const [startDate, setStartDate] = useState(isoDateDaysAgo(7));
  const [endDate, setEndDate] = useState(todayIsoDate());
  const [report, setReport] = useState<OpsTelemetryReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async (start: string, end: string) => {
    setLoading(true);
    setError("");
    try {
      const nextReport = await fetchOpsTelemetryReport({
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

  const summary = useMemo(() => summarizeOpsTelemetry(report), [report]);
  const consumption = report?.metrics.daily_consumption_by_product_and_location ?? [];
  const stockOuts = report?.metrics.stock_out_frequency ?? [];
  const waste = report?.metrics.waste_loss_ratio ?? [];
  const auth = report?.metrics.auth_failure_rate_per_day ?? [];

  const rangeKey =
    report != null
      ? `${report.period.from}|${report.period.to}`
      : `${startDate}|${endDate}`;
  const rangeCaption =
    report != null
      ? `${report.period.from.slice(0, 10)} → ${report.period.to.slice(0, 10)}`
      : `${startDate} → ${endDate}`;

  const consumptionPage = usePagedRows(consumption, rangeKey);
  const stockOutsPage = usePagedRows(stockOuts, rangeKey);
  const wastePage = usePagedRows(waste, rangeKey);
  const authPage = usePagedRows(auth, rangeKey);

  return (
    <main className="bo-page">
      <div className="mx-auto max-w-6xl space-y-6">
        <header className="bo-header">
          <p className="bo-eyebrow">Operations</p>
          <h1 className="mt-2 bo-title">Kitchen &amp; Stock Insights</h1>
          <p className="mt-2 max-w-3xl text-sm bo-muted">
            Track daily ingredient use, stock-outs, waste, and login issues across restaurants.
          </p>
          <p className="mt-3 text-sm text-[color:var(--bo-fg-secondary)]">
            Live ops events · choose a date range · separate from{" "}
            <Link href="/website-analytics" className="underline underline-offset-2">
              guest journey
            </Link>{" "}
            and weekly{" "}
            <Link href="/reporting" className="underline underline-offset-2">
              reporting
            </Link>
            .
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
                {loading ? "Loading…" : "Refresh report"}
              </button>
              <Link
                href="/operations-analytics"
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
          <LoadingState label="Loading kitchen & stock insights…" />
        ) : error && !report ? (
          <ErrorState
            message={error}
            onRetry={() => void load(startDate, endDate)}
            showHomeLink={false}
          />
        ) : report ? (
          <>
            <section className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              <article className="bo-stat-accent">
                <p className="text-xs uppercase tracking-[0.12em] text-[color:var(--bo-accent-muted)]">
                  Consumption qty
                </p>
                <p className="mt-1 text-3xl font-extrabold text-[color:var(--bo-heading)]">
                  {summary.consumptionQuantity.toLocaleString()}
                </p>
                <p className="mt-1 text-xs bo-muted">
                  Selected range · {summary.consumptionRows} rows · network
                </p>
              </article>
              <article className="bo-stat-info">
                <p className="bo-info-label text-xs uppercase tracking-[0.12em]">
                  Stock-out events
                </p>
                <p className="mt-1 text-3xl font-extrabold text-[color:var(--bo-heading)]">
                  {summary.stockOutEvents.toLocaleString()}
                </p>
                <p className="text-xs text-[color:var(--bo-muted)]">Selected range · network</p>
              </article>
              <article className="bo-stat-success">
                <p className="text-xs uppercase tracking-[0.12em] text-[color:var(--bo-success-fg)]">
                  Avg waste ratio
                </p>
                <p className="mt-1 text-3xl font-extrabold text-[color:var(--bo-success)]">
                  {formatRatioPercent(summary.wasteRatioAverage)}
                </p>
                <p className="text-xs text-[color:var(--bo-muted)]">Selected range · network</p>
              </article>
              <article className="bo-card">
                <p className="bo-eyebrow">Avg auth failure</p>
                <p className="mt-2 text-3xl font-extrabold text-[color:var(--bo-heading)]">
                  {formatRatioPercent(summary.authFailureRateAverage)}
                </p>
                <p className="mt-1 text-xs bo-muted">Selected range</p>
              </article>
            </section>

            <section className="overflow-x-auto bo-card">
              <p className="bo-eyebrow">Daily consumption by product &amp; location</p>
              <p className="mt-1 text-xs bo-muted">Selected range · 14-site network · {PAGE_SIZE} per page</p>
              {consumption.length === 0 ? (
                <p className="mt-4 text-sm bo-muted">No consumption rows for this period.</p>
              ) : (
                <>
                  <table className="bo-table mt-4">
                    <thead className="border-b border-[color:var(--bo-panel-border)] text-xs uppercase tracking-[0.1em] text-[color:var(--bo-accent-muted)]/80">
                      <tr>
                        <th className="px-3 py-2 text-left">Date</th>
                        <th className="px-3 py-2 text-left">Product</th>
                        <th className="px-3 py-2 text-left">Location</th>
                        <th className="px-3 py-2 text-right">Quantity</th>
                      </tr>
                    </thead>
                    <tbody>
                      {consumptionPage.slice.map((row) => (
                        <tr
                          key={`${row.date}-${row.product_id}-${row.location_id}-${row.quantity}`}
                          className="border-b border-[color:var(--bo-panel-border)]/60"
                        >
                          <td className="px-3 py-2 text-sm">{row.date}</td>
                          <td className="px-3 py-2 text-sm">#{row.product_id}</td>
                          <td className="px-3 py-2 text-sm">
                            {locationLabel(row.location_id)}
                          </td>
                          <td className="px-3 py-2 text-right text-sm font-semibold">
                            {Number(row.quantity).toLocaleString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <TablePagination
                    page={consumptionPage.page}
                    totalPages={consumptionPage.totalPages}
                    from={consumptionPage.from}
                    to={consumptionPage.to}
                    total={consumptionPage.total}
                    onPageChange={consumptionPage.setPage}
                  />
                </>
              )}
            </section>

            <section className="grid gap-4 lg:grid-cols-2">
              <article className="overflow-x-auto bo-card">
                <p className="bo-eyebrow">Stock-out frequency</p>
                <p className="mt-1 text-xs bo-muted">Selected range · {PAGE_SIZE} per page</p>
                {stockOuts.length === 0 ? (
                  <p className="mt-4 text-sm bo-muted">No stock-out events.</p>
                ) : (
                  <>
                    <table className="bo-table mt-4">
                      <thead className="border-b border-[color:var(--bo-panel-border)] text-xs uppercase tracking-[0.1em] text-[color:var(--bo-accent-muted)]/80">
                        <tr>
                          <th className="px-3 py-2 text-left">Date</th>
                          <th className="px-3 py-2 text-left">Product</th>
                          <th className="px-3 py-2 text-left">Location</th>
                          <th className="px-3 py-2 text-right">Count</th>
                        </tr>
                      </thead>
                      <tbody>
                        {stockOutsPage.slice.map((row) => (
                          <tr
                            key={`${row.date}-${row.product_id}-${row.location_id}-${row.count}`}
                            className="border-b border-[color:var(--bo-panel-border)]/60"
                          >
                            <td className="px-3 py-2 text-sm">{row.date}</td>
                            <td className="px-3 py-2 text-sm">#{row.product_id}</td>
                            <td className="px-3 py-2 text-sm">
                              {locationLabel(row.location_id)}
                            </td>
                            <td className="px-3 py-2 text-right text-sm font-semibold">
                              {row.count}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    <TablePagination
                      page={stockOutsPage.page}
                      totalPages={stockOutsPage.totalPages}
                      from={stockOutsPage.from}
                      to={stockOutsPage.to}
                      total={stockOutsPage.total}
                      onPageChange={stockOutsPage.setPage}
                    />
                  </>
                )}
              </article>

              <article className="overflow-x-auto bo-card">
                <p className="bo-eyebrow">Waste loss ratio</p>
                <p className="mt-1 text-xs bo-muted">Selected range · {PAGE_SIZE} per page</p>
                {waste.length === 0 ? (
                  <p className="mt-4 text-sm bo-muted">No waste ratio rows.</p>
                ) : (
                  <>
                    <table className="bo-table mt-4">
                      <thead className="border-b border-[color:var(--bo-panel-border)] text-xs uppercase tracking-[0.1em] text-[color:var(--bo-accent-muted)]/80">
                        <tr>
                          <th className="px-3 py-2 text-left">Date</th>
                          <th className="px-3 py-2 text-left">Location</th>
                          <th className="px-3 py-2 text-right">Waste</th>
                          <th className="px-3 py-2 text-right">Total</th>
                          <th className="px-3 py-2 text-right">Ratio</th>
                        </tr>
                      </thead>
                      <tbody>
                        {wastePage.slice.map((row) => (
                          <tr
                            key={`${row.date}-${row.location_id}-${row.ratio}`}
                            className="border-b border-[color:var(--bo-panel-border)]/60"
                          >
                            <td className="px-3 py-2 text-sm">{row.date}</td>
                            <td className="px-3 py-2 text-sm">
                              {locationLabel(row.location_id)}
                            </td>
                            <td className="px-3 py-2 text-right text-sm">
                              {Number(row.waste_quantity).toLocaleString()}
                            </td>
                            <td className="px-3 py-2 text-right text-sm">
                              {Number(row.total_quantity).toLocaleString()}
                            </td>
                            <td className="px-3 py-2 text-right text-sm font-semibold">
                              {formatRatioPercent(row.ratio)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    <TablePagination
                      page={wastePage.page}
                      totalPages={wastePage.totalPages}
                      from={wastePage.from}
                      to={wastePage.to}
                      total={wastePage.total}
                      onPageChange={wastePage.setPage}
                    />
                  </>
                )}
              </article>
            </section>

            <section className="overflow-x-auto bo-card">
              <p className="bo-eyebrow">Auth failure rate per day</p>
              <p className="mt-1 text-xs bo-muted">Selected range · {PAGE_SIZE} per page</p>
              {auth.length === 0 ? (
                <p className="mt-4 text-sm bo-muted">No auth telemetry for this period.</p>
              ) : (
                <>
                  <table className="bo-table mt-4">
                    <thead className="border-b border-[color:var(--bo-panel-border)] text-xs uppercase tracking-[0.1em] text-[color:var(--bo-accent-muted)]/80">
                      <tr>
                        <th className="px-3 py-2 text-left">Date</th>
                        <th className="px-3 py-2 text-right">Total</th>
                        <th className="px-3 py-2 text-right">Failed</th>
                        <th className="px-3 py-2 text-right">Failure rate</th>
                      </tr>
                    </thead>
                    <tbody>
                      {authPage.slice.map((row) => (
                        <tr
                          key={`${row.date}-${row.total}-${row.failed}`}
                          className="border-b border-[color:var(--bo-panel-border)]/60"
                        >
                          <td className="px-3 py-2 text-sm">{row.date}</td>
                          <td className="px-3 py-2 text-right text-sm">{row.total}</td>
                          <td className="px-3 py-2 text-right text-sm">{row.failed}</td>
                          <td className="px-3 py-2 text-right text-sm font-semibold">
                            {formatRatioPercent(row.failure_rate)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <TablePagination
                    page={authPage.page}
                    totalPages={authPage.totalPages}
                    from={authPage.from}
                    to={authPage.to}
                    total={authPage.total}
                    onPageChange={authPage.setPage}
                  />
                </>
              )}
            </section>
          </>
        ) : (
          <p className="text-sm bo-muted">
            No ops activity in this range yet. Place inventory orders or trigger auth events, then
            refresh.
          </p>
        )}
      </div>
    </main>
  );
}
