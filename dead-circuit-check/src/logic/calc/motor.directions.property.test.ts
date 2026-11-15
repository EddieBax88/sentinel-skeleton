// Property test for the opposite-direction, independent motor checks, using the fictional fixtures only.
// Feature: dead-circuit-check, Property 9: Motor conductor and breaker are checked in opposite directions, independently
// **Validates: Requirements 8.4, 8.5, 8.11, 8.12**

import * as fc from "fast-check";
import { describe, it, expect } from "vitest";
import { fixtures, motorArbitraries } from "../../../test/support/arbitraries";
import { buildMotor } from "./motor";
import type { CalcResult, Status } from "./result";

const ds = fixtures.motor;
const plugin = buildMotor(ds);
const arbs = motorArbitraries();
const arbFields = fc.oneof(arbs.valid, arbs.boundary);
const arbConductor = fc.constantFrom(...Object.keys(ds.conductors));
const arbBreaker = fc.constantFrom(...Object.keys(ds.breakerSizes));

const statusOf = (r: CalcResult, id: string): Status | null => {
  expect(r.kind).toBe("ok");
  if (r.kind !== "ok") return null;
  return r.parts.find((p) => p.id === id)?.status ?? null;
};

describe("Property 9: Motor conductor and breaker are checked in opposite directions, independently", () => {
  it("conductor is over iff its rank is below the smallest passing rank; breaker is over iff above the allowed rating", () => {
    fc.assert(
      fc.property(arbFields, arbConductor, arbBreaker, (fields, conductor, breaker) => {
        const r = plugin.calculate({ ...fields, chosenConductor: conductor, chosenBreaker: breaker });
        expect(r.kind).toBe("ok");
        if (r.kind !== "ok") return;
        expect(statusOf(r, "conductors") === "over").toBe(
          ds.conductors[conductor].rank.value < r.numbers.smallestConductorRank,
        );
        expect(statusOf(r, "breaker") === "over").toBe(
          ds.breakerSizes[breaker].rating.value > r.numbers.allowedBreaker,
        );
      }),
      { numRuns: 100 },
    );
  });

  it("changing only the breaker leaves the conductor status unchanged", () => {
    fc.assert(
      fc.property(arbFields, arbConductor, arbBreaker, arbBreaker, (fields, conductor, b1, b2) => {
        const a = plugin.calculate({ ...fields, chosenConductor: conductor, chosenBreaker: b1 });
        const b = plugin.calculate({ ...fields, chosenConductor: conductor, chosenBreaker: b2 });
        expect(statusOf(a, "conductors")).toBe(statusOf(b, "conductors"));
      }),
      { numRuns: 100 },
    );
  });

  it("changing only the conductor leaves the breaker status unchanged", () => {
    fc.assert(
      fc.property(arbFields, arbBreaker, arbConductor, arbConductor, (fields, breaker, c1, c2) => {
        const a = plugin.calculate({ ...fields, chosenBreaker: breaker, chosenConductor: c1 });
        const b = plugin.calculate({ ...fields, chosenBreaker: breaker, chosenConductor: c2 });
        expect(statusOf(a, "breaker")).toBe(statusOf(b, "breaker"));
      }),
      { numRuns: 100 },
    );
  });
});
