// Property test for the same-size round-up, using the fictional fixtures only.
// Feature: dead-circuit-check, Property 6: Same-size round-up applies only to a single size
// **Validates: Requirements 7.5, 7.9**

import * as fc from "fast-check";
import { describe, it, expect } from "vitest";
import { conduitArbitraries, conduitRoundUpCases, fixtures } from "../../../test/support/arbitraries";
import { buildConduitFill, parseFields } from "./conduitFill";

const ds = fixtures.conduit;
const arbs = conduitArbitraries();
const sizes = Object.keys(ds.conductors);

describe("Property 6: Same-size round-up applies only to a single size", () => {
  it("single size: holdCount is whole part plus one at or above the threshold; overall is over iff count > holdCount", () => {
    const plugin = buildConduitFill(ds);
    const threshold = ds.rules!.roundUp.threshold.value;
    fc.assert(
      fc.property(fc.oneof(arbs.valid, arbs.boundary), (fields) => {
        const parsed = parseFields(ds, fields);
        expect(parsed.ok).toBe(true);
        if (!parsed.ok) return;
        const used = sizes.filter((k) => (parsed.value.counts[k] ?? 0) > 0);
        fc.pre(used.length === 1);
        const out = plugin.calculate(fields);
        expect(out.kind).toBe("ok");
        if (out.kind !== "ok") return;

        const count = parsed.value.counts[used[0]];
        const q = out.numbers.allowedArea / ds.conductors[used[0]].area.value;
        const whole = Math.floor(q);
        const expected = q - whole >= threshold ? whole + 1 : whole;
        expect(out.numbers.holdCount).toBe(expected);
        expect(out.overall === "over").toBe(count > expected);
      }),
      { numRuns: 100 },
    );
  });

  it("round-up cases: fraction at the threshold rounds up, below it does not", () => {
    fc.assert(
      fc.property(conduitRoundUpCases(ds), ({ ds: patched, fields, expectRoundUp }) => {
        const plugin = buildConduitFill(patched);
        const parsed = parseFields(patched, fields);
        expect(parsed.ok).toBe(true);
        if (!parsed.ok) return;
        const used = sizes.filter((k) => (parsed.value.counts[k] ?? 0) > 0);
        expect(used.length).toBe(1);
        const out = plugin.calculate(fields);
        expect(out.kind).toBe("ok");
        if (out.kind !== "ok") return;

        const q = out.numbers.allowedArea / patched.conductors[used[0]].area.value;
        const whole = Math.floor(q);
        expect(out.numbers.holdCount).toBe(expectRoundUp ? whole + 1 : whole);
        // The generated count equals the held count, so it is never over.
        expect(out.overall).not.toBe("over");
      }),
      { numRuns: 100 },
    );
  });

  it("two or more sizes counted: numbers has no holdCount", () => {
    const plugin = buildConduitFill(ds);
    fc.assert(
      fc.property(fc.oneof(arbs.valid, arbs.boundary), (fields) => {
        const parsed = parseFields(ds, fields);
        expect(parsed.ok).toBe(true);
        if (!parsed.ok) return;
        const used = sizes.filter((k) => (parsed.value.counts[k] ?? 0) > 0);
        fc.pre(used.length >= 2);
        const out = plugin.calculate(fields);
        expect(out.kind).toBe("ok");
        if (out.kind !== "ok") return;
        expect("holdCount" in out.numbers).toBe(false);
      }),
      { numRuns: 100 },
    );
  });
});
