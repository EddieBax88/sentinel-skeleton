// Property test for the conduit area column and mixed-size status, using the fictional fixtures only.
// Feature: dead-circuit-check, Property 5: Conduit area column and mixed-size status
// **Validates: Requirements 7.1, 7.2, 7.4, 7.6, 7.7, 7.8, 7.10**

import * as fc from "fast-check";
import { describe, it, expect } from "vitest";
import { conduitArbitraries, fixtures } from "../../../test/support/arbitraries";
import type { ConduitFillDataSet } from "../../data/types";
import { buildConduitFill, parseFields, toFields } from "./conduitFill";

const ds = fixtures.conduit;
const arbs = conduitArbitraries();
const sizes = Object.keys(ds.conductors);

function withThreshold(base: ConduitFillDataSet, t: number): ConduitFillDataSet {
  const rules = base.rules!;
  return {
    ...base,
    rules: { ...rules, roundUp: { ...rules.roundUp, threshold: { ...rules.roundUp.threshold, value: t } } },
  };
}

const arbThreshold = fc.oneof(fc.constant(0), fc.constant(1), fc.double({ min: 0, max: 1, noNaN: true }));

describe("Property 5: Conduit area column and mixed-size status", () => {
  it("total count, allowed area column, total area, order insensitivity", () => {
    const plugin = buildConduitFill(ds);
    fc.assert(
      fc.property(fc.oneof(arbs.valid, arbs.boundary), (fields) => {
        const parsed = parseFields(ds, fields);
        expect(parsed.ok).toBe(true);
        if (!parsed.ok) return;
        const { conduit, counts } = parsed.value;
        const out = plugin.calculate(fields);
        expect(out.kind).toBe("ok");
        if (out.kind !== "ok") return;

        const totalCount = sizes.reduce((s, k) => s + (counts[k] ?? 0), 0);
        expect(out.numbers.totalCount).toBe(totalCount);

        const areas = ds.conduits[conduit].areas;
        const column = totalCount === 1 ? areas.oneWire : totalCount === 2 ? areas.twoWires : areas.overTwo;
        expect(out.numbers.allowedArea).toBe(column.value);

        const totalArea = sizes.reduce((s, k) => s + (counts[k] ?? 0) * ds.conductors[k].area.value, 0);
        expect(out.numbers.totalArea).toBeCloseTo(totalArea, 9);

        // Reordering the sizes in the input leaves the result unchanged.
        const reversedCounts: Record<string, number> = {};
        for (const k of [...sizes].reverse()) reversedCounts[k] = counts[k] ?? 0;
        expect(plugin.calculate(toFields({ conduit, counts: reversedCounts }))).toEqual(out);
        const reversedFields: Record<string, string | number> = {};
        for (const k of Object.keys(fields).reverse()) reversedFields[k] = fields[k];
        expect(plugin.calculate(reversedFields)).toEqual(out);
      }),
      { numRuns: 100 },
    );
  });

  it("mixed sizes: overall is over iff total area exceeds allowed area, for any threshold", () => {
    fc.assert(
      fc.property(fc.oneof(arbs.valid, arbs.boundary), arbThreshold, (fields, t) => {
        const patched = withThreshold(ds, t);
        const plugin = buildConduitFill(patched);
        const parsed = parseFields(patched, fields);
        expect(parsed.ok).toBe(true);
        if (!parsed.ok) return;
        const used = sizes.filter((k) => (parsed.value.counts[k] ?? 0) > 0);
        fc.pre(used.length > 1);
        const out = plugin.calculate(fields);
        expect(out.kind).toBe("ok");
        if (out.kind !== "ok") return;
        expect(out.overall === "over").toBe(out.numbers.totalArea > out.numbers.allowedArea);
      }),
      { numRuns: 100 },
    );
  });
});
