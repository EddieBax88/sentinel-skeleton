// Property P02: each Check_Contact equals an independent oracle of the series rule.
// Validates: Requirements 1.4, 11.3
import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import type { Status } from "./calc/result";
import { NUM_RUNS, inputArb, PART_IDS } from "../../test/support/rungArbitraries";
import { buildRungModel } from "./rungModel";

/** Written separately from the code under test: the states of the checks, from the statuses alone. */
function oracle(statuses: ReadonlyArray<Status | null>, present: boolean): string[] {
  const out: string[] = [];
  let firstBad = -1;
  statuses.forEach((s, i) => {
    if (firstBad === -1 && (!present || s !== "within")) firstBad = i;
  });
  statuses.forEach((s, i) => {
    if (firstBad === -1 || i < firstBad) out.push("closed");
    else if (i === firstBad) out.push(present && s === "over" ? "fault" : "open");
    else out.push("unpowered");
  });
  return out;
}

describe("P02 the series rule", () => {
  it("matches the oracle for every kind, result, and status mix", () => {
    fc.assert(
      fc.property(inputArb, (c) => {
        const statuses = PART_IDS[c.kind].map((id) => (c.result.kind === "ok" ? (c.result.parts.find((p) => p.id === id)?.status ?? null) : null));
        const model = buildRungModel(c);
        expect(model.checks.map((k) => k.state)).toEqual(oracle(statuses, c.result.kind === "ok"));
      }),
      { numRuns: NUM_RUNS },
    );
  });
});
