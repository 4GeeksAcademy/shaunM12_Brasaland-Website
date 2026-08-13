"use client";

import Link from "next/link";
import { FormEvent, useEffect, useMemo, useState } from "react";

import {
  askKnowledgeQuestion,
  reindexKnowledge,
} from "@/lib/knowledge";
import {
  KNOWLEDGE_TOPICS,
  KnowledgeTopicId,
  looksLikeLiveOpsQuestion,
  pushRecentQuestion,
} from "@/lib/knowledge-ui";

const RECENT_STORAGE_KEY = "brasaland_knowledge_recent_questions";

function chipClass(active: boolean): string {
  return active
    ? "rounded-full border border-[color:var(--bo-accent)] bg-[color:var(--bo-tab-active-bg)] px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.08em] text-[color:var(--bo-heading)]"
    : "rounded-full border border-[color:var(--bo-tab-idle-border)] px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.08em] bo-muted hover:border-[color:var(--bo-accent-border)]";
}

export default function KnowledgePage(): React.JSX.Element {
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);
  const [askError, setAskError] = useState("");
  const [activeTopic, setActiveTopic] = useState<KnowledgeTopicId | "">("");
  const [recent, setRecent] = useState<string[]>([]);
  const [copyFeedback, setCopyFeedback] = useState("");

  const [reindexOpen, setReindexOpen] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const [reindexing, setReindexing] = useState(false);
  const [reindexMessage, setReindexMessage] = useState("");
  const [reindexError, setReindexError] = useState("");

  useEffect(() => {
    try {
      const raw = window.sessionStorage.getItem(RECENT_STORAGE_KEY);
      if (!raw) {
        return;
      }
      const parsed = JSON.parse(raw) as unknown;
      if (Array.isArray(parsed)) {
        setRecent(parsed.filter((item) => typeof item === "string").slice(0, 5));
      }
    } catch {
      // Ignore storage failures — recent asks are optional polish.
    }
  }, []);

  const showOpsHint = useMemo(
    () => looksLikeLiveOpsQuestion(question),
    [question],
  );

  const persistRecent = (next: string[]): void => {
    setRecent(next);
    try {
      window.sessionStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Optional.
    }
  };

  const handleAsk = async (event: FormEvent) => {
    event.preventDefault();
    const trimmed = question.trim();
    if (!trimmed) {
      setAskError("Enter a question before submitting.");
      setAnswer(null);
      return;
    }

    setAsking(true);
    setAskError("");
    setAnswer(null);
    setCopyFeedback("");
    try {
      const result = await askKnowledgeQuestion(trimmed);
      if (!result.answer?.trim()) {
        setAskError("The API returned an empty answer. Try again.");
        return;
      }
      setAnswer(result.answer);
      persistRecent(pushRecentQuestion(recent, trimmed));
    } catch (caught) {
      setAskError(caught instanceof Error ? caught.message : String(caught));
      setAnswer(null);
    } finally {
      setAsking(false);
    }
  };

  const applyTopic = (topicId: KnowledgeTopicId): void => {
    const topic = KNOWLEDGE_TOPICS.find((item) => item.id === topicId);
    if (!topic) {
      return;
    }
    setActiveTopic(topicId);
    setQuestion(topic.example);
    setAskError("");
    setCopyFeedback("");
  };

  const handleCopyAnswer = async (): Promise<void> => {
    if (!answer) {
      return;
    }
    try {
      await navigator.clipboard.writeText(answer);
      setCopyFeedback("Copied");
    } catch {
      setCopyFeedback("Copy failed");
    }
    window.setTimeout(() => setCopyFeedback(""), 2000);
  };

  const openReindex = () => {
    setConfirmText("");
    setReindexError("");
    setReindexMessage("");
    setReindexOpen(true);
  };

  const closeReindex = () => {
    if (reindexing) {
      return;
    }
    setReindexOpen(false);
    setConfirmText("");
  };

  const handleReindex = async () => {
    if (confirmText.trim() !== "REINDEX") {
      setReindexError("Type REINDEX to confirm.");
      return;
    }
    setReindexing(true);
    setReindexError("");
    setReindexMessage("");
    try {
      const result = await reindexKnowledge();
      setReindexMessage(
        `Index updated — ${result.chunks_indexed} chunks upserted from company manuals.`,
      );
      setReindexOpen(false);
      setConfirmText("");
    } catch (caught) {
      setReindexError(caught instanceof Error ? caught.message : String(caught));
    } finally {
      setReindexing(false);
    }
  };

  return (
    <main className="bo-page">
      <div className="mx-auto max-w-3xl space-y-6">
        <header className="bo-header">
          <p className="bo-eyebrow">Knowledge</p>
          <h1 className="mt-2 bo-title">Company Knowledge Base</h1>
          <p className="mt-2 max-w-2xl text-sm bo-muted">
            Ask about loyalty, allergens, waste protocol, and supplier procedures.
            Answers are drafted from official manuals in the vector store — not live
            inventory or incident tickets.
          </p>
          <p className="mt-3 text-sm text-[color:var(--bo-fg-secondary)]">
            For live ops questions (stock, incidents), use the{" "}
            <Link href="/support" className="underline underline-offset-2">
              Support
            </Link>
            .
          </p>
        </header>

        <section className="bo-section space-y-4 p-4 md:p-5">
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] bo-muted">
              Topics
            </p>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Knowledge topics">
              {KNOWLEDGE_TOPICS.map((topic) => (
                <button
                  key={topic.id}
                  type="button"
                  disabled={asking}
                  onClick={() => applyTopic(topic.id)}
                  className={chipClass(activeTopic === topic.id)}
                >
                  {topic.label}
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleAsk} className="space-y-4">
            <label className="block space-y-2">
              <span className="text-xs font-semibold uppercase tracking-[0.12em] bo-muted">
                Question
              </span>
              <textarea
                value={question}
                onChange={(event) => {
                  setQuestion(event.target.value);
                  setActiveTopic("");
                  setCopyFeedback("");
                }}
                rows={4}
                placeholder="e.g. How many points do I need for Gold tier?"
                className="bo-textarea"
                disabled={asking}
              />
            </label>

            {showOpsHint ? (
              <p
                className="rounded-xl border border-[color:var(--bo-accent-border)] bg-[color:var(--bo-accent-soft)] px-3 py-2 text-sm text-[color:var(--bo-heading)]"
                role="status"
              >
                This looks like a live ops question. For stock or incidents, try{" "}
                <Link href="/support" className="underline underline-offset-2">
                  Support
                </Link>
                . You can still ask here if it is really about policy manuals.
              </p>
            ) : null}

            <button type="submit" disabled={asking || !question.trim()} className="bo-btn-primary disabled:opacity-50">
              {asking ? "Retrieving manuals…" : "Ask manuals"}
            </button>
          </form>

          {asking ? (
            <div
              className="space-y-2 rounded-xl border border-[color:var(--bo-panel-border)] bg-[color:var(--bo-answer-bg)] px-4 py-3"
              role="status"
              aria-live="polite"
            >
              <p className="text-sm bo-muted">
                Retrieving from the knowledge base and drafting an answer…
              </p>
              <div className="h-3 w-3/4 animate-pulse rounded bg-[color:var(--bo-row-bg)]" />
              <div className="h-3 w-1/2 animate-pulse rounded bg-[color:var(--bo-row-bg)]" />
            </div>
          ) : null}

          {askError ? (
            <div className="bo-alert-error" role="alert">
              {askError}
            </div>
          ) : null}

          {!asking && !askError && answer ? (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-xs font-semibold uppercase tracking-[0.12em] bo-muted">
                  Answer from manuals
                </h2>
                <button
                  type="button"
                  onClick={() => void handleCopyAnswer()}
                  className="bo-btn-secondary px-3 py-1 text-xs normal-case tracking-normal"
                >
                  {copyFeedback || "Copy answer"}
                </button>
              </div>
              <div className="whitespace-pre-wrap rounded-xl border border-[color:var(--bo-panel-border)] bg-[color:var(--bo-answer-bg)] px-4 py-3 text-sm leading-relaxed text-[color:var(--bo-fg)]">
                {answer}
              </div>
            </div>
          ) : null}

          {recent.length > 0 ? (
            <div className="space-y-2 border-t border-[color:var(--bo-panel-border)] pt-4">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] bo-muted">
                Recent in this session
              </p>
              <div className="flex flex-wrap gap-2">
                {recent.map((item) => (
                  <button
                    key={item}
                    type="button"
                    disabled={asking}
                    onClick={() => {
                      setQuestion(item);
                      setActiveTopic("");
                      setAskError("");
                      setCopyFeedback("");
                    }}
                    className="max-w-full truncate rounded-full border border-[color:var(--bo-tab-idle-border)] px-3 py-1.5 text-left text-xs bo-muted transition hover:border-[color:var(--bo-accent-border)] disabled:opacity-50"
                    title={item}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </section>

        <section className="rounded-xl border border-[color:var(--bo-card-border)] bg-[color:var(--bo-card)] px-4 py-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.1em] bo-muted">
                Maintenance
              </p>
              <p className="mt-1 text-sm bo-muted">
                Reindex only when company manuals change. Day-to-day use is ask → answer.
              </p>
              {reindexMessage ? (
                <p className="mt-2 text-sm text-[color:var(--bo-success)]" role="status">
                  {reindexMessage}
                </p>
              ) : null}
            </div>
            <button
              type="button"
              onClick={openReindex}
              className="bo-btn-secondary shrink-0 px-3 py-1.5 text-xs normal-case tracking-normal"
            >
              Update index
            </button>
          </div>
        </section>
      </div>

      {reindexOpen ? (
        <div
          className="bo-overlay fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reindex-title"
        >
          <div className="bo-auth-card max-w-md space-y-0 p-6">
            <h2 id="reindex-title" className="bo-subtitle">
              Update knowledge index
            </h2>
            <p className="mt-2 text-sm bo-muted">
              Upserts vectors from{" "}
              <code className="text-[color:var(--bo-accent)]">
                docs/company-knowledge-base/
              </code>
              . Does not wipe the collection. Type{" "}
              <strong className="text-[color:var(--bo-heading)]">REINDEX</strong> to
              confirm.
            </p>
            <input
              value={confirmText}
              onChange={(event) => setConfirmText(event.target.value)}
              className="bo-input mt-4"
              placeholder="REINDEX"
              autoComplete="off"
              disabled={reindexing}
            />
            {reindexError ? (
              <p className="mt-2 text-sm text-[color:var(--bo-error-fg)]" role="alert">
                {reindexError}
              </p>
            ) : null}
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={closeReindex}
                disabled={reindexing}
                className="bo-btn-secondary normal-case tracking-normal"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleReindex()}
                disabled={reindexing || confirmText.trim() !== "REINDEX"}
                className="bo-btn-primary disabled:cursor-not-allowed disabled:opacity-50"
              >
                {reindexing ? "Updating…" : "Confirm"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </main>
  );
}
