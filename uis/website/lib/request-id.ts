function uuidV4Fallback(): string {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (char) => {
    const rand = Math.floor(Math.random() * 16);
    const value = char === "x" ? rand : (rand & 0x3) | 0x8;
    return value.toString(16);
  });
}

function uuid(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return uuidV4Fallback();
}

/** UUID v4 for client ids (secure-context safe fallback for dev over plain HTTP). */
export function clientUuid(): string {
  return uuid();
}

let activeCorrelatedRequestId: string | null = null;

/** Create a fresh request correlation id. */
export function nextRequestId(): string {
  return `req_${uuid()}`;
}

/** Begin a correlated client action shared by fetch + telemetry. */
export function beginCorrelatedRequest(): string {
  activeCorrelatedRequestId = nextRequestId();
  return activeCorrelatedRequestId;
}

/** Reuse the active correlated id when present; otherwise allocate a new one. */
export function getCorrelatedRequestId(): string {
  return activeCorrelatedRequestId ?? nextRequestId();
}

export function endCorrelatedRequest(): void {
  activeCorrelatedRequestId = null;
}

export async function withCorrelatedRequest<T>(fn: () => Promise<T>): Promise<T> {
  beginCorrelatedRequest();
  try {
    return await fn();
  } finally {
    endCorrelatedRequest();
  }
}
