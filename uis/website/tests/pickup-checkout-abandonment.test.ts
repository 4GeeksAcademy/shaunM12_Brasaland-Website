import { describe, expect, it } from "vitest";

import {
  resolvePickupCheckoutFieldsCompleted,
} from "@/hooks/usePickupCheckoutAbandonment";

describe("resolvePickupCheckoutFieldsCompleted", () => {
  it("returns allowlisted field names only when values are present", () => {
    expect(
      resolvePickupCheckoutFieldsCompleted({
        guestName: "Alex",
        email: "",
        phone: "555",
        locationId: "10",
        notes: "",
      }),
    ).toEqual(["guest_name", "phone", "location_id"]);
  });

  it("never includes guest values in the result", () => {
    const completed = resolvePickupCheckoutFieldsCompleted({
      guestName: "secret-name",
      email: "secret@example.com",
      phone: "",
      locationId: "",
      notes: "",
    });
    expect(completed).toEqual(["guest_name", "email"]);
    expect(completed.join(" ")).not.toContain("secret");
  });
});
