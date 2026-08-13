"use client";

import Link from "next/link";
import { FormEvent, useEffect, useMemo, useState } from "react";

import { resetSupportSessionId } from "@/lib/agent";
import { SUPPORT_SESSION_STORAGE_KEY } from "@/lib/agent-chat-session";
import {
  getSupportSessionId,
  isAssistantStreaming,
  type AgentChatConnectionState,
  type SupportChatMessage,
  supportTurnsFromMessages,
} from "@/lib/agent-chat-ws";
import {
  MEMORY_APPROVE_PHRASE,
  clearedMemoryMessage,
  getMemoryCoachingState,
  isBareAssent,
} from "@/lib/support-memory-coaching";
import { useSupportChatWs } from "@/lib/use-support-chat-ws";

function connectionStatusLabel(
  state: AgentChatConnectionState,
  sessionReady: boolean,
): string {
  if (!sessionReady) {
    return "Preparing session…";
  }
  switch (state) {
    case "live":
      return "Live";
    case "connecting":
      return "Connecting…";
    case "reconnecting":
      return "Reconnecting…";
    case "stopped":
      return "Disconnected";
    default:
      return "Connecting…";
  }
}

function connectionStatusClass(state: AgentChatConnectionState, sessionReady: boolean): string {
  const base =
    "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold";
  if (!sessionReady || state === "connecting" || state === "reconnecting") {
    return `${base} border-[color:var(--bo-panel-border)] bg-[color:var(--bo-row-bg)] bo-muted`;
  }
  if (state === "live") {
    return `${base} border-[color:var(--bo-accent)]/40 bg-[color:var(--bo-accent-soft)] text-[color:var(--bo-accent)]`;
  }
  return `${base} border-[color:var(--bo-panel-border)] bg-[color:var(--bo-row-bg)] bo-muted`;
}

/** Labeled showcase path — one question per agent capability. */
const DEMO_EXAMPLES: ReadonlyArray<{ capability: string; question: string }> = [
  {
    capability: "Live incidents",
    question: "List open incidents at Miami Doral",
  },
  {
    capability: "Inventory",
    question: "Stock for beef at Chapinero",
  },
  {
    capability: "Policy",
    question: "How many points for Gold tier?",
  },
  {
    capability: "Memory",
    question: "Please remember that my default branch is Miami Doral",
  },
];

const SUPPORT_TIPS = [
  "Ask one topic per message — live incidents, inventory stock, or policy manuals.",
  "Incidents: list or filter by branch/status, or create/update with branch + details.",
  "Inventory is read-only here — use a product name, SKU, or product ID. Restock in Inventory.",
  "Vague stock questions may get a clarifying reply; name the product and branch when you can.",
  "If live data is briefly unavailable, the agent falls back with guidance — retry or open Incidents / Inventory directly.",
  "Memory: send a correction first, then confirm in a separate message with an explicit phrase (bare \"yes\" will not save).",
];

const ADVANCED_TIPS = [
  "Two-tab sync: duplicate this tab (same Session id), wait for Live, ask in one tab — the other should mirror the answer.",
  "While an answer is streaming, submit again to interrupt and redirect the turn.",
];

function assistantBubbleClass(status: SupportChatMessage["status"]): string {
  const base =
    "whitespace-pre-wrap rounded-lg border px-3 py-2 text-sm leading-relaxed text-[color:var(--bo-fg)]";
  if (status === "interrupted") {
    return `${base} border-[color:var(--bo-accent)]/50 bg-[color:var(--bo-accent-soft)]/40`;
  }
  return `${base} border-[color:var(--bo-panel-border)] bg-[color:var(--bo-answer-bg)]`;
}

export default function SupportPage(): React.JSX.Element {
  // Storage is unavailable during SSR — hydrate the id after mount.
  const [sessionId, setSessionId] = useState("");
  useEffect(() => {
    setSessionId(getSupportSessionId());
  }, []);

  const {
    connectionState: wsConnectionState,
    canSend: chatCanSend,
    messages,
    streaming,
    pendingTurn,
    askError,
    setAskError,
    sendChatMessage,
    resetChatUi,
  } = useSupportChatWs(sessionId);

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== SUPPORT_SESSION_STORAGE_KEY || !event.newValue) {
        return;
      }
      setSessionId(event.newValue);
      resetChatUi();
      setQuestion("");
      setPhraseCopyFeedback("");
      setAnswerCopyFeedback("");
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [resetChatUi]);

  const [question, setQuestion] = useState("");
  const [tipsOpen, setTipsOpen] = useState(false);
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [phraseCopyFeedback, setPhraseCopyFeedback] = useState("");
  const [answerCopyFeedback, setAnswerCopyFeedback] = useState("");
  const [copiedMessageId, setCopiedMessageId] = useState<string | null>(null);

  const inConversation = messages.length > 0;
  const turns = useMemo(() => supportTurnsFromMessages(messages), [messages]);
  const memoryCoaching = useMemo(() => getMemoryCoachingState(turns), [turns]);
  const showBareAssentWarning =
    memoryCoaching?.kind === "awaiting_approval" && isBareAssent(question);
  const busy = streaming || pendingTurn;
  const submitEnabled = chatCanSend && (!busy || streaming);
  const sessionReady = Boolean(sessionId);
  const connectionLabel = connectionStatusLabel(wsConnectionState, sessionReady);

  const handleNewConversation = () => {
    const nextSessionId = resetSupportSessionId();
    setSessionId(nextSessionId);
    setQuestion("");
    resetChatUi();
    setPhraseCopyFeedback("");
    setAnswerCopyFeedback("");
    setCopiedMessageId(null);
  };

  const handleUseApprovePhrase = () => {
    setQuestion(MEMORY_APPROVE_PHRASE);
    setAskError("");
    setPhraseCopyFeedback("");
  };

  const handleCopyApprovePhrase = async () => {
    try {
      await navigator.clipboard.writeText(MEMORY_APPROVE_PHRASE);
      setPhraseCopyFeedback("Copied");
    } catch {
      handleUseApprovePhrase();
      setPhraseCopyFeedback("Inserted into reply");
    }
  };

  const handleCopyAnswer = async (messageId: string, content: string) => {
    const trimmed = content.trim();
    if (!trimmed) {
      return;
    }
    try {
      await navigator.clipboard.writeText(trimmed);
      setCopiedMessageId(messageId);
      setAnswerCopyFeedback("Copied");
    } catch {
      setCopiedMessageId(messageId);
      setAnswerCopyFeedback("Copy failed");
    }
  };

  const handleResendCorrection = () => {
    if (memoryCoaching?.kind !== "cleared" || !memoryCoaching.correctionToResend) {
      return;
    }
    setQuestion(memoryCoaching.correctionToResend);
    setAskError("");
    setPhraseCopyFeedback("");
  };

  const handleAsk = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = question.trim();
    if (!trimmed) {
      setAskError("Enter a question before submitting.");
      return;
    }

    const interrupt = isAssistantStreaming(messages);
    if (!sendChatMessage(trimmed, interrupt)) {
      return;
    }
    setQuestion("");
  };

  return (
    <main className="bo-page">
      <div className="bo-container-narrow space-y-6">
        <header className="bo-header">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="bo-eyebrow">Support</p>
              <h1 className="mt-2 bo-title">Operations Agent</h1>
              <p className="mt-2 max-w-2xl text-sm bo-muted">
                Ask about live incidents and inventory stock, or company policy.
                Answers stream over a live WebSocket session with server-side tracing.
              </p>
              <p className="mt-3 text-sm text-[color:var(--bo-fg-secondary)]">
                Related:{" "}
                <Link href="/knowledge" className="underline underline-offset-2">
                  Knowledge
                </Link>
                {" · "}
                <Link href="/incidents" className="underline underline-offset-2">
                  Incidents
                </Link>
                {" · "}
                <Link href="/inventory" className="underline underline-offset-2">
                  Inventory
                </Link>
              </p>
            </div>
            <div className="flex flex-col items-end gap-2">
              <span
                className={connectionStatusClass(wsConnectionState, sessionReady)}
                aria-live="polite"
              >
                {wsConnectionState === "live" ? (
                  <span
                    className="h-1.5 w-1.5 rounded-full bg-[color:var(--bo-accent)]"
                    aria-hidden
                  />
                ) : null}
                {connectionLabel}
              </span>
              {sessionReady ? (
                <p className="max-w-xs text-right font-mono text-[10px] leading-snug bo-muted">
                  Session{" "}
                  <span title={sessionId}>{sessionId.slice(0, 8)}…</span>
                  {" · "}
                  {messages.length} message{messages.length === 1 ? "" : "s"}
                  {chatCanSend ? " · ready" : " · not ready"}
                </p>
              ) : null}
            </div>
          </div>
        </header>

        <section className="bo-header space-y-4">
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] bo-muted">
              Try a showcase path
            </p>
            <div
              className="flex flex-wrap gap-2"
              role="group"
              aria-label="Showcase example questions"
            >
              {DEMO_EXAMPLES.map((example) => (
                <button
                  key={example.capability}
                  type="button"
                  disabled={busy}
                  className="rounded-full border border-[color:var(--bo-panel-border)] bg-[color:var(--bo-panel-bg)] px-3 py-1.5 text-left text-xs transition hover:border-[color:var(--bo-accent)] hover:text-[color:var(--bo-accent)] disabled:opacity-50"
                  onClick={() => {
                    setQuestion(example.question);
                    setAskError("");
                  }}
                >
                  <span className="font-semibold text-[color:var(--bo-accent)]">
                    {example.capability}
                  </span>
                  <span className="mt-0.5 block font-medium text-[color:var(--bo-fg)]">
                    {example.question}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <button
              type="button"
              className="text-sm font-medium text-[color:var(--bo-accent)] hover:underline"
              onClick={() => setTipsOpen((open) => !open)}
              aria-expanded={tipsOpen}
            >
              {tipsOpen ? "Hide tips" : "Show tips"}
            </button>
            {tipsOpen ? (
              <div className="mt-3 space-y-3 text-sm bo-muted">
                <ul className="list-disc space-y-2 pl-5">
                  {SUPPORT_TIPS.map((tip) => (
                    <li key={tip}>{tip}</li>
                  ))}
                </ul>
                <div>
                  <button
                    type="button"
                    className="text-sm font-medium text-[color:var(--bo-accent)] hover:underline"
                    onClick={() => setAdvancedOpen((open) => !open)}
                    aria-expanded={advancedOpen}
                  >
                    {advancedOpen ? "Hide advanced" : "Advanced"}
                  </button>
                  {advancedOpen ? (
                    <ul className="mt-2 list-disc space-y-2 pl-5">
                      {ADVANCED_TIPS.map((tip) => (
                        <li key={tip}>{tip}</li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              </div>
            ) : null}
          </div>

          {messages.length > 0 ? (
            <div className="space-y-3" aria-live="polite">
              {messages.map((message) => (
                <article
                  key={message.message_id}
                  className="rounded-xl border border-[color:var(--bo-panel-border)] bg-[color:var(--bo-panel-bg)] p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-xs font-semibold uppercase tracking-[0.12em] bo-muted">
                      {message.role === "user" ? "You" : "Agent"}
                      {message.status === "interrupted" ? " · interrupted" : null}
                      {message.status === "streaming" ? " · streaming…" : null}
                    </h2>
                    {message.role === "assistant" &&
                    message.status === "complete" &&
                    message.content.trim() ? (
                      <button
                        type="button"
                        className="bo-btn-secondary px-3 py-1 text-xs normal-case tracking-normal"
                        onClick={() => {
                          void handleCopyAnswer(message.message_id, message.content);
                        }}
                      >
                        {copiedMessageId === message.message_id && answerCopyFeedback
                          ? answerCopyFeedback
                          : "Copy answer"}
                      </button>
                    ) : null}
                  </div>
                  <div
                    className={
                      message.role === "user"
                        ? "mt-2 whitespace-pre-wrap text-sm leading-relaxed text-[color:var(--bo-fg)]"
                        : `mt-2 ${assistantBubbleClass(message.status)}`
                    }
                    aria-live={message.status === "streaming" ? "polite" : undefined}
                  >
                    {message.content || (message.status === "streaming" ? "…" : "")}
                  </div>
                </article>
              ))}
            </div>
          ) : null}

          {memoryCoaching?.kind === "awaiting_approval" ? (
            <div
              className="rounded-xl border border-[color:var(--bo-accent)] bg-[color:var(--bo-panel-bg)] p-4"
              role="status"
            >
              <p className="text-sm font-semibold text-[color:var(--bo-fg)]">
                Memory waiting for your confirmation
              </p>
              <p className="mt-2 text-sm leading-relaxed bo-muted">
                Reply in a separate message with explicit wording. Bare &quot;yes&quot; will not
                save it — use the suggested phrase below.
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={busy}
                  className="rounded-full border border-[color:var(--bo-accent)] bg-[color:var(--bo-panel-bg)] px-3 py-1.5 text-xs font-medium text-[color:var(--bo-accent)] transition hover:bg-[color:var(--bo-answer-bg)] disabled:opacity-50"
                  onClick={handleUseApprovePhrase}
                >
                  Use: {MEMORY_APPROVE_PHRASE}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  className="rounded-full border border-[color:var(--bo-panel-border)] bg-[color:var(--bo-panel-bg)] px-3 py-1.5 text-xs font-medium text-[color:var(--bo-fg)] transition hover:border-[color:var(--bo-accent)] hover:text-[color:var(--bo-accent)] disabled:opacity-50"
                  onClick={() => {
                    void handleCopyApprovePhrase();
                  }}
                >
                  Copy phrase
                </button>
                {phraseCopyFeedback ? (
                  <span className="text-xs bo-muted" aria-live="polite">
                    {phraseCopyFeedback}
                  </span>
                ) : null}
              </div>
            </div>
          ) : null}

          {memoryCoaching?.kind === "cleared" ? (
            <div className="bo-alert-error" role="status">
              <p className="font-semibold">Memory proposal cleared</p>
              <p className="mt-2 leading-relaxed">{clearedMemoryMessage(memoryCoaching.reason)}</p>
              {memoryCoaching.correctionToResend ? (
                <button
                  type="button"
                  disabled={busy}
                  className="bo-btn-secondary mt-3"
                  onClick={handleResendCorrection}
                >
                  Resend last correction
                </button>
              ) : null}
            </div>
          ) : null}

          <div className="sticky bottom-0 z-10 -mx-1 border-t border-[color:var(--bo-panel-border)] bg-[color:var(--bo-bg)] px-1 pb-1 pt-4">
            <p className="mb-3 text-sm text-[color:var(--bo-fg-secondary)]">
              Corrections need an explicit confirm — bare &quot;yes&quot; won&apos;t save memory.
              Use &quot;{MEMORY_APPROVE_PHRASE}&quot; when prompted.
            </p>

            <form onSubmit={handleAsk} className="space-y-4">
              <label className="block space-y-2">
                <span className="text-xs font-semibold uppercase tracking-[0.12em] bo-muted">
                  {inConversation ? "Reply" : "Question"}
                </span>
                <textarea
                  value={question}
                  onChange={(event) => {
                    setQuestion(event.target.value);
                    if (phraseCopyFeedback) {
                      setPhraseCopyFeedback("");
                    }
                  }}
                  rows={3}
                  placeholder={
                    memoryCoaching?.kind === "awaiting_approval"
                      ? `Reply with "${MEMORY_APPROVE_PHRASE}" or ask a follow-up after approving`
                      : streaming
                        ? "Type a redirect — this will interrupt the current answer"
                        : inConversation
                          ? `e.g. "${MEMORY_APPROVE_PHRASE}" or a follow-up question`
                          : 'e.g. "List open incidents at Miami Doral"'
                  }
                  className="bo-textarea"
                  disabled={busy && !streaming}
                />
              </label>

              {showBareAssentWarning ? (
                <p className="text-sm text-[color:var(--bo-error-fg)]" role="status">
                  Bare &quot;yes&quot; won&apos;t confirm memory. Use &quot;{MEMORY_APPROVE_PHRASE}
                  &quot; instead.
                </p>
              ) : null}

              <div className="flex flex-wrap gap-3">
                <button
                  type="submit"
                  disabled={!submitEnabled}
                  className="bo-btn-primary"
                >
                  {streaming
                    ? "Interrupt & send"
                    : pendingTurn
                      ? "Asking…"
                      : "Ask"}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  className="bo-btn-secondary"
                  onClick={handleNewConversation}
                >
                  New conversation
                </button>
              </div>
            </form>

            {pendingTurn && !streaming ? (
              <p className="mt-4 text-sm bo-muted" role="status">
                Working on your question…
              </p>
            ) : null}

            {askError ? (
              <div className="bo-alert-error mt-4" role="alert">
                {askError}
              </div>
            ) : null}
          </div>
        </section>
      </div>
    </main>
  );
}
