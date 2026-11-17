// Feature: checked-facts-mcp, Property 5: Calculator results equal the app's own
// Validates: Requirements 4.2, 9.1, 9.2, 9.3, 9.5, and Requirement 15 criterion two
import { describe, expect, it } from "vitest";
import * as fc from "fast-check";
import { STATUS, TOOL_NAMES } from "../../src/contracts/names";
import { arbCalcId, arbInvalidFields, arbValidFields, passingCalcIds } from "../support/arbitraries";
import { expectedCalcResult, realData } from "../support/oracle";
import { startServer, useSessionCleanup } from "../support/mcpClient";
import { assertProperty } from "../support/settings";

useSessionCleanup();

const data = realData();
const calcIds = passingCalcIds(data);

/** One generated case: a calculator id with fields built from that data set. */
function arbCase(kind: "valid" | "invalid") {
  return arbCalcId(data).chain((calcId) =>
    (kind === "valid" ? arbValidFields(calcId, data) : arbInvalidFields(calcId, data)).map((fields) => ({
      calcId,
      fields,
    })),
  );
}

describe("Property 5: calculator results equal the app's own", () => {
  it("the data under test includes calculators that pass the gate", () => {
    expect(calcIds.length).toBeGreaterThan(0);
  });

  for (const kind of ["valid", "invalid"] as const) {
    it(`${kind} fields return the app's own result after a JSON round trip`, async () => {
      const session = await startServer({ reportTiming: false });
      try {
        await assertProperty(
          fc.asyncProperty(arbCase(kind), async (args) => {
            const outcome = await session.callTool(TOOL_NAMES.runCalculator, args);
            expect(outcome.isError).toBe(false);
            const answer = JSON.parse(outcome.text) as { status: string; calcId: string; result: unknown };
            expect(answer.status).toBe(STATUS.calculated);
            expect(answer.calcId).toBe(args.calcId);
            expect(answer.result).toEqual(expectedCalcResult(data, args.calcId, args.fields));
          }),
        );
      } finally {
        await session.close();
      }
    }, 300_000);
  }
});
