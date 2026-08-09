import type { SupportedLanguage } from "@/lib/home-content";

export const CUSTOMER_CHAT_SESSION_KEY = "brasaland_customer_chat_session";

export interface CustomerChatQueryResponse {
  answer: string;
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
  if (existing) {
    return existing;
  }

  const created = crypto.randomUUID();
  window.localStorage.setItem(CUSTOMER_CHAT_SESSION_KEY, created);
  return created;
}

export async function postCustomerChatQuery(
  question: string,
  language: SupportedLanguage,
): Promise<CustomerChatQueryResponse> {
  const response = await fetch(customerChatQueryUrl(), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      question,
      language,
      session_id: getOrCreateChatSessionId(),
    }),
  });

  if (response.status === 429) {
    throw new Error("rate_limited");
  }

  if (!response.ok) {
    throw new Error(`customer_chat_${response.status}`);
  }

  return (await response.json()) as CustomerChatQueryResponse;
}
