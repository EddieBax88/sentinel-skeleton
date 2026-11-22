// Property P08: the motor breaker Contact is "No power" after a conductor Contact that is not Closed,
// whatever the breaker's own status, and the Diagram model of the same result is unchanged by the rung.
// Validates: Requirements 2.7, 11.9
import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { NUM_RUNS, numbersArb, okResultOf, rowsArb, statusArb } from "../../test/support/rungArbitraries";
import { toDiagramVM } from "./diagramModel";
import { buildRungModel } from "./rungModel";

describe("P08 motor breaker", () => {
  it("is No power after a conductor Contact that is not Closed", () => {
    fc.assert(
      fc.property(rowsArb, numbersArb, statusArb, fc.constantFrom<"over" | null>("over", null), (rows, numbers, breaker, conductor) => {
        const result = okResultOf("motor", [conductor, breaker], numbers, { overall: null, usedKeys: {} });
        const model = buildRungModel({ kind: "motor", rows, result });
        const [c, b] = model.checks;
        expect(c?.state).not.toBe("closed");
        expect(b?.state).toBe("unpowered");
      }),
      { numRuns: NUM_RUNS },
    );
  });

  it("leaves toDiagramVM of the same result unchanged", () => {
    fc.assert(
      fc.property(rowsArb, numbersArb, statusArb, statusArb, (rows, numbers, conductor, breaker) => {
        const result = okResultOf("motor", [conductor, breaker], numbers, { overall: null, usedKeys: {} });
        const view = { kind: "motor" as const, calcLabel: "Fixture motor" };
        const before = toDiagramVM(result, view);
        const beforeResult = JSON.stringify(result);
        buildRungModel({ kind: "motor", rows, result });
        expect(toDiagramVM(result, view)).toEqual(before);
        expect(JSON.stringify(result)).toBe(beforeResult);
        const breakerPart = before.parts.find((p) => p.id === "breaker");
        expect(breakerPart?.state).toBe(breaker === null ? "idle" : breaker);
      }),
      { numRuns: NUM_RUNS },
    );
  });
});
