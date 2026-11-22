// Property P07: the model adds no rule. `calculate` is called zero times, and changing numbers, usedKeys,
// candidates, breakdown, or overall without changing the part statuses changes no state, Light, or state word.
// Validates: Requirements 1.9, 11.8
import * as fc from "fast-check";
import { describe, expect, it, vi } from "vitest";
import { fixtures } from "../../test/support/arbitraries";
import { NUM_RUNS, inputArb, numbersArb, statusArb } from "../../test/support/rungArbitraries";
import { buildBoxFill } from "./calc/boxFill";
import { buildConduitFill } from "./calc/conduitFill";
import { buildMotor } from "./calc/motor";
import { buildRungModel } from "./rungModel";

describe("P07 no added rule", () => {
  it("calls calculate zero times", () => {
    const plugins = [buildBoxFill(fixtures.boxFill), buildConduitFill(fixtures.conduit), buildMotor(fixtures.motor)];
    const spies = plugins.map((p) => vi.spyOn(p, "calculate"));
    fc.assert(
      fc.property(inputArb, (c) => {
        buildRungModel(c);
      }),
      { numRuns: NUM_RUNS },
    );
    for (const s of spies) expect(s).not.toHaveBeenCalled();
  });

  it("is blind to numbers, usedKeys, candidates, breakdown, and overall", () => {
    fc.assert(
      fc.property(inputArb, numbersArb, statusArb, (c, otherNumbers, otherOverall) => {
        if (c.result.kind !== "ok") return;
        const changed = {
          ...c,
          result: {
            ...c.result,
            numbers: otherNumbers,
            usedKeys: { other: "x" },
            candidates: { other: [{ key: "k", label: "K", status: "over" as const, order: 1 }] },
            breakdown: { other: 1 },
            overall: otherOverall,
          },
        };
        const a = buildRungModel(c);
        const b = buildRungModel(changed);
        expect(b.contacts.map((k) => k.state)).toEqual(a.contacts.map((k) => k.state));
        expect(b.lit).toBe(a.lit);
        expect(b.unlitWord).toBe(a.unlitWord);
        expect(b.meter.stateWord).toBe(a.meter.stateWord);
        expect(b.sweepInput).toEqual(a.sweepInput);
      }),
      { numRuns: NUM_RUNS },
    );
  });
});
