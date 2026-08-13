"use client";

import { useCallback, useEffect, useState } from "react";

import { DataList } from "@/components/data-list";
import ErrorState from "@/components/ui/ErrorState";
import LoadingState from "@/components/ui/LoadingState";
import {
  buildRegistrationDashboard,
  REGISTRATION_COUNTRY_OPTIONS,
  type RegistrationDashboard,
} from "@/lib/registration-analytics";

function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

export default function RegistrationAnalyticsPage(): React.JSX.Element {
  const [countryFilter, setCountryFilter] = useState("");
  const [referenceDate, setReferenceDate] = useState(todayIsoDate);
  const [dashboard, setDashboard] = useState<RegistrationDashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async (country: string, date: string) => {
    setLoading(true);
    setError("");
    try {
      const nextDashboard = await buildRegistrationDashboard({
        country,
        referenceDate: date,
      });
      setDashboard(nextDashboard);
    } catch (caught) {
      setDashboard(null);
      setError(caught instanceof Error ? caught.message : String(caught));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load(countryFilter, referenceDate);
  }, [countryFilter, load, referenceDate]);

  function handleReset(): void {
    setCountryFilter("");
    setReferenceDate(todayIsoDate());
  }

  return (
    <main className="bo-page">
      <div className="mx-auto max-w-6xl space-y-6">
        <header className="bo-header">
          <p className="bo-eyebrow">Brasa Points</p>
          <h1 className="mt-2 bo-title">Loyalty Signup Insights</h1>
          <p className="mt-2 max-w-3xl text-sm bo-muted">
            See where members join from, how they found Brasaland, and how they opt into email —
            live from Brasa Points registrations.
          </p>
          <p className="mt-3 text-sm text-[color:var(--bo-fg-secondary)]">
            Live from registration records · filter by country · ages use the reference date below
            (signups themselves are not date-filtered).
          </p>
        </header>

        <section className="bo-card">
          <form
            className="grid gap-4 md:grid-cols-3"
            onSubmit={(event) => {
              event.preventDefault();
              void load(countryFilter, referenceDate);
            }}
          >
            <label className="text-sm text-[color:var(--bo-fg)]">
              Country scope
              <select
                value={countryFilter}
                onChange={(event) => setCountryFilter(event.target.value)}
                className="mt-1 w-full rounded-xl border border-[color:var(--bo-input-border)] bg-[color:var(--bo-input-bg)] px-3 py-2 text-[color:var(--bo-fg)] outline-none transition focus:border-[color:var(--bo-focus-border)] focus:ring-4 focus:ring-[color:var(--bo-focus-ring)]"
              >
                {REGISTRATION_COUNTRY_OPTIONS.map((option) => (
                  <option key={option} value={option === "All" ? "" : option}>
                    {option}
                  </option>
                ))}
              </select>
            </label>

            <label className="text-sm text-[color:var(--bo-fg)]">
              Reference date
              <input
                type="date"
                value={referenceDate}
                onChange={(event) => setReferenceDate(event.target.value)}
                className="mt-1 w-full rounded-xl border border-[color:var(--bo-input-border)] bg-[color:var(--bo-input-bg)] px-3 py-2 text-[color:var(--bo-fg)] outline-none transition focus:border-[color:var(--bo-focus-border)] focus:ring-4 focus:ring-[color:var(--bo-focus-ring)]"
              />
              <span className="mt-1 block text-xs bo-muted">
                Used for member age calculations.
              </span>
            </label>

            <div className="flex items-end gap-2">
              <button
                type="submit"
                className="bo-btn-primary w-full rounded-xl px-3 py-2 text-sm normal-case tracking-normal"
                disabled={loading}
              >
                {loading ? "Loading…" : "Refresh reports"}
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="rounded-xl border border-[color:var(--bo-input-border)] px-3 py-2 text-sm bo-fg-secondary transition hover:bg-[color:var(--bo-accent-soft)]"
              >
                Reset
              </button>
            </div>
          </form>
          {error ? (
            <p className="mt-3 text-sm text-[color:var(--bo-error-fg)]">{error}</p>
          ) : null}
        </section>

        {loading ? (
          <LoadingState label="Loading registration analytics…" />
        ) : error ? (
          <ErrorState
            message={error}
            onRetry={() => void load(countryFilter, referenceDate)}
            showHomeLink={false}
          />
        ) : dashboard ? (
          <>
            <section className="grid gap-4 md:grid-cols-3">
              <article className="bo-stat-success">
                <p className="text-xs uppercase tracking-[0.12em] text-[color:var(--bo-success-fg)]">
                  Total registrations
                </p>
                <p className="mt-1 text-3xl font-extrabold text-[color:var(--bo-success)]">
                  {dashboard.totalRegistrations}
                </p>
              </article>

              <article className="bo-stat-accent">
                <p className="text-xs uppercase tracking-[0.12em] text-[color:var(--bo-accent-muted)]">
                  Email opt-in rate
                </p>
                <p className="mt-1 text-3xl font-extrabold text-[color:var(--bo-heading)]">
                  {dashboard.emailOptInRate}%
                </p>
                <p className="text-xs text-[color:var(--bo-accent-muted)]/80">
                  {dashboard.emailOptInCount} registrations opted in
                </p>
              </article>

              <article className="bo-stat-info">
                <p className="bo-info-label text-xs uppercase tracking-[0.12em]">Average age</p>
                <p className="mt-1 text-3xl font-extrabold text-[color:var(--bo-heading)]">
                  {dashboard.ageAverage}
                </p>
                <p className="text-xs text-[color:var(--bo-muted)]">
                  Min {dashboard.ageMinimum} / Max {dashboard.ageMaximum}
                </p>
              </article>
            </section>

            <section className="grid gap-4 lg:grid-cols-3">
              <DataList title="Registrations by country" rows={dashboard.registrationsByCountry} />
              <DataList title="Registrations by city" rows={dashboard.registrationsByCity} />
              <DataList
                title="Favorite Brasaland locations"
                rows={dashboard.favoriteLocationSelections}
              />
              <DataList
                title="Discovery channels"
                rows={dashboard.registrationsByDiscoveryChannel}
              />
              <DataList
                title="Dietary preference selections"
                rows={dashboard.dietaryPreferenceSelections}
              />
            </section>

            <section className="rounded-2xl border border-[color:var(--bo-card-border)] bg-[color:var(--bo-panel)] p-5">
              <h2 className="text-lg font-bold text-[color:var(--bo-accent-muted)]">
                City signup snapshot
              </h2>
              <p className="mt-1 text-sm bo-muted">
                How membership spreads across cities in the current country scope — how many cities
                show activity, typical volume, and the quietest vs busiest markets.
              </p>
              <div className="mt-4 grid gap-3 md:grid-cols-2">
                {dashboard.cityRegistrationSummary.map((item) => (
                  <div
                    key={item.label}
                    className="rounded-lg border border-[color:var(--bo-input-border)]/80 bg-[color:var(--bo-card)] p-3"
                  >
                    <p className="text-xs uppercase tracking-[0.12em] bo-muted">{item.label}</p>
                    <p className="mt-1 text-2xl font-semibold text-[color:var(--bo-heading)]">
                      {item.value}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          </>
        ) : (
          <p className="text-sm bo-muted">
            No registration data loaded. Submit a signup on the public site, then refresh.
          </p>
        )}
      </div>
    </main>
  );
}
