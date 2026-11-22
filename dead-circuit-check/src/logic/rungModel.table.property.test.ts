// Property P13: the table of Requirement 1 criterion 14 holds for every row.
// Validates: Requirements 1.14, 11.14
import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import type { Status } from "./calc/result";
import { NUM_RUNS, numbersArb, okResultOf, rowsArb } from "../../test/support/rungArbitraries";
import type { DiagramKind } from "./diagramModel";
import { buildRungModel } from "./rungModel";

type St = Status | null;
interface TableRow {
  readonly group: "fill" | "motor";
  /** "none" is no result; otherwise the Check statuses, first then second. */
  readonly input: "none" | readonly St[];
  readonly states: readonly string[];
  readonly lit: boolean;
  readonly word: string;
  readonly meter: string | undefined;
}

// A typed copy of the table, with the motor Meter words of Change M1. The em dash is a state, not a word here.
const TABLE: readonly TableRow[] = [
  { group: "fill", input: "none", states: ["open"], lit: false, word: "No result yet", meter: undefined },
  { group: "fill", input: ["within"], states: ["closed"], lit: true, word: "", meter: "Within the limit" },
  { group: "fill", input: ["over"], states: ["fault"], lit: false, word: "Open circuit", meter: "Over the limit" },
  { group: "motor", input: "none", states: ["open", "unpowered"], lit: false, word: "No result yet", meter: undefined },
  { group: "motor", input: ["within", "within"], states: ["closed", "closed"], lit: true, word: "", meter: "Both checks clear" },
  { group: "motor", input: ["within", "over"], states: ["closed", "fault"], lit: false, word: "Open circuit", meter: "Breaker check: Over the maximum" },
  { group: "motor", input: ["within", null], states: ["closed", "open"], lit: false, word: "No result yet", meter: undefined },
  { group: "motor", input: ["over", "within"], states: ["fault", "unpowered"], lit: false, word: "Open circuit", meter: "Conductor check: Too small" },
  { group: "motor", input: ["over", "over"], states: ["fault", "unpowered"], lit: false, word: "Open circuit", meter: "Conductor check: Too small" },
  { group: "motor", input: ["over", null], states: ["fault", "unpowered"], lit: false, word: "Open circuit", meter: "Conductor check: Too small" },
  { group: "motor", input: [null, "within"], states: ["open", "unpowered"], lit: false, word: "No result yet", meter: undefined },
  { group: "motor", input: [null, "over"], states: ["open", "unpowered"], lit: false, word: "No result yet", meter: undefined },
  { group: "motor", input: [null, null], states: ["open", "unpowered"], lit: false, word: "No result yet", meter: undefined },
];

const kindsOf = (g: TableRow["group"]): DiagramKind[] => (g === "fill" ? ["box", "conduit"] : ["motor"]);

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
