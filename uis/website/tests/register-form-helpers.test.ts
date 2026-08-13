import { describe, expect, it } from "vitest";

import { composeBirthDate, buildMonthOptions, parseBirthDate } from "@/lib/birth-date-picker";
import { formatPhoneWithCountryCode } from "@/lib/brasa-points-phone";

describe("registration form helpers", () => {
  it("composes a valid ISO birth date from month, day, and year", () => {
    expect(
      composeBirthDate({
        month: "05",
        day: "10",
        year: "1995",
      }),
    ).toBe("1995-05-10");
  });

  it("parses an ISO birth date back into parts", () => {
    expect(parseBirthDate("1995-05-10")).toEqual({
      month: "05",
      day: "10",
      year: "1995",
    });
  });

  it("formats a local phone number with the selected country dial code", () => {
    expect(formatPhoneWithCountryCode("Colombia", "300 123 4567")).toBe("+57 3001234567");
    expect(formatPhoneWithCountryCode("United States", "305 123 4567")).toBe("+1 3051234567");
  });

  it("builds stable month labels for SSR and client parity", () => {
    expect(buildMonthOptions("en")[0]).toEqual({ value: "01", label: "January" });
    expect(buildMonthOptions("en")[11]).toEqual({ value: "12", label: "December" });
    expect(buildMonthOptions("es")[0]).toEqual({ value: "01", label: "enero" });
  });
});
