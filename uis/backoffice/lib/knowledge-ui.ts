/** Client helpers for the Knowledge RAG UI (no API changes). */

export type KnowledgeTopicId = "loyalty" | "allergens" | "waste" | "suppliers";

export interface KnowledgeTopic {
  id: KnowledgeTopicId;
  label: string;
  example: string;
}

export const KNOWLEDGE_TOPICS: KnowledgeTopic[] = [
  {
    id: "loyalty",
    label: "Loyalty",
    example: "How many points do I need for Gold tier?",
  },
  {
    id: "allergens",
    label: "Allergens",
    example: "Which allergens are in Tropical Salad?",
  },
  {
    id: "waste",
    label: "Waste",
    example: "What is the waste protocol for spoiled meat?",
  },
  {
    id: "suppliers",
    label: "Suppliers",
    example: "How do we place a supplier order for meat?",
  },
];

const OPS_HINT_PATTERNS: RegExp[] = [
  /\b(stock|inventory|sku|inbound|outbound)\b/i,
  /\b(incident|ticket|outage)\b/i,
  /\b(how much|how many)\b.+\b(beef|chicken|pork|shrimp|beer)\b/i,
  /\b(open|list|show)\b.+\b(incident|ticket)s?\b/i,
  /\bat\s+(chapinero|miami|brickell|medell[ií]n|bogot[aá])\b/i,
];

export function looksLikeLiveOpsQuestion(question: string): boolean {
  const trimmed = question.trim();
  if (!trimmed) {
    return false;
  }
  return OPS_HINT_PATTERNS.some((pattern) => pattern.test(trimmed));
}

export function pushRecentQuestion(
  recent: string[],
  question: string,
  limit = 5,
): string[] {
  const trimmed = question.trim();
  if (!trimmed) {
    return recent;
  }
  const withoutDupes = recent.filter(
    (item) => item.toLowerCase() !== trimmed.toLowerCase(),
  );
  return [trimmed, ...withoutDupes].slice(0, limit);
}
