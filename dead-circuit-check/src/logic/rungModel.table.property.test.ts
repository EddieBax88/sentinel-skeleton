// Property P13: the table of Requirement 1 criterion 14 holds for every row.
// Validates: Requirements 1.14, 11.14
import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { NUM_RUNS, numbersArb, okResultOf, rowsArb } from "../../test/support/rungArbitraries";
import { TABLE, kindsOf } from "../../test/support/rungTable";
import { buildRungModel } from "./rungModel";

describe("P13 the table of Requirement 1 criterion 14", () => {
  it("has a row for each status combination of each kind", () => {
    expect(TABLE.filter((r) => r.group === "fill")).toHaveLength(3);
    expect(TABLE.filter((r) => r.group === "motor")).toHaveLength(10);
  });

  for (const row of TABLE) {
    for (const kind of kindsOf(row.group)) {
      it(`${kind}: ${JSON.stringify(row.input)}`, () => {
        fc.assert(
          fc.property(rowsArb, numbersArb, (rows, numbers) => {
            const result =
              row.input === "none"
                ? ({ kind: "invalid", message: "Check the inputs." } as const)
                : okResultOf(kind, row.input, numbers, { overall: null, usedKeys: {} });
            const model = buildRungModel({ kind, rows, result });
            expect(model.checks.map((k) => k.state)).toEqual(row.states);
            expect(model.lit).toBe(row.lit);
            expect(model.unlitWord).toBe(row.word);
            expect(model.meter.stateWord).toBe(row.meter);
            if (row.input === "none") expect(model.meter.reading).toBe("--");
            else expect(model.meter.reading).not.toBe("--");
          }),
          { numRuns: NUM_RUNS },
        );
      });
    }
  }
});
