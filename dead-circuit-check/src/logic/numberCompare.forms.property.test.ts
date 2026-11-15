// Feature: dead-circuit-check, Property 24: Typed number forms compare equal
import { describe, it, expect } from "vitest";
import * as fc from "fast-check";
import { parseTypedNumber, sameNumber } from "./numberCompare";
import { arbNumberForm, arbDecimals } from "../../test/support/arbitraries.stage";

describe("Property 24: Typed number forms compare equal", () => {
  /** **Validates: Requirements 13.5, 13.6, 13.20** */
  it("parses every text form and compares equal to the original at any precision 0 to 6", () => {
    fc.assert(
      fc.property(arbNumberForm, arbDecimals, (form, decimals) => {
        const parsed = parseTypedNumber(form.text);
        expect(parsed.ok).toBe(true);
        if (parsed.ok) {
          expect(parsed.value).toBe(form.value);
          expect(sameNumber(parsed.value, form.value, decimals)).toBe(true);
        }
      }),
      { numRuns: 200 },
    );
  });

  /** **Validates: Requirements 13.5, 13.6, 13.20** */
  it("is not equal when the values differ after rounding", () => {
    fc.assert(
      fc.property(
        arbDecimals,
        fc.integer({ min: 0, max: 100000 }),
        fc.integer({ min: 1, max: 1000 }),
        fc.boolean(),
        (decimals, units, step, up) => {
          const scale = 10 ** decimals;
          const typed = units / scale;
          const expected = (up ? units + step : Math.max(0, units - step)) / scale;
          fc.pre(expected !== typed);
          expect(sameNumber(typed, expected, decimals)).toBe(false);
        },
      ),
      { numRuns: 200 },
    );
  });
});
