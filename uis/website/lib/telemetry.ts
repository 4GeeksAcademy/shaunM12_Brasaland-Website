"use client";

import { getCorrelatedRequestId } from "./request-id";

function getDirectBaseUrl(): string {
  const configured = process.env.NEXT_PUBLIC_TELEMETRY_API_BASE_URL?.trim();
  if (configured) {
    return configured.replace(/\/$/, "");
  }
  return "";
}

/** Same-origin `/api/telemetry/*` proxies to FastAPI `/telemetry/*`. */
export function resolveTelemetryEndpoint(): string {
  const configured = process.env.NEXT_PUBLIC_TELEMETRY_ENDPOINT?.trim();
  if (configured) {
    return configured;
  }
  const baseUrl = getDirectBaseUrl();
  if (baseUrl) {
    return `${baseUrl}/telemetry/events`;
  }
  return "/api/telemetry/events";
}

const TELEMETRY_BATCH_SIZE = 20;
const TELEMETRY_FLUSH_MS = 10_000;
const TELEMETRY_MAX_RETRIES = 3;
const SESSION_ID_KEY = "brasaland_website_telemetry_session_id";
const SESSION_STARTED_AT_KEY = "brasaland_website_telemetry_session_started_at";
const WEBSITE_SCHEMA_VERSION = 2;

type TelemetryProperties = Record<string, unknown>;

interface TelemetryEnvelope {
  eventId: string;
  timestamp: string;
  sessionId: string;
  userId: string;
  event_type: string;
  schemaVersion: number;
  requestId: string;
  service: "website";
  properties: TelemetryProperties;
}

interface TelemetryBatch {
  events: TelemetryEnvelope[];
}

let queue: TelemetryEnvelope[] = [];
let flushTimer: number | null = null;
let flushInFlight = false;
let listenersRegistered = false;

function uuid(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(16)}-${Math.random().toString(16).slice(2)}`;
}

function nowIso(): string {
  return new Date().toISOString();
}

export function currentPagePath(): string {
  if (typeof window === "undefined") {
    return "/";
  }
  return window.location.pathname;
}

export function getTelemetrySessionId(): string {
  return getOrCreateSessionId();
}

function getOrCreateSessionId(): string {
  if (typeof window === "undefined") {
    return `sess_${uuid()}`;
  }
  const existing = window.sessionStorage.getItem(SESSION_ID_KEY);
  if (existing) {
    return existing;
  }
  const created = `sess_${uuid()}`;
  window.sessionStorage.setItem(SESSION_ID_KEY, created);
  window.sessionStorage.setItem(SESSION_STARTED_AT_KEY, nowIso());
  return created;
}

function buildEvent(
  eventType: string,
  properties: TelemetryProperties,
): TelemetryEnvelope {
  return {
    eventId: uuid(),
    timestamp: nowIso(),
    sessionId: getOrCreateSessionId(),
    userId: "anonymous",
    event_type: eventType,
    schemaVersion: WEBSITE_SCHEMA_VERSION,
    requestId: getCorrelatedRequestId(),
    service: "website",
    properties,
  };
}

function scheduleFlush(): void {
  if (flushTimer !== null || typeof window === "undefined") {
    return;
  }
  flushTimer = window.setTimeout(() => {
    flushTimer = null;
    void flushQueue();
  }, TELEMETRY_FLUSH_MS);
}

function clearFlushTimer(): void {
  if (flushTimer !== null && typeof window !== "undefined") {
    window.clearTimeout(flushTimer);
    flushTimer = null;
  }
}

async function postBatch(batch: TelemetryEnvelope[]): Promise<void> {
  const response = await fetch(resolveTelemetryEndpoint(), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ events: batch } satisfies TelemetryBatch),
    keepalive: true,
    credentials: "include",
  });
  if (!response.ok) {
    throw new Error(`Telemetry POST failed (${response.status})`);
  }
}

async function flushQueue(): Promise<void> {
  if (flushInFlight || queue.length === 0) {
    return;
  }
  flushInFlight = true;
  clearFlushTimer();

  const batch = queue.slice(0, TELEMETRY_BATCH_SIZE);
  queue = queue.slice(batch.length);

  let sent = false;
  for (let attempt = 0; attempt < TELEMETRY_MAX_RETRIES; attempt += 1) {
    try {
      await postBatch(batch);
      sent = true;
      break;
    } catch {
      const waitMs = 500 * 2 ** attempt;
      await new Promise((resolve) => setTimeout(resolve, waitMs));
    }
  }

  if (!sent) {
    // Discard after retries per Milestone 6 frontend capture contract.
  }

  flushInFlight = false;
  if (queue.length > 0) {
    void flushQueue();
  }
}

function flushWithBeacon(): void {
  if (typeof navigator === "undefined" || queue.length === 0) {
    return;
  }
  const batch = queue.slice();
  queue = [];
  clearFlushTimer();

  const body = JSON.stringify({ events: batch } satisfies TelemetryBatch);
  const ok = navigator.sendBeacon(
    resolveTelemetryEndpoint(),
    new Blob([body], { type: "application/json" }),
  );
  if (!ok) {
    void postBatch(batch).catch(() => {});
  }
}

function ensureListeners(): void {
  if (listenersRegistered || typeof document === "undefined") {
    return;
  }
  listenersRegistered = true;
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") {
      flushWithBeacon();
    }
  });
  window.addEventListener("pagehide", flushWithBeacon);
}

export function track(eventType: string, properties: TelemetryProperties): void {
  if (typeof window === "undefined") {
    return;
  }
  ensureListeners();
  queue.push(buildEvent(eventType, properties));
  if (queue.length >= TELEMETRY_BATCH_SIZE) {
    void flushQueue();
    return;
  }
  scheduleFlush();
}
