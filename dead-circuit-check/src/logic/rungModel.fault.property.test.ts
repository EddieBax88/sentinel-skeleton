// Property P03: at most one Fault_Contact, and one exists iff the first Check that is not within is over.
// Validates: Requirements 1.10, 11.4
import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { NUM_RUNS, inputArb, PART_IDS } from "../../test/support/rungArbitraries";
import { buildRungModel } from "./rungModel";

describe("P03 the Fault_Contact", () => {
  it("is at most one, and exists iff the first non-within Check is over", () => {
    fc.assert(
      fc.property(inputArb, (c) => {
        const model = buildRungModel(c);
        const faults = model.contacts.filter((k) => k.state === "fault");
        expect(faults.length).toBeLessThanOrEqual(1);
        const statuses = PART_IDS[c.kind].map((id) => (c.result.kind === "ok" ? (c.result.parts.find((p) => p.id === id)?.status ?? null) : null));
        const first = c.result.kind === "ok" ? statuses.find((s) => s !== "within") : undefined;
        expect(faults.length === 1).toBe(first === "over");
        if (model.lit) expect(faults).toHaveLength(0);
      }),
      { numRuns: NUM_RUNS },
    );
  });
});
