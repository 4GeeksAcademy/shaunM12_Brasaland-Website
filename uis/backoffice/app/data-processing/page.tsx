import Link from "next/link";
import { DataList } from "@/components/data-list";
import {
  buildDataProcessingDashboard,
  DATA_PROCESSING_COUNTRY_OPTIONS,
} from "@/lib/data-processing";

function formatNumber(value: number): string {
  return new Intl.NumberFormat("en-US").format(value);
}

function formatCurrency(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: value >= 100 ? 0 : 2,
  }).format(value);
}

function niceChartMax(value: number): number {
  if (value <= 0) {
    return 100;
  }
  const padded = value * 1.05;
  const magnitude = 10 ** Math.floor(Math.log10(padded));
  const normalized = padded / magnitude;
  const niceNormalized =
    normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 5 ? 5 : 10;
  return niceNormalized * magnitude;
}

function formatShortDay(isoDate: string): string {
  const parsed = new Date(`${isoDate}T00:00:00.000Z`);
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(parsed);
}

function buildFilterHref(options: {
  country: string;
  location?: string;
  referenceDate?: string;
}): string {
  const params = new URLSearchParams();
  if (options.country && options.country !== "All") {
    params.set("country", options.country);
  }
  if (options.location && options.location !== "All") {
    params.set("location", options.location);
  }
  if (options.referenceDate) {
    params.set("referenceDate", options.referenceDate);
  }
  const query = params.toString();
  return query ? `/data-processing?${query}` : "/data-processing";
}

export default async function DataProcessingPage({
  searchParams,
}: {
  searchParams?: Promise<{ country?: string; location?: string; referenceDate?: string }>;
}): Promise<React.JSX.Element> {
  const resolvedSearchParams = await searchParams;
  const dashboard = buildDataProcessingDashboard({
    country: resolvedSearchParams?.country,
    location: resolvedSearchParams?.location,
    referenceDate: resolvedSearchParams?.referenceDate,
  });

  const maxDailyRevenue = Math.max(...dashboard.revenueByDayUSD.map((row) => row.value), 0);
  const chartMax = niceChartMax(maxDailyRevenue);
  const chartMid = chartMax / 2;
  const chartBarMaxPx = 128;
  const countryQueryValue =
    dashboard.countryFilter === "All" ? "" : dashboard.countryFilter;
  const locationQueryValue =
    dashboard.locationFilter === "All" ? "" : dashboard.locationFilter;
  const scopeCaption =
    dashboard.locationFilter === "All"
      ? dashboard.countryFilter === "All"
        ? "Full 14-site network"
        : `${dashboard.countryFilter} · all sites`
      : dashboard.focusLocationName;

  return (
    <main className="bo-page">
      <div className="mx-auto max-w-6xl space-y-6">
        <header className="bo-header">
          <p className="bo-eyebrow">Brasaland Data Processing</p>
          <h1 className="mt-2 bo-title">Sales &amp; Operations Snapshot</h1>
          <p className="mt-2 max-w-3xl text-sm bo-muted">
            Explore sample sales, waste, and performance across Brasaland&apos;s 14 restaurants —
            filter by country, location, and date.
          </p>
          <p className="mt-3 text-sm text-[color:var(--bo-fg-secondary)]">
            Sample sales window:{" "}
            <time dateTime={dashboard.samplePeriodStart}>{dashboard.samplePeriodStart}</time>
            {" – "}
            <time dateTime={dashboard.samplePeriodEnd}>{dashboard.samplePeriodEnd}</time>
            {" "}({dashboard.datesWithSales.length} days with tickets). Daily KPIs and the focus
            location card use the reference date; lists marked “Full sample window” use the whole
            period.
          </p>
        </header>

        <section className="bo-card space-y-4">
          <form className="grid gap-4 md:grid-cols-2 xl:grid-cols-4" method="get">
            <label className="text-sm text-[color:var(--bo-fg)]">
              Country scope
              <select
                name="country"
                defaultValue={countryQueryValue}
                className="mt-1 w-full rounded-xl border border-[color:var(--bo-input-border)] bg-[color:var(--bo-input-bg)] px-3 py-2 text-[color:var(--bo-fg)] outline-none transition focus:border-[color:var(--bo-focus-border)] focus:ring-4 focus:ring-[color:var(--bo-focus-ring)]"
              >
                {DATA_PROCESSING_COUNTRY_OPTIONS.map((option) => (
                  <option key={option} value={option === "All" ? "" : option}>
                    {option}
                  </option>
                ))}
              </select>
              <span className="mt-1 block text-xs bo-muted">
                All (14), Colombia (7), or United States (7).
              </span>
            </label>

            <label className="text-sm text-[color:var(--bo-fg)]">
              Ops location
              <select
                name="location"
                defaultValue={locationQueryValue}
                className="mt-1 w-full rounded-xl border border-[color:var(--bo-input-border)] bg-[color:var(--bo-input-bg)] px-3 py-2 text-[color:var(--bo-fg)] outline-none transition focus:border-[color:var(--bo-focus-border)] focus:ring-4 focus:ring-[color:var(--bo-focus-ring)]"
              >
                <option value="">All locations</option>
                {dashboard.locationOptions.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.name}
                  </option>
                ))}
              </select>
              <span className="mt-1 block text-xs bo-muted">
                Drill into one restaurant within the country scope.
              </span>
            </label>

            <label className="text-sm text-[color:var(--bo-fg)]">
              Reference date
              <input
                type="date"
                name="referenceDate"
                min={dashboard.samplePeriodStart}
                max={dashboard.samplePeriodEnd}
                defaultValue={dashboard.referenceDate}
                className="mt-1 w-full rounded-xl border border-[color:var(--bo-input-border)] bg-[color:var(--bo-input-bg)] px-3 py-2 text-[color:var(--bo-fg)] outline-none transition focus:border-[color:var(--bo-focus-border)] focus:ring-4 focus:ring-[color:var(--bo-focus-ring)]"
              />
              <span className="mt-1 block text-xs bo-muted">
                Defaults to the latest day with sales.
              </span>
            </label>

            <div className="flex items-end gap-2">
              <button
                type="submit"
                className="bo-btn-primary w-full rounded-xl px-3 py-2 text-sm normal-case tracking-normal"
              >
                Refresh reports
              </button>
              <Link
                href="/data-processing"
                className="rounded-xl border border-[color:var(--bo-input-border)] px-3 py-2 text-sm bo-fg-secondary transition hover:bg-[color:var(--bo-accent-soft)]"
              >
                Reset
              </Link>
            </div>
          </form>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs uppercase tracking-[0.12em] bo-muted">Jump to</span>
            {dashboard.quickDayChips.map((chip) => {
              const isActive = chip.date === dashboard.referenceDate;
              return (
                <Link
                  key={chip.date}
                  href={buildFilterHref({
                    country: countryQueryValue,
                    location: locationQueryValue,
                    referenceDate: chip.date,
                  })}
                  className={`rounded-lg border px-3 py-1.5 text-sm transition ${
                    isActive
                      ? "border-[color:var(--bo-focus-border)] bg-[color:var(--bo-accent-soft)] text-[color:var(--bo-heading)]"
                      : "border-[color:var(--bo-input-border)] bo-fg-secondary hover:bg-[color:var(--bo-accent-soft)]"
                  }`}
                >
                  {chip.label}
                  <span className="ml-1 bo-muted">({formatShortDay(chip.date)})</span>
                </Link>
              );
            })}
          </div>
        </section>

        <section className="grid gap-4 md:grid-cols-4">
          <article className="bo-stat-info">
            <p className="bo-info-label text-xs uppercase tracking-[0.12em]">Ops locations</p>
            <p className="mt-1 text-3xl font-extrabold text-[color:var(--bo-heading)]">
              {dashboard.opsLocationsCount}
            </p>
            <p className="text-xs text-[color:var(--bo-muted)]">{scopeCaption}</p>
          </article>
          <article className="bo-stat-accent">
            <p className="text-xs uppercase tracking-[0.12em] text-[color:var(--bo-accent-muted)]">
              Daily revenue (USD)
            </p>
            <p className="mt-1 text-3xl font-extrabold text-[color:var(--bo-heading)]">
              {formatCurrency(dashboard.dailyRevenueUSD)}
            </p>
            <p className="text-xs text-[color:var(--bo-muted)]">
              Selected day · {dashboard.referenceDate} · {scopeCaption}
              <br />
              COP ${formatNumber(dashboard.dailyRevenueCOP)}
            </p>
          </article>
          <article className="bo-stat-success">
            <p className="text-xs uppercase tracking-[0.12em] text-[color:var(--bo-success-fg)]">
              Avg ticket that day (USD)
            </p>
            <p className="mt-1 text-3xl font-extrabold text-[color:var(--bo-heading)]">
              {formatCurrency(dashboard.averageTicketUSD)}
            </p>
            <p className="text-xs text-[color:var(--bo-muted)]">
              Selected day · {dashboard.salesOnDateCount} ticket
              {dashboard.salesOnDateCount === 1 ? "" : "s"} · {scopeCaption}
            </p>
          </article>
          <article className="bo-danger-panel rounded-xl p-4">
            <p className="text-xs uppercase tracking-[0.12em] text-[color:var(--bo-error-fg)]">
              {dashboard.locationFilter === "All" && dashboard.opsLocationsCount > 1
                ? "Network margin %"
                : "Location margin %"}
            </p>
            <p className="mt-1 text-3xl font-extrabold text-[color:var(--bo-error-fg)]">
              {dashboard.focusMarginPercent}%
            </p>
            <p className="text-xs text-[color:var(--bo-error-fg)]/80">
              {dashboard.focusLocationName} · selected day · waste{" "}
              {formatCurrency(dashboard.wasteCostUSD)}
            </p>
          </article>
        </section>

        <section className="rounded-2xl border border-[color:var(--bo-card-border)] bg-[color:var(--bo-card)] p-5">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-[color:var(--bo-accent-muted)]">
                Revenue by day (USD)
              </h2>
              <p className="mt-1 text-sm bo-muted">
                Full sample window · {scopeCaption}. Highlighted bar is the reference date.
              </p>
            </div>
          </div>
          <div className="mt-5 flex gap-3">
            <div
              className="flex h-40 flex-col justify-between pb-6 text-right text-[10px] tabular-nums bo-muted sm:text-xs"
              aria-hidden="true"
            >
              <span>{formatCurrency(chartMax)}</span>
              <span>{formatCurrency(chartMid)}</span>
              <span>{formatCurrency(0)}</span>
            </div>
            <ul className="flex min-w-0 flex-1 items-end gap-1.5 sm:gap-2">
              {dashboard.revenueByDayUSD.map((row) => {
                const barHeightPx = Math.max(
                  4,
                  Math.round((row.value / chartMax) * chartBarMaxPx),
                );
                const isSelected = row.label === dashboard.referenceDate;
                return (
                  <li key={row.label} className="flex min-w-0 flex-1 flex-col items-center gap-1">
                    <span
                      className={`truncate text-[10px] tabular-nums sm:text-xs ${
                        isSelected
                          ? "font-semibold text-[color:var(--bo-blue)]"
                          : "bo-muted"
                      }`}
                    >
                      {formatCurrency(row.value)}
                    </span>
                    <Link
                    href={buildFilterHref({
                      country: countryQueryValue,
                      location: locationQueryValue,
                      referenceDate: row.label,
                    })}
                      title={`${row.label}: ${formatCurrency(row.value)}`}
                      className={`block w-full rounded-t-md transition ${
                        isSelected
                          ? "bg-[color:var(--bo-blue)] ring-2 ring-[color:var(--bo-blue-border)] ring-offset-1 ring-offset-[color:var(--bo-card)]"
                          : "bg-[color:var(--bo-blue-border)] hover:bg-[color:var(--bo-blue)]"
                      }`}
                      style={{ height: `${barHeightPx}px` }}
                      aria-label={`Set reference date to ${row.label}, revenue ${formatCurrency(row.value)}`}
                    />
                    <span className="truncate text-[10px] bo-muted sm:text-xs">
                      {formatShortDay(row.label)}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>

        <section className="grid gap-4 lg:grid-cols-3">
          <DataList
            title="Locations by country"
            caption={
              dashboard.countryFilter === "All"
                ? "14-site network"
                : `${dashboard.countryFilter} · country scope`
            }
            rows={dashboard.locationsByCountry}
          />
          <DataList
            title="Locations by city"
            caption={
              dashboard.countryFilter === "All"
                ? "14-site network"
                : `${dashboard.countryFilter} · country scope`
            }
            rows={dashboard.locationsByCity}
          />
          <DataList
            title="Payment method mix"
            caption={`Full sample window · ${scopeCaption}`}
            rows={dashboard.paymentMethodMix}
          />
          <DataList
            title="Top selling items"
            caption={`Full sample window · ${scopeCaption}`}
            rows={dashboard.topSellingItems}
          />
          <DataList
            title="Waste by reason"
            caption={`Full sample window · ${scopeCaption}`}
            rows={dashboard.wasteByReason}
          />
          <DataList
            title="Location performance score"
            caption={`Full sample window · ${scopeCaption}`}
            rows={dashboard.locationPerformance}
          />
          <DataList
            title="Country revenue (USD)"
            caption={`Full sample window · ${scopeCaption}`}
            rows={dashboard.countryRevenueUSD}
          />
        </section>

        <section className="rounded-2xl border border-[color:var(--bo-card-border)] bg-[color:var(--bo-panel)] p-5">
          <h2 className="text-lg font-bold text-[color:var(--bo-accent-muted)]">
            Cross-border FX preview
          </h2>
          <p className="mt-1 text-sm bo-muted">
            Selected day USD sales → COP at fixed demo rate (1 USD = 4,000 COP): COP{" "}
            {formatNumber(dashboard.revenueUsdAsCop)}.
            {dashboard.revenueUsdAsCop === 0
              ? " No USD sales on this reference date."
              : null}
          </p>
        </section>

        <section className="rounded-2xl border border-[color:var(--bo-card-border)] bg-[color:var(--bo-card)] p-5">
          <h2 className="text-lg font-bold text-[color:var(--bo-accent-muted)]">Engine checks</h2>
          <p className="mt-1 text-sm bo-muted">
            Shared lookup, filter, and validation helpers used by this snapshot — kept secondary so
            the ops story stays front and center.
          </p>
          <div className="mt-4 grid gap-3 md:grid-cols-2 lg:grid-cols-5">
            <article className="rounded-lg border border-[color:var(--bo-input-border)]/70 bg-[color:var(--bo-panel)] p-3">
              <p className="text-xs uppercase tracking-[0.12em] bo-muted">Sales in scope</p>
              <p className="mt-1 text-2xl font-semibold text-[color:var(--bo-heading)]">
                {dashboard.salesByLocationCount}
              </p>
            </article>
            <article className="rounded-lg border border-[color:var(--bo-input-border)]/70 bg-[color:var(--bo-panel)] p-3">
              <p className="text-xs uppercase tracking-[0.12em] bo-muted">Sales on date</p>
              <p className="mt-1 text-2xl font-semibold text-[color:var(--bo-heading)]">
                {dashboard.salesOnDateCount}
              </p>
            </article>
            <article className="rounded-lg border border-[color:var(--bo-input-border)]/70 bg-[color:var(--bo-panel)] p-3">
              <p className="text-xs uppercase tracking-[0.12em] bo-muted">Meat menu items</p>
              <p className="mt-1 text-2xl font-semibold text-[color:var(--bo-heading)]">
                {dashboard.meatItemsCount}
              </p>
            </article>
            <article className="rounded-lg border border-[color:var(--bo-input-border)]/70 bg-[color:var(--bo-panel)] p-3">
              <p className="text-xs uppercase tracking-[0.12em] bo-muted">Active locations</p>
              <p className="mt-1 text-2xl font-semibold text-[color:var(--bo-heading)]">
                {dashboard.activeLocationsCount}
              </p>
            </article>
            <article className="rounded-lg border border-[color:var(--bo-input-border)]/70 bg-[color:var(--bo-panel)] p-3">
              <p className="text-xs uppercase tracking-[0.12em] bo-muted">Capacity search index</p>
              <p className="mt-1 text-2xl font-semibold text-[color:var(--bo-heading)]">
                {dashboard.capacityBinarySearchIndex}
              </p>
            </article>
          </div>
          <div className="mt-3 grid gap-3 md:grid-cols-3">
            <p className="rounded-lg border border-[color:var(--bo-input-border)]/70 bg-[color:var(--bo-panel)] px-3 py-2 text-sm bo-fg-secondary">
              Location catalog: {dashboard.locationByIdFound ? "OK" : "Missing"}
            </p>
            <p className="rounded-lg border border-[color:var(--bo-input-border)]/70 bg-[color:var(--bo-panel)] px-3 py-2 text-sm bo-fg-secondary">
              Menu catalog: {dashboard.menuItemByNameFound ? "OK" : "Missing"}
            </p>
            <p className="rounded-lg border border-[color:var(--bo-input-border)]/70 bg-[color:var(--bo-panel)] px-3 py-2 text-sm bo-fg-secondary">
              Record checks: menu {dashboard.menuValidationPassed ? "OK" : "fail"} · sale{" "}
              {dashboard.saleValidationPassed ? "OK" : "fail"} · location{" "}
              {dashboard.locationValidationPassed ? "OK" : "fail"}
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
