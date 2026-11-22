// Property P11: the sweep input's lit flag equals the model's Light, and the sweep at its last tick ends the same.
// Validates: Requirements 1.11, 11.12
import { sweepFrame, sweepLastTick } from "@sentinel/trail-rung";
import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { NUM_RUNS, inputArb } from "../../test/support/rungArbitraries";
import { buildRungModel } from "./rungModel";

describe("P11 sweep input", () => {
  it("ends lit iff the model's Light is lit", () => {
    fc.assert(
      fc.property(inputArb, (c) => {
        const model = buildRungModel(c);
        expect(model.sweepInput.lit).toBe(model.lit);
        expect(model.sweepInput.states).toEqual(model.contacts.map((k) => k.state));
        const last = sweepFrame(model.sweepInput, sweepLastTick(model.sweepInput));
        expect(last.done).toBe(true);
        expect(last.lightLit).toBe(model.lit);
      }),
      { numRuns: NUM_RUNS },
    );
  });
});
