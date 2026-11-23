// Property P10: the Contact_Count is the Trail_Rows plus the Checks of the kind; labels and order are the D1 labels.
// Validates: Requirements 1.3, 11.11
import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { FIXED } from "../copy/strings";
import { NUM_RUNS, inputArb } from "../../test/support/rungArbitraries";
import { buildRungModel } from "./rungModel";

const LABELS = {
  box: ["Fill check"],
  conduit: ["Fill check"],
  motor: ["Conductor check", "Breaker check"],
} as const;

describe("P10 contact count", () => {
  it("is the trail rows plus the checks of the kind, with the D1 labels in order", () => {
    fc.assert(
      fc.property(inputArb, (c) => {
        const model = buildRungModel(c);
        expect(model.contacts).toHaveLength(c.rows.length + LABELS[c.kind].length);
        expect(model.checks.map((k) => k.label)).toEqual([...LABELS[c.kind]]);
        expect(model.checks.map((k) => k.label)).toEqual(
          c.kind === "motor" ? [FIXED.checkConductor, FIXED.checkBreaker] : [FIXED.checkFill],
        );
        expect(model.sweepInput.states).toHaveLength(model.contacts.length);
        expect(new Set(model.contacts.map((k) => k.key)).size).toBe(model.contacts.length);
      }),
      { numRuns: NUM_RUNS },
    );
  });
});
