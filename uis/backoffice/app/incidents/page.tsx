"use client";

import { useCallback, useEffect, useState } from "react";
import IncidentManagerForm from "@/components/incidents/IncidentManagerForm";
import IncidentManagerList from "@/components/incidents/IncidentManagerList";
import IncidentManagerSummaryPanel from "@/components/incidents/IncidentManagerSummaryPanel";
import IncidentSummary from "@/components/incidents/IncidentSummary";
import IncidentUpload from "@/components/incidents/IncidentUpload";
import ErrorState from "@/components/ui/ErrorState";
import LoadingState from "@/components/ui/LoadingState";
import { useApiState } from "@/hooks/useApiState";
import {
  analyzeIncidentFile,
  downloadIncidentResults,
  fetchIncidentManagerSummary,
  importAnalyzedIncidents,
  listManagedIncidents,
} from "@/lib/incidents-api";
import {
  IncidentAnalysisResult,
  IncidentImportResult,
  IncidentManagerSummary,
  ManagedIncident,
} from "@/types/incidents";

type Section = "manager" | "analyzer";

export default function IncidentsPage(): React.JSX.Element {
  const [section, setSection] = useState<Section>("manager");

  const {
    data: analyzerResult,
    state: analyzerState,
    error: analyzerError,
    execute: executeAnalyze,
  } = useApiState<IncidentAnalysisResult>(null);
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [importResult, setImportResult] = useState<IncidentImportResult | null>(
    null,
  );

  const [incidents, setIncidents] = useState<ManagedIncident[] | null>(null);
  const [listLoading, setListLoading] = useState(true);
  const [listError, setListError] = useState<string | null>(null);

  const [summary, setSummary] = useState<IncidentManagerSummary | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [summaryError, setSummaryError] = useState<string | null>(null);

  const refreshList = useCallback(async (): Promise<void> => {
    setListLoading(true);
    setListError(null);
    try {
      const rows = await listManagedIncidents();
      setIncidents(rows);
    } catch (caught) {
      setListError(
        caught instanceof Error ? caught.message : "Could not load incidents.",
      );
    } finally {
      setListLoading(false);
    }
  }, []);

  const refreshSummary = useCallback(async (): Promise<void> => {
    setSummaryLoading(true);
    setSummaryError(null);
    try {
      const payload = await fetchIncidentManagerSummary();
      setSummary(payload);
    } catch (caught) {
      // Soft-fail: keep the page usable when summary is down.
      setSummary(null);
      setSummaryError(
        caught instanceof Error ? caught.message : "Summary request failed.",
      );
    } finally {
      setSummaryLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshList();
    void refreshSummary();
  }, [refreshList, refreshSummary]);

  const analyzerLoading = analyzerState === "loading";

  const handleAnalyze = async (file: File): Promise<void> => {
    setDownloadError(null);
    setImportError(null);
    setImportResult(null);
    try {
      await executeAnalyze(() => analyzeIncidentFile(file));
    } catch {
      // Error state is captured by useApiState.
    }
  };

  const handleDownload = async (): Promise<void> => {
    setDownloading(true);
    setDownloadError(null);
    try {
      const blob = await downloadIncidentResults();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "results.csv";
      anchor.click();
      URL.revokeObjectURL(url);
    } catch (caught) {
      setDownloadError(
        caught instanceof Error ? caught.message : "Download failed. Please try again.",
      );
    } finally {
      setDownloading(false);
    }
  };

  const handleImport = async (): Promise<void> => {
    setImporting(true);
    setImportError(null);
    try {
      const result = await importAnalyzedIncidents();
      setImportResult(result);
      await Promise.all([refreshList(), refreshSummary()]);
    } catch (caught) {
      setImportResult(null);
      setImportError(
        caught instanceof Error
          ? caught.message
          : "Import failed. Please try again.",
      );
    } finally {
      setImporting(false);
    }
  };

  const canImport =
    Boolean(analyzerResult) &&
    !analyzerResult?.schemaError &&
    (analyzerResult?.validCount ?? 0) > 0;

  return (
    <main className="bo-page">
      <div className="mx-auto max-w-6xl space-y-6">
        <header className="bo-header">
          <p className="bo-eyebrow">Incidents</p>
          <h1 className="mt-2 bo-title">Incident Command</h1>
          <p className="mt-2 max-w-3xl text-sm bo-muted">
            Manage live tickets by branch and status. Use CSV quality check to
            validate historical exports, then optionally import valid rows into
            the list (duplicates are skipped).
          </p>

          <div className="mt-5 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSection("manager")}
              className={`rounded-full border px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] ${
                section === "manager"
                  ? "border-[color:var(--bo-accent)] bg-[color:var(--bo-tab-active-bg)] text-[color:var(--bo-heading)]"
                  : "border-[color:var(--bo-tab-idle-border)] bo-muted hover:border-[color:var(--bo-accent-border)]"
              }`}
            >
              Live tickets
            </button>
            <button
              type="button"
              onClick={() => setSection("analyzer")}
              className={`rounded-full border px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] ${
                section === "analyzer"
                  ? "border-[color:var(--bo-accent)] bg-[color:var(--bo-tab-active-bg)] text-[color:var(--bo-heading)]"
                  : "border-[color:var(--bo-tab-idle-border)] bo-muted hover:border-[color:var(--bo-accent-border)]"
              }`}
            >
              CSV quality check
            </button>
          </div>
        </header>

        {section === "manager" ? (
          <div className="space-y-6">
            <IncidentManagerForm
              onCreated={(created) => {
                setIncidents((current) => [created, ...(current ?? [])]);
                void refreshSummary();
              }}
            />
            <IncidentManagerList
              incidents={incidents}
              loading={listLoading}
              error={listError}
              onUpdated={(updated) => {
                setIncidents((current) =>
                  (current ?? []).map((row) =>
                    row.id === updated.id ? updated : row,
                  ),
                );
                void refreshSummary();
              }}
            />
            <IncidentManagerSummaryPanel
              summary={summary}
              loading={summaryLoading}
              error={summaryError}
            />
          </div>
        ) : (
          <div className="space-y-6">
            <IncidentUpload onFileSelected={handleAnalyze} disabled={analyzerLoading} />

            {analyzerLoading ? <LoadingState label="Analyzing file..." /> : null}

            {analyzerError ? (
              <ErrorState message={analyzerError} showHomeLink={false} />
            ) : null}

            {analyzerResult ? (
              <>
                <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
                  <p className="text-sm bo-muted">
                    Last analyzed file:{" "}
                    <span className="font-semibold text-[color:var(--bo-heading)]">
                      {analyzerResult.sourcePath ?? "Unknown file"}
                    </span>
                    {" · "}
                    {analyzerResult.validCount} valid / {analyzerResult.invalidCount}{" "}
                    invalid
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        void handleImport();
                      }}
                      disabled={importing || !canImport}
                      className="bo-btn-primary rounded-xl px-4 py-2 text-sm normal-case tracking-normal disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {importing
                        ? "Importing…"
                        : "Import valid rows into list"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        void handleDownload();
                      }}
                      disabled={downloading}
                      className="rounded-xl border border-[color:var(--bo-card-border)] bg-[color:var(--bo-card)] px-4 py-2 text-sm font-semibold text-[color:var(--bo-heading)] transition hover:border-[color:var(--bo-accent-border)] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {downloading ? "Preparing download..." : "Download results CSV"}
                    </button>
                  </div>
                </div>
                <p className="text-xs bo-muted">
                  Import adds only valid rows to Live tickets. Rows already imported
                  (same incident id) are skipped — no duplicates.
                </p>
                {importResult ? (
                  <p className="text-sm text-[color:var(--bo-heading)]">
                    Import finished: {importResult.inserted} inserted,{" "}
                    {importResult.skipped_duplicates} skipped (already present),{" "}
                    {importResult.failed} failed.
                  </p>
                ) : null}
                {importError ? (
                  <ErrorState
                    message={importError}
                    onRetry={() => void handleImport()}
                    showHomeLink={false}
                  />
                ) : null}
                {downloadError ? (
                  <ErrorState
                    message={downloadError}
                    onRetry={() => void handleDownload()}
                    showHomeLink={false}
                  />
                ) : null}
                <IncidentSummary result={analyzerResult} />
              </>
            ) : null}
          </div>
        )}
      </div>
    </main>
  );
}
