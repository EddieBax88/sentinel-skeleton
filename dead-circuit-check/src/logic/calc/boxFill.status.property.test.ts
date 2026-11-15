// Property test for box fill status, monotonic need, and order insensitivity, using the fictional fixtures only.
// Feature: dead-circuit-check, Property 4: Box status, monotonic need, and order insensitivity
// **Validates: Requirements 6.7, 6.8, 6.9, 6.11**

import * as fc from "fast-check";
import { describe, it, expect } from "vitest";
import { boxFillArbitraries, fixtures } from "../../../test/support/arbitraries";
import { buildBoxFill, toFields } from "./boxFill";

const ds = fixtures.boxFill;
const plugin = buildBoxFill(ds);
const arbs = boxFillArbitraries();
const arbFields = fc.oneof(arbs.valid, arbs.boundary);
const sizes = Object.keys(ds.conductorSizes);
const countNames = (["conductors", "devices", "grounds"] as const).flatMap((g) =>
  sizes.map((k) => `${g}.${k}`),
);

describe("Property 4: Box status, monotonic need, and order insensitivity", () => {
  it("overall is over if and only if needed exceeds the box volume", () => {
    fc.assert(
      fc.property(arbFields, (fields) => {
        const r = plugin.calculate(fields);
        expect(r.kind).toBe("ok");
        if (r.kind !== "ok") return;
        expect(r.overall === "over").toBe(r.numbers.needed > r.numbers.boxVolume);
      }),
      { numRuns: 100 },
    );
  });

  it("raising any one count by one does not lower needed", () => {
    fc.assert(
      fc.property(arbFields, fc.constantFrom(...countNames), (fields, name) => {
        const before = plugin.calculate(fields);
        expect(before.kind).toBe("ok");
        if (before.kind !== "ok") return;
        const current = Number(fields[name] ?? 0);
        const after = plugin.calculate({ ...fields, [name]: current + 1 });
        // A count raised past its range is invalid; the property covers valid results only.
        if (after.kind !== "ok") return;
        expect(after.numbers.needed).toBeGreaterThanOrEqual(before.numbers.needed);
      }),
      { numRuns: 100 },
    );
  });

  it("needed is zero with all counts zero and no clamps", () => {
    fc.assert(
      fc.property(fc.constantFrom(...Object.keys(ds.boxes)), (box) => {
        const zero = Object.fromEntries(sizes.map((k) => [k, 0]));
        const r = plugin.calculate(
          toFields({ box, clamps: "none", conductors: zero, devices: zero, grounds: zero }),
        );
        expect(r.kind).toBe("ok");
        if (r.kind !== "ok") return;
        expect(r.numbers.needed).toBe(0);
        expect(r.overall).toBe("within");
      }),
      { numRuns: 100 },
    );
  });

  it("reordering the entries leaves the result unchanged", () => {
    fc.assert(
      fc.property(arbFields, fc.integer({ min: 0, max: 1000 }), (fields, seed) => {
        const entries = Object.entries(fields);
        const shift = entries.length === 0 ? 0 : seed % entries.length;
        const rotated = [...entries.slice(shift), ...entries.slice(0, shift)];
        const variants = [Object.fromEntries(rotated), Object.fromEntries([...entries].reverse())];
        const base = JSON.stringify(plugin.calculate(fields));
        for (const v of variants) expect(JSON.stringify(plugin.calculate(v))).toBe(base);
      }),
      { numRuns: 100 },
    );
  });
});
