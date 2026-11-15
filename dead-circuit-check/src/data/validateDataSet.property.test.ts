// FICTIONAL FIXTURES: every value below comes from test fixtures, not from the NEC.
// Feature: dead-circuit-check, Property 16: Data validator reports every injected defect
import { describe, expect, it } from "vitest";
import * as fc from "fast-check";
import { validateDataSet } from "./validateDataSet";
import type { ConduitFillDataSet, MotorDataSet } from "./types";
import { fictionalBoxFill } from "../../test/fixtures/fictionalBoxFill";
import { fictionalConduit } from "../../test/fixtures/fictionalConduit";
import { fictionalMotor } from "../../test/fixtures/fictionalMotor";
import { brokenFixtures } from "../../test/fixtures/brokenData";

const RUNS = { numRuns: 100 };
const S = "FICTIONAL fixture table GEN-A";
const clean = [fictionalBoxFill, fictionalConduit, fictionalMotor] as const;

describe("Property 16: Data validator reports every injected defect", () => {
  /** **Validates: Requirements 4.7, 4.8, 4.9, 4.14, 4.15, 9.3, 12.4, 13.17** */
  it("reports no issue for each unmodified fixture", () => {
    fc.assert(
      fc.property(fc.constantFrom(...clean), (ds) => {
        expect(validateDataSet(ds, clean)).toEqual([]);
      }),
      RUNS,
    );
  });

  /** **Validates: Requirements 4.7, 4.8, 4.9, 4.14, 4.15, 9.3, 12.4, 13.17** */
  it("reports at least one issue naming the Data_Set and entry for each fixture defect", () => {
    fc.assert(
      fc.property(fc.constantFrom(...brokenFixtures), (b) => {
        const issues = validateDataSet(b.dataSet);
        expect(issues.length, b.label).toBeGreaterThan(0);
        const name = (b.dataSet as { calcId: string }).calcId;
        for (const i of issues) {
          expect(i.dataSet, b.label).toBe(name);
          expect(i.entry.length, b.label).toBeGreaterThan(0);
        }
      }),
      RUNS,
    );
  });

  /** **Validates: Requirements 4.7, 4.8, 4.9, 4.14, 4.15, 9.3, 12.4, 13.17** */
  it("reports generated round-up thresholds outside 0 up to below 1", () => {
    const bad = fc.oneof(
      fc.double({ min: 1, max: 1000, noNaN: true }),
      fc.double({ min: -1000, max: -1e-9, noNaN: true }),
    );
    fc.assert(
      fc.property(bad, (t) => {
        const ds: ConduitFillDataSet = {
          ...fictionalConduit,
          rules: {
            ...fictionalConduit.rules!,
            roundUp: {
              ...fictionalConduit.rules!.roundUp,
              threshold: { value: t, source: S, nfpa_checked: false },
            },
          },
        };
        const issues = validateDataSet(ds);
        expect(issues.some((i) => i.dataSet === ds.calcId && i.entry === "rules.roundUp.threshold")).toBe(true);
      }),
      RUNS,
    );
  });

  /** **Validates: Requirements 4.7, 4.8, 4.9, 4.14, 4.15, 9.3, 12.4, 13.17** */
  it("reports generated non-finite values and empty sources on a sourced value", () => {
    const defect = fc.oneof(
      fc.constantFrom(Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY).map((v) => ({ value: v, source: S, nfpa_checked: false })),
      fc.constantFrom("", " ", "   ").map((s) => ({ value: 15, source: s, nfpa_checked: false })),
      fc.double({ min: 0, max: 100, noNaN: true }).map((v) => ({ value: v, source: S })),
    );
    fc.assert(
      fc.property(defect, (ampacity) => {
        const ds = {
          ...fictionalMotor,
          conductors: {
            ...fictionalMotor.conductors,
            "fixture-cond-1": { ...fictionalMotor.conductors["fixture-cond-1"], ampacity },
          },
        } as unknown as MotorDataSet;
        const issues = validateDataSet(ds);
        expect(issues.some((i) => i.dataSet === ds.calcId && i.entry.startsWith("conductors.fixture-cond-1"))).toBe(true);
      }),
      RUNS,
    );
  });

  /** **Validates: Requirements 4.7, 4.8, 4.9, 4.14, 4.15, 9.3, 12.4, 13.17** */
  it("reports a generated dangling preset box key", () => {
    fc.assert(
      fc.property(fc.stringMatching(/^missing-[a-z0-9]{1,20}$/), (key) => {
        const ds = {
          ...fictionalBoxFill,
          presets: {
            "fixture-preset": { ...fictionalBoxFill.presets["fixture-preset"], box: key },
          },
        };
        const issues = validateDataSet(ds);
        expect(
          issues.some((i) => i.dataSet === ds.calcId && i.entry === "presets.fixture-preset.box"),
        ).toBe(true);
      }),
      RUNS,
    );
  });
});
