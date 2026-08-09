"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { postCustomerChatQuery } from "@/lib/customer-chat";
import { chatWidgetCopy } from "@/lib/chat-widget-content";
import type { SupportedLanguage } from "@/lib/home-content";

const LANGUAGE_STORAGE_KEY = "brasaland_lang";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
}

function readSiteLanguage(): SupportedLanguage {
  if (typeof window === "undefined") {
    return "en";
  }
  const saved = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
  return saved === "es" ? "es" : "en";
}

function ChatIcon(): React.JSX.Element {
  return (
    <svg className="customer-chat-fab-icon" viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M7 8.5h10M7 12h6.5M7 18.5 5 21V6.8A2.8 2.8 0 0 1 7.8 4h8.4A2.8 2.8 0 0 1 19 6.8v6.4A2.8 2.8 0 0 1 16.2 16H9l-2 2.5Z"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.75"
      />
    </svg>
  );
}

function SendIcon(): React.JSX.Element {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="customer-chat-send-icon">
      <path
        d="m5 12 14-7-4 7 4 7-14-7Z"
        fill="none"
        stroke="currentColor"
        strokeLinejoin="round"
        strokeWidth="1.75"
      />
    </svg>
  );
}

export function CustomerChatWidget(): React.JSX.Element {
  const [open, setOpen] = useState(false);
  const [language, setLanguage] = useState<SupportedLanguage>("en");
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const copy = useMemo(() => chatWidgetCopy[language], [language]);

  useEffect(() => {
    const syncLanguage = () => setLanguage(readSiteLanguage());

    syncLanguage();
    window.addEventListener("storage", syncLanguage);
    window.addEventListener("brasaland-lang-change", syncLanguage);
    return () => {
      window.removeEventListener("storage", syncLanguage);
      window.removeEventListener("brasaland-lang-change", syncLanguage);
    };
  }, []);

  useEffect(() => {
    if (!open) {
      return;
    }
    setLanguage(readSiteLanguage());
    inputRef.current?.focus();
  }, [open]);

  useEffect(() => {
    if (!open) {
      return;
    }
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, pending, open, error]);

  useEffect(() => {
    if (!open) {
      return;
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  const sendMessage = useCallback(async () => {
    const question = input.trim();
    if (!question || pending) {
      return;
    }

    setError(null);
    setPending(true);
    setInput("");

    const userMessage: ChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      text: question,
    };
    setMessages((current) => [...current, userMessage]);

    try {
      const { answer } = await postCustomerChatQuery(question, language);
      setMessages((current) => [
        ...current,
        { id: crypto.randomUUID(), role: "assistant", text: answer },
      ]);
    } catch (err) {
      const message =
        err instanceof Error && err.message === "rate_limited"
          ? copy.rateLimitMessage
          : copy.errorMessage;
      setError(message);
    } finally {
      setPending(false);
    }
  }, [copy.errorMessage, copy.rateLimitMessage, input, language, pending]);

  const onSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    void sendMessage();
  };

  const onInputKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void sendMessage();
    }
  };

  return (
    <div className={`customer-chat-root${open ? " customer-chat-root-open" : ""}`}>
      {open ? (
        <div
          className="customer-chat-panel"
          role="dialog"
          aria-modal="true"
          aria-labelledby="customer-chat-title"
        >
          <header className="customer-chat-header">
            <div className="customer-chat-header-copy">
              <p className="customer-chat-eyebrow">{copy.eyebrow}</p>
              <h2 id="customer-chat-title" className="customer-chat-title brand-display">
                {copy.title}
              </h2>
              <p className="customer-chat-subtitle">{copy.subtitle}</p>
            </div>
            <button
              type="button"
              className="customer-chat-close"
              onClick={() => setOpen(false)}
              aria-label={copy.closeLabel}
            >
              <span aria-hidden="true">×</span>
            </button>
          </header>

          <div className="customer-chat-messages" aria-live="polite">
            {messages.length === 0 ? (
              <div className="customer-chat-welcome">
                <p className="customer-chat-empty">{copy.emptyHint}</p>
                <ul className="customer-chat-prompts">
                  {copy.starterPrompts.map((prompt) => (
                    <li key={prompt}>
                      <button
                        type="button"
                        className="customer-chat-prompt"
                        disabled={pending}
                        onClick={() => setInput(prompt)}
                      >
                        {prompt}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              messages.map((message) => (
                <article
                  key={message.id}
                  className={`customer-chat-bubble customer-chat-bubble-${message.role}`}
                >
                  <p className="customer-chat-bubble-text">{message.text}</p>
                </article>
              ))
            )}
            {pending ? (
              <div className="customer-chat-typing" aria-label={copy.thinkingLabel}>
                <span />
                <span />
                <span />
              </div>
            ) : null}
            {error ? <p className="customer-chat-error">{error}</p> : null}
            <div ref={messagesEndRef} />
          </div>

          <form className="customer-chat-form" onSubmit={onSubmit}>
            <label className="sr-only" htmlFor="customer-chat-input">
              {copy.placeholder}
            </label>
            <div className="customer-chat-input-row">
              <textarea
                id="customer-chat-input"
                ref={inputRef}
                className="customer-chat-input"
                rows={1}
                maxLength={2000}
                placeholder={copy.placeholder}
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={onInputKeyDown}
                disabled={pending}
              />
              <button
                type="submit"
                className="customer-chat-send"
                disabled={pending || !input.trim()}
                aria-label={copy.sendLabel}
              >
                <SendIcon />
              </button>
            </div>
            <p className="customer-chat-hint">{copy.inputHint}</p>
          </form>
        </div>
      ) : null}

      <button
        type="button"
        className="customer-chat-fab"
        aria-expanded={open}
        aria-controls={open ? "customer-chat-title" : undefined}
        aria-label={open ? copy.closeLabel : copy.openLabel}
        hidden={open}
        onClick={() => setOpen(true)}
      >
        <ChatIcon />
        <span className="customer-chat-fab-label">{copy.fabLabel}</span>
      </button>
    </div>
  );
}
