import { describe, expect, it } from "vitest";

import { countNonEmptyRegistrationFields } from "@/lib/register-telemetry";

describe("register telemetry helpers", () => {
  it("counts non-empty registration fields without exposing field names", () => {
    expect(
      countNonEmptyRegistrationFields({
        fullName: "Ana Diaz",
        email: "ana@example.com",
        phone: "+57 300 123 4567",
        country: "Colombia",
        favoriteLocation: "Brasaland Medellín Centro",
        dietaryPreferences: ["No restrictions"],
        howDidYouFindUs: "Social media",
        dateOfBirth: "1995-05-10",
        acceptsProgramTerms: true,
        wantsEmailOffers: false,
      }),
    ).toBe(9);
  });

  it("returns zero for an empty form snapshot", () => {
    expect(
      countNonEmptyRegistrationFields({
        fullName: "",
        email: "",
        phone: "",
        country: "",
        favoriteLocation: "",
        dietaryPreferences: [],
        howDidYouFindUs: "",
        dateOfBirth: "",
        acceptsProgramTerms: false,
        wantsEmailOffers: false,
      }),
    ).toBe(0);
  });
});
