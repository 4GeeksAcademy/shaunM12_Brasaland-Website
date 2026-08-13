"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import ErrorState from "@/components/ui/ErrorState";
import LoadingState from "@/components/ui/LoadingState";
import {
  formatIncidentDisplayTitle,
  labelBranch,
  labelCategory,
  labelOrigin,
  labelStatus,
} from "@/lib/incident-labels";
import { getManagerIncidentById } from "@/lib/incidents-manager-api";
import { IncidentManagerRecord } from "@/types/incidents-manager";

function formatTimestamp(value: string): string {
  const parsed = Date.parse(value);
  if (Number.isNaN(parsed)) {
    return value;
  }
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(parsed));
}

export default function IncidentDetailPage(): React.JSX.Element {
  const params = useParams<{ id: string }>();
  const incidentId = Number(params.id);

  const [incident, setIncident] = useState<IncidentManagerRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadIncident = useCallback(async () => {
    if (!Number.isFinite(incidentId) || incidentId <= 0) {
      setError("Invalid incident id.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const detail = await getManagerIncidentById(incidentId);
      setIncident(detail);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Failed to load incident detail.");
      setIncident(null);
    } finally {
      setLoading(false);
    }
  }, [incidentId]);

  useEffect(() => {
    void loadIncident();
  }, [loadIncident]);

  return (
    <main className="bo-page">
      <div className="mx-auto max-w-4xl space-y-6">
        <header className="bo-header">
          <Link
            href="/incidents"
            className="text-sm font-semibold text-[color:var(--bo-accent)] transition hover:text-[color:var(--bo-accent-muted)]"
          >
            ← Back to incidents
          </Link>
          <p className="mt-4 bo-eyebrow">Incidents</p>
          <h1 className="mt-1 bo-title">
            {incident
              ? formatIncidentDisplayTitle(incident.title, incident.category)
              : "Incident detail"}
          </h1>
          {incident ? (
            <p className="mt-2 text-sm bo-muted">Ticket #{incident.id}</p>
          ) : null}
        </header>

        {loading ? <LoadingState label="Loading ticket…" /> : null}

        {error ? (
          <ErrorState
            message={error}
            onRetry={() => void loadIncident()}
            showHomeLink={false}
          />
        ) : null}

        {incident ? (
          <section className="bo-card-lg">
            <dl className="grid gap-4 text-sm md:grid-cols-2">
              <div className="md:col-span-2">
                <dt className="text-xs uppercase tracking-[0.12em] bo-muted">Description</dt>
                <dd className="mt-1 text-[color:var(--bo-fg)]">{incident.description}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-[0.12em] bo-muted">Category</dt>
                <dd className="mt-1 text-[color:var(--bo-fg)]">
                  {labelCategory(incident.category)}
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-[0.12em] bo-muted">Status</dt>
                <dd className="mt-1 text-[color:var(--bo-fg)]">{labelStatus(incident.status)}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-[0.12em] bo-muted">Origin</dt>
                <dd className="mt-1 text-[color:var(--bo-fg)]">{labelOrigin(incident.origin)}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-[0.12em] bo-muted">Branch</dt>
                <dd className="mt-1 text-[color:var(--bo-fg)]">{labelBranch(incident.branch)}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-[0.12em] bo-muted">Created</dt>
                <dd className="mt-1 text-[color:var(--bo-fg)]">
                  {formatTimestamp(incident.created_at)}
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-[0.12em] bo-muted">Updated</dt>
                <dd className="mt-1 text-[color:var(--bo-fg)]">
                  {formatTimestamp(incident.updated_at)}
                </dd>
              </div>
            </dl>
          </section>
        ) : null}
      </div>
    </main>
  );
}
