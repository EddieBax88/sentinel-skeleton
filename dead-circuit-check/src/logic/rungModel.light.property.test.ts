// Property P01: the Light is lit if and only if there is a result and every Check_Status is "within".
// Validates: Requirements 1.6, 11.1, 11.2
import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { NUM_RUNS, inputArb, PART_IDS } from "../../test/support/rungArbitraries";
import { buildRungModel } from "./rungModel";

describe("P01 the Light", () => {
  it("is lit iff a result is present and every Check_Status is within", () => {
    fc.assert(
      fc.property(inputArb, (c) => {
        const model = buildRungModel(c);
        const everyWithin =
          c.result.kind === "ok" &&
          PART_IDS[c.kind].every((id) => (c.result.kind === "ok" ? c.result.parts.find((p) => p.id === id)?.status : null) === "within");
        expect(model.lit).toBe(everyWithin);
      }),
      { numRuns: NUM_RUNS },
    );
  });
});
