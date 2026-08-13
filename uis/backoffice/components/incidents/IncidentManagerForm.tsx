"use client";

import { FormEvent, useState } from "react";
import {
  labelBranch,
  labelCategory,
  labelOrigin,
} from "@/lib/incident-labels";
import { createManagedIncident } from "@/lib/incidents-api";
import {
  MANAGED_BRANCHES,
  MANAGED_CATEGORIES,
  MANAGED_ORIGINS,
  ManagedIncident,
  ManagedIncidentBranch,
  ManagedIncidentCategory,
  ManagedIncidentCreate,
  ManagedIncidentOrigin,
} from "@/types/incidents";

const EMPTY: ManagedIncidentCreate = {
  title: "",
  description: "",
  category: "equipment_failure",
  origin: "branch",
  branch: "medellin_centro",
};

export default function IncidentManagerForm({
  onCreated,
}: {
  onCreated: (incident: ManagedIncident) => void;
}): React.JSX.Element {
  const [form, setForm] = useState<ManagedIncidentCreate>(EMPTY);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const validateClient = (): boolean => {
    const next: Record<string, string> = {};
    if (!form.title.trim()) {
      next.title = "Title is required.";
    }
    if (!form.description.trim()) {
      next.description = "Description is required.";
    }
    if (!form.category) {
      next.category = "Category is required.";
    }
    if (!form.origin) {
      next.origin = "Origin is required.";
    }
    if (!form.branch) {
      next.branch = "Branch is required.";
    }
    setFieldErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    setFormError(null);
    if (!validateClient()) {
      return;
    }

    setSubmitting(true);
    try {
      const created = await createManagedIncident({
        title: form.title.trim(),
        description: form.description.trim(),
        category: form.category,
        origin: form.origin,
        branch: form.branch,
        status: "open",
      });
      onCreated(created);
      setForm(EMPTY);
      setFieldErrors({});
    } catch (caught) {
      setFormError(
        caught instanceof Error
          ? caught.message
          : "Could not create the incident. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={(event) => {
        void handleSubmit(event);
      }}
      className="space-y-4 rounded-2xl border border-[color:var(--bo-panel-border)] bg-[color:var(--bo-panel)] p-5"
    >
      <h2 className="text-lg font-semibold text-[color:var(--bo-heading)]">Report an incident</h2>
      <p className="text-sm bo-muted">
        Capture what happened, where, and how it was reported. Status starts as Open.
      </p>

      <label className="block text-sm">
        <span className="text-[color:var(--bo-accent-muted)]/80">Title</span>
        <input
          className="mt-1 w-full rounded-lg border border-[color:var(--bo-card-border)] bg-[color:var(--bo-card)] px-3 py-2"
          value={form.title}
          disabled={submitting}
          placeholder="Short summary for the ticket"
          onChange={(event) =>
            setForm((current) => ({ ...current, title: event.target.value }))
          }
        />
        {fieldErrors.title ? (
          <span className="mt-1 block text-xs text-[color:var(--bo-error-fg)]">{fieldErrors.title}</span>
        ) : null}
      </label>

      <label className="block text-sm">
        <span className="text-[color:var(--bo-accent-muted)]/80">Description</span>
        <textarea
          className="mt-1 w-full rounded-lg border border-[color:var(--bo-card-border)] bg-[color:var(--bo-card)] px-3 py-2"
          rows={3}
          value={form.description}
          disabled={submitting}
          placeholder="What happened, impact, and any notes for the team"
          onChange={(event) =>
            setForm((current) => ({ ...current, description: event.target.value }))
          }
        />
        {fieldErrors.description ? (
          <span className="mt-1 block text-xs text-[color:var(--bo-error-fg)]">
            {fieldErrors.description}
          </span>
        ) : null}
      </label>

      <div className="grid gap-3 md:grid-cols-3">
        <label className="block text-sm">
          <span className="text-[color:var(--bo-accent-muted)]/80">Category</span>
          <select
            className="mt-1 w-full rounded-lg border border-[color:var(--bo-card-border)] bg-[color:var(--bo-card)] px-3 py-2"
            value={form.category}
            disabled={submitting}
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                category: event.target.value as ManagedIncidentCategory,
              }))
            }
          >
            {MANAGED_CATEGORIES.map((value) => (
              <option key={value} value={value}>
                {labelCategory(value)}
              </option>
            ))}
          </select>
        </label>

        <label className="block text-sm">
          <span className="text-[color:var(--bo-accent-muted)]/80">Origin</span>
          <select
            className="mt-1 w-full rounded-lg border border-[color:var(--bo-card-border)] bg-[color:var(--bo-card)] px-3 py-2"
            value={form.origin}
            disabled={submitting}
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                origin: event.target.value as ManagedIncidentOrigin,
              }))
            }
          >
            {MANAGED_ORIGINS.map((value) => (
              <option key={value} value={value}>
                {labelOrigin(value)}
              </option>
            ))}
          </select>
        </label>

        <label className="block text-sm">
          <span className="text-[color:var(--bo-accent-muted)]/80">Branch</span>
          <select
            className="mt-1 w-full rounded-lg border border-[color:var(--bo-card-border)] bg-[color:var(--bo-card)] px-3 py-2"
            value={form.branch}
            disabled={submitting}
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                branch: event.target.value as ManagedIncidentBranch,
              }))
            }
          >
            {MANAGED_BRANCHES.map((value) => (
              <option key={value} value={value}>
                {labelBranch(value)}
              </option>
            ))}
          </select>
        </label>
      </div>

      {formError ? <p className="text-sm text-[color:var(--bo-error-fg)]">{formError}</p> : null}

      <button
        type="submit"
        disabled={submitting}
        className="bo-btn-primary px-5 py-2 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {submitting ? "Saving…" : "Create incident"}
      </button>
    </form>
  );
}
