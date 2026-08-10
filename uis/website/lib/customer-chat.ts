import type { SupportedLanguage } from "@/lib/home-content";
import { clientUuid } from "@/lib/request-id";

export const CUSTOMER_CHAT_SESSION_KEY = "brasaland_customer_chat_session";

export interface CustomerChatQueryResponse {
  answer: string;
}

const UUID_V4_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function isUuidV4(value: string): boolean {
  return UUID_V4_PATTERN.test(value);
}

/** Same-origin proxy → FastAPI ``POST /customer/chat/query`` (context-29 D15). */
export function customerChatQueryUrl(): string {
  return "/api/customer/chat/query";
}

export function getOrCreateChatSessionId(): string {
  if (typeof window === "undefined") {
    return "";
  }

  const existing = window.localStorage.getItem(CUSTOMER_CHAT_SESSION_KEY);
  if (existing && isUuidV4(existing)) {
    return existing;
  }

  const created = clientUuid();
  window.localStorage.setItem(CUSTOMER_CHAT_SESSION_KEY, created);
  return created;
}

export async function postCustomerChatQuery(
  question: string,
  language: SupportedLanguage,
  options?: { signal?: AbortSignal },
): Promise<CustomerChatQueryResponse> {
  let response: Response;
  try {
    response = await fetch(customerChatQueryUrl(), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        question,
        language,
        session_id: getOrCreateChatSessionId(),
      }),
      signal: options?.signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      throw new Error("aborted");
    }
    throw new Error("network_error");
  }

  if (response.status === 429) {
    throw new Error("rate_limited");
  }

  if (!response.ok) {
    if (response.status >= 500) {
      throw new Error("service_unavailable");
    }
    throw new Error(`customer_chat_${response.status}`);
  }

  return (await response.json()) as CustomerChatQueryResponse;
}
