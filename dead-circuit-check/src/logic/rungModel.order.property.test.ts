// Property P04: no Contact after a Contact that is not Closed is Closed.
// Validates: Requirements 1.10, 11.5
import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { NUM_RUNS, inputArb } from "../../test/support/rungArbitraries";
import { buildRungModel } from "./rungModel";

describe("P04 contact order", () => {
  it("has no Closed Contact after one that is not Closed, trail and checks together", () => {
    fc.assert(
      fc.property(inputArb, (c) => {
        const states = buildRungModel(c).contacts.map((k) => k.state);
        const firstOpen = states.findIndex((s) => s !== "closed");
        if (firstOpen >= 0) expect(states.slice(firstOpen + 1).includes("closed")).toBe(false);
        const model = buildRungModel(c);
        if (model.lit) expect(states.every((s) => s === "closed")).toBe(true);
      }),
      { numRuns: NUM_RUNS },
    );
  });
});
