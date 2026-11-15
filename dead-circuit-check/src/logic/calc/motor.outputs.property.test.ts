// Property test for motor outputs, using the fictional fixtures only.
// Feature: dead-circuit-check, Property 7: Motor outputs come from table current and the Data_Set
// **Validates: Requirements 8.2, 8.3, 8.6, 8.8, 8.13**

import * as fc from "fast-check";
import { describe, it, expect } from "vitest";
import { fixtures, motorArbitraries } from "../../../test/support/arbitraries";
import { buildMotor, parseFields } from "./motor";

const ds = fixtures.motor;
const arbs = motorArbitraries();
const plugin = buildMotor(ds);

describe("Property 7: Motor outputs come from table current and the Data_Set", () => {
  it("table current, both factors, smallest conductor, and allowed breaker follow the Data_Set", () => {
    const rules = ds.rules!;
    fc.assert(
      fc.property(fc.oneof(arbs.valid, arbs.boundary), (fields) => {
        const parsed = parseFields(ds, fields);
        expect(parsed.ok).toBe(true);
        if (!parsed.ok) return;
        const out = plugin.calculate(fields);
        fc.pre(out.kind === "ok");
        if (out.kind !== "ok") return;
        const { motor, voltage, phase } = parsed.value;

        const row = ds.tableCurrents.find(
          (r) => r.motor === motor && r.voltage === voltage && r.phase === phase,
        )!;
        expect(out.numbers.tableCurrent).toBe(row.current.value);
        expect(out.numbers.minAmpacity).toBe(row.current.value * rules.conductorFactor.value);
        expect(out.numbers.maxBreaker).toBe(row.current.value * rules.breakerFactor.value);

        // Smallest conductor: lowest rank among entries with ampacity at least the minimum.
        const meeting = Object.entries(ds.conductors).filter(
          ([, c]) => c.ampacity.value >= out.numbers.minAmpacity,
        );
        const lowestRank = Math.min(...meeting.map(([, c]) => c.rank.value));
        expect(out.numbers.smallestConductorRank).toBe(lowestRank);
        expect(ds.conductors[out.usedKeys.smallestConductor].rank.value).toBe(lowestRank);
        expect(ds.conductors[out.usedKeys.smallestConductor].ampacity.value).toBeGreaterThanOrEqual(
          out.numbers.minAmpacity,
        );

        // Allowed breaker: a standard size, chosen by betweenSizes.
        const ratings = Object.values(ds.breakerSizes).map((b) => b.rating.value);
        expect(ratings).toContain(out.numbers.allowedBreaker);
        expect(out.usedKeys.allowedBreakerSize in ds.breakerSizes).toBe(true);
        const max = out.numbers.maxBreaker;
        const expected =
          rules.betweenSizes.value === "down"
            ? Math.max(...ratings.filter((r) => r <= max))
            : Math.min(...ratings.filter((r) => r >= max));
        expect(out.numbers.allowedBreaker).toBe(expected);
      }),
      { numRuns: 100 },
    );
  });

  it("no output is computed from the nameplate current", () => {
    fc.assert(
      fc.property(
        fc.oneof(arbs.valid, arbs.boundary),
        fc.integer({ min: 0, max: 5000 }).map((n) => n / 10),
        (fields, nameplate) => {
          const base = plugin.calculate(fields);
          const changed = plugin.calculate({ ...fields, nameplate });
          const { nameplate: _dropped, ...without } = fields as Record<string, string | number>;
          const absent = plugin.calculate(without);
          expect(JSON.stringify(changed)).toBe(JSON.stringify(base));
          expect(JSON.stringify(absent)).toBe(JSON.stringify(base));
        },
      ),
      { numRuns: 100 },
    );
  });
});
