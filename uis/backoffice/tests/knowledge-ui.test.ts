import { describe, expect, it } from "vitest";

import {
  looksLikeLiveOpsQuestion,
  pushRecentQuestion,
} from "@/lib/knowledge-ui";

describe("knowledge-ui", () => {
  it("flags live ops questions for Support Agent tip", () => {
    expect(looksLikeLiveOpsQuestion("Stock for beef at Chapinero")).toBe(true);
    expect(looksLikeLiveOpsQuestion("List open incidents at Miami Doral")).toBe(
      true,
    );
    expect(looksLikeLiveOpsQuestion("How many points for Gold tier?")).toBe(
      false,
    );
  });

  it("keeps recent questions newest-first without duplicates", () => {
    const first = pushRecentQuestion([], "Gold tier points?");
    const second = pushRecentQuestion(first, "Waste protocol?");
    const third = pushRecentQuestion(second, "gold tier points?");
    expect(third).toEqual(["gold tier points?", "Waste protocol?"]);
  });
});
