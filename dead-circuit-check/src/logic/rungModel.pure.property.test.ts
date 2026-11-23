// Property P06: the same input gives an equal Rung_Model, and the input is unchanged (frozen before the call).
// Validates: Requirements 1.1, 1.13, 11.7
import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { NUM_RUNS, deepFreeze, inputArb } from "../../test/support/rungArbitraries";
import { buildRungModel, summarize } from "./rungModel";

describe("P06 purity", () => {
  it("gives equal models for equal input and leaves a frozen input unchanged", () => {
    fc.assert(
      fc.property(inputArb, (c) => {
        const frozen = deepFreeze(structuredClone(c));
        const before = JSON.stringify(frozen);
        const a = buildRungModel(frozen);
        const b = buildRungModel(frozen);
        expect(b).toEqual(a);
        expect(JSON.stringify(frozen)).toBe(before);
        expect(summarize(frozen.kind, frozen.result)).toEqual(summarize(frozen.kind, frozen.result));
      }),
      { numRuns: NUM_RUNS },
    );
  });

  it("is not changed by a model built earlier", () => {
    fc.assert(
      fc.property(inputArb, inputArb, (x, y) => {
        const first = buildRungModel(x);
        buildRungModel(y);
        expect(buildRungModel(x)).toEqual(first);
      }),
      { numRuns: NUM_RUNS },
    );
  });
});
