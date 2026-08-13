/** Human-readable labels for centralized incident manager codes. */

export const BRANCH_LABELS: Record<string, string> = {
  medellin_centro: "Brasaland Medellín Centro",
  medellin_laureles: "Brasaland Medellín Laureles",
  medellin_envigado: "Brasaland Medellín Envigado",
  bogota_chapinero: "Brasaland Bogotá Chapinero",
  bogota_usaquen: "Brasaland Bogotá Usaquén",
  cali_granada: "Brasaland Cali Granada",
  barranquilla_norte: "Brasaland Barranquilla Norte",
  miami_beach: "Brasaland Miami Beach",
  miami_brickell: "Brasaland Miami Brickell",
  fort_lauderdale: "Brasaland Fort Lauderdale",
  orlando_idrive: "Brasaland Orlando I-Drive",
  tampa_bay: "Brasaland Tampa Bay",
  west_palm_beach: "Brasaland West Palm Beach",
  jacksonville: "Brasaland Jacksonville",
};

export const CATEGORY_LABELS: Record<string, string> = {
  equipment_failure: "Equipment failure",
  supply_issue: "Supply issue",
  customer_complaint: "Customer complaint",
  staff_issue: "Staff issue",
  facility_issue: "Facility issue",
  pos_system: "POS system",
  delivery_issue: "Delivery issue",
  other: "Other",
};

export const ORIGIN_LABELS: Record<string, string> = {
  customer: "Customer",
  branch: "Branch",
  internal: "Internal",
};

export const STATUS_LABELS: Record<string, string> = {
  open: "Open",
  in_progress: "In progress",
  resolved: "Resolved",
  discarded: "Discarded",
};

export const STATUS_ORDER = [
  "open",
  "in_progress",
  "resolved",
  "discarded",
] as const;

/** Trailing demo/test token like `c18e390f71` from uuid.hex[:10]. */
const TRAILING_DEMO_ID = /\s+[a-f0-9]{8,}$/i;

function titleCaseWords(value: string): string {
  return value
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");
}

function humanizeKey(key: string, labels: Record<string, string>): string {
  if (labels[key]) {
    return labels[key];
  }
  return titleCaseWords(key.replaceAll("_", " "));
}

export function labelBranch(code: string): string {
  return humanizeKey(code, BRANCH_LABELS);
}

export function labelCategory(code: string): string {
  return humanizeKey(code, CATEGORY_LABELS);
}

export function labelOrigin(code: string): string {
  return humanizeKey(code, ORIGIN_LABELS);
}

export function labelStatus(code: string): string {
  return humanizeKey(code, STATUS_LABELS);
}

/**
 * Presentation title for list/detail. Strips demo hex suffixes and
 * prefers category labels over stub seed/test titles.
 */
export function formatIncidentDisplayTitle(
  title: string,
  category?: string,
): string {
  const trimmed = title.trim();
  if (!trimmed) {
    return category ? labelCategory(category) : "Untitled incident";
  }

  const historicalMatch = trimmed.match(
    /^Historical Incident\s*[-–—]\s*(.+)$/i,
  );
  if (historicalMatch) {
    const raw = historicalMatch[1].trim();
    if (CATEGORY_LABELS[raw]) {
      return CATEGORY_LABELS[raw];
    }
    if (category) {
      return labelCategory(category);
    }
    return titleCaseWords(raw.replaceAll("_", " "));
  }

  const withoutDemoId = trimmed.replace(TRAILING_DEMO_ID, "").trim();
  const hadDemoId = withoutDemoId !== trimmed;

  if (hadDemoId && category) {
    return labelCategory(category);
  }

  if (!withoutDemoId) {
    return category ? labelCategory(category) : "Untitled incident";
  }

  if (CATEGORY_LABELS[withoutDemoId]) {
    return CATEGORY_LABELS[withoutDemoId];
  }

  if (withoutDemoId.includes("_")) {
    return titleCaseWords(withoutDemoId.replaceAll("_", " "));
  }

  // Preserve intentional human-written titles as entered.
  return withoutDemoId;
}
