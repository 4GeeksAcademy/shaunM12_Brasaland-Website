import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { describe, expect, it } from "vitest";

import { validateBrasaPointsRegistration } from "@/lib/brasa-points-form";
import type { BrasaPointsRegistration } from "@/lib/brasa-points-form";

interface ValidationFixtureCase {
  id: string;
  payload: Omit<BrasaPointsRegistration, "createdAt">;
  expectedValid: boolean;
  expectedErrors: Record<string, string>;
}

interface ValidationFixture {
  referenceDate: string;
  cases: ValidationFixtureCase[];
}

const fixturePath = resolve(
  dirname(fileURLToPath(import.meta.url)),
  "../../../data/eval/brasa-points-validation-cases.json",
);
const fixture = JSON.parse(readFileSync(fixturePath, "utf8")) as ValidationFixture;

describe("Brasa Points validation parity (context-31 D19)", () => {
  for (const testCase of fixture.cases) {
    it(`matches fixture case ${testCase.id}`, () => {
      const registration: BrasaPointsRegistration = {
        ...testCase.payload,
        createdAt: new Date().toISOString(),
      };

      const result = validateBrasaPointsRegistration(
        registration,
        new Date(fixture.referenceDate),
      );

      expect(result.valid).toBe(testCase.expectedValid);
      expect(result.errors).toEqual(testCase.expectedErrors);
    });
  }
});
