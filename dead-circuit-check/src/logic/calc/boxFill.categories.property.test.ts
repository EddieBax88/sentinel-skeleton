// Property test for box fill category amounts, using the fictional fixtures only.
// Feature: dead-circuit-check, Property 3: Box category amounts match a reference model
// **Validates: Requirements 6.3, 6.4, 6.5, 6.6, 6.7, 6.11, 6.13**

import * as fc from "fast-check";
import { describe, it, expect } from "vitest";
import { boxFillArbitraries, fixtures } from "../../../test/support/arbitraries";
import { buildBoxFill } from "./boxFill";

const ds = fixtures.boxFill;
const rules = ds.rules!;
const sizes = Object.keys(ds.conductorSizes);
const allowance = (k: string) => ds.conductorSizes[k].allowance.value;
const rank = (k: string) => ds.conductorSizes[k].rank.value;

type Fields = Record<string, string | number>;
const count = (f: Fields, group: string, k: string): number => Number(f[`${group}.${k}`] ?? 0);

/** Largest allowance by rank among sizes with a count above zero in the group. */
function largestAllowance(f: Fields, group: string): number {
  let best: string | null = null;
  for (const k of sizes) {
    if (count(f, group, k) > 0 && (best === null || rank(k) > rank(best))) best = k;
  }
  return best === null ? 0 : allowance(best);
}

function reference(f: Fields) {
  const conductors = sizes.reduce(
    (s, k) => s + count(f, "conductors", k) * allowance(k) * rules.conductors.allowancesEach.value,
    0,
  );
  const clamps = f.clamps === "present" ? rules.clamps.allowancesTotal.value * largestAllowance(f, "conductors") : 0;
  const devices = sizes.reduce(
    (s, k) => s + count(f, "devices", k) * rules.devices.allowancesEach.value * allowance(k),
    0,
  );
  const totalGrounds = sizes.reduce((s, k) => s + count(f, "grounds", k), 0);
  const largestGround = largestAllowance(f, "grounds");
  const grounds =
    totalGrounds === 0
      ? 0
      : rules.grounds.allowancesUpToThreshold.value * largestGround +
        Math.max(0, totalGrounds - rules.grounds.thresholdCount.value) *
          rules.grounds.fractionPerExtra.value *
          largestGround;
  return { conductors, clamps, devices, grounds, needed: conductors + clamps + devices + grounds };
}

const plugin = buildBoxFill(ds);
const arbs = boxFillArbitraries();

describe("Property 3: Box category amounts match a reference model", () => {
  it("breakdown and needed equal the reference model", () => {
    fc.assert(
      fc.property(fc.oneof(arbs.valid, arbs.boundary), (fields) => {
        const out = plugin.calculate(fields);
        expect(out.kind).toBe("ok");
        if (out.kind !== "ok") return;
        const ref = reference(fields as Fields);
        expect(out.breakdown).toBeDefined();
        const b = out.breakdown!;
        expect(b.conductors).toBeCloseTo(ref.conductors, 9);
        expect(b.clamps).toBeCloseTo(ref.clamps, 9);
        expect(b.devices).toBeCloseTo(ref.devices, 9);
        expect(b.grounds).toBeCloseTo(ref.grounds, 9);
        expect(out.numbers.needed).toBeCloseTo(ref.needed, 9);
      }),
      { numRuns: 100 },
    );
  });
});
