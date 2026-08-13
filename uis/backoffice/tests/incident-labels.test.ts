import { describe, expect, it } from "vitest";

import {
  formatIncidentDisplayTitle,
  labelBranch,
  labelCategory,
  labelStatus,
} from "@/lib/incident-labels";

describe("incident-labels", () => {
  it("maps known codes to human labels", () => {
    expect(labelCategory("customer_complaint")).toBe("Customer complaint");
    expect(labelBranch("medellin_centro")).toBe("Brasaland Medellín Centro");
    expect(labelStatus("in_progress")).toBe("In progress");
  });

  it("strips demo hex suffixes and prefers category labels", () => {
    expect(
      formatIncidentDisplayTitle("Complaint c18e390f71", "customer_complaint"),
    ).toBe("Customer complaint");
    expect(
      formatIncidentDisplayTitle("Equipment 1e39d278b2", "equipment_failure"),
    ).toBe("Equipment failure");
  });

  it("humanizes historical seed titles", () => {
    expect(
      formatIncidentDisplayTitle(
        "Historical Incident - customer_complaint",
        "customer_complaint",
      ),
    ).toBe("Customer complaint");
  });

  it("preserves ordinary human titles", () => {
    expect(formatIncidentDisplayTitle("Fryer outage at lunch")).toBe(
      "Fryer outage at lunch",
    );
  });
});
