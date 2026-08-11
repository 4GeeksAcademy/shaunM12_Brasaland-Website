import { describe, expect, test } from "vitest";
import {
  getCitiesForCountry,
  getFavoriteLocationsByCountry,
  getFavoriteLocationsByCountryAndCity,
  resolveCityForFavoriteLocation,
  validateBrasaPointsRegistration,
} from "../src/utils/validations.js";
import { BrasaPointsRegistration } from "../src/types/models.js";

const validRegistration: BrasaPointsRegistration = {
  fullName: "Ana Diaz",
  email: "ana@example.com",
  phone: "+57 300 123 4567",
  country: "Colombia",
  city: "Medellín",
  favoriteBrasalandLocation: "Brasaland Medellín Centro",
  dietaryPreferences: ["No restrictions"],
  howDidYouFindUs: "Social media",
  dateOfBirth: "1995-05-10",
  acceptsProgramTerms: true,
  wantsEmailOffers: false,
  createdAt: "2026-04-10T12:00:00.000Z",
};

describe("validation utilities", () => {
  test("validates a correct Brasa Points registration", () => {
    const result = validateBrasaPointsRegistration(
      validRegistration,
      new Date("2026-04-23T00:00:00.000Z"),
    );

    expect(result).toEqual({ valid: true, errors: {} });
  });

  test("returns exact required messages for invalid required fields", () => {
    const invalidRegistration: BrasaPointsRegistration = {
      ...validRegistration,
      fullName: "Ana",
      email: "anaexample.com",
      phone: "3001234567",
      favoriteBrasalandLocation: "",
      howDidYouFindUs: "" as BrasaPointsRegistration["howDidYouFindUs"],
      dateOfBirth: "2010-01-01",
      acceptsProgramTerms: false,
    };

    const result = validateBrasaPointsRegistration(
      invalidRegistration,
      new Date("2026-04-23T00:00:00.000Z"),
    );

    expect(result.valid).toBe(false);
    expect(result.errors.fullName).toBe("Enter your full name (first and last name)");
    expect(result.errors.email).toBe("Enter a valid email (example: <name@email.com>)");
    expect(result.errors.phone).toBe("Enter a valid phone number for the selected country");
    expect(result.errors.favoriteBrasalandLocation).toBe(
      "Select your favorite Brasaland location",
    );
    expect(result.errors.howDidYouFindUs).toBeUndefined();
    expect(result.errors.dateOfBirth).toBe("You must be 18 or older to register for Brasa Points");
    expect(result.errors.acceptsProgramTerms).toBe(
      "You must accept the Brasa Points program terms to continue",
    );
  });

  test("allows optional discovery channel when omitted", () => {
    const registration: BrasaPointsRegistration = {
      ...validRegistration,
      howDidYouFindUs: "",
    };

    const result = validateBrasaPointsRegistration(
      registration,
      new Date("2026-04-23T00:00:00.000Z"),
    );

    expect(result.valid).toBe(true);
    expect(result.errors).toEqual({});
  });

  test("validates favorite location by country and derives city", () => {
    expect(getCitiesForCountry("Colombia")).toEqual([
      "Barranquilla",
      "Bogotá",
      "Cali",
      "Envigado",
      "Medellín",
    ]);
    expect(getCitiesForCountry("United States")).toEqual([
      "Fort Lauderdale",
      "Jacksonville",
      "Miami",
      "Miami Beach",
      "Orlando",
      "Tampa",
      "West Palm Beach",
    ]);

    expect(getFavoriteLocationsByCountryAndCity("Colombia", "Bogotá")).toEqual([
      "Brasaland Bogotá Chapinero",
      "Brasaland Bogotá Usaquén",
    ]);

    expect(getFavoriteLocationsByCountry("Colombia")).toEqual(
      expect.arrayContaining([
        { name: "Brasaland Medellín Centro", city: "Medellín" },
        { name: "Brasaland Bogotá Chapinero", city: "Bogotá" },
      ]),
    );

    expect(
      resolveCityForFavoriteLocation("Colombia", "Brasaland Medellín Centro"),
    ).toBe("Medellín");

    const invalidLocationRegistration: BrasaPointsRegistration = {
      ...validRegistration,
      city: "" as BrasaPointsRegistration["city"],
      favoriteBrasalandLocation: "Brasaland Miami Brickell",
    };

    const result = validateBrasaPointsRegistration(invalidLocationRegistration);
    expect(result.valid).toBe(false);
    expect(result.errors.favoriteBrasalandLocation).toBe(
      "Select a valid Brasaland location for your country",
    );
  });
});
