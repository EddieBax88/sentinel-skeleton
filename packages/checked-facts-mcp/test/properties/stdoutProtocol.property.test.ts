// Feature: checked-facts-mcp, Property 16: Standard output carries only protocol messages
// Validates: Requirements 1.5, 3.1, 3.6, 14.5
import { describe, expect, it } from "vitest";
import * as fc from "fast-check";
import { TOOL_NAMES } from "../../src/contracts/names";
import {
  arbAbsentCalcId,
  arbAbsentKey,
  arbAbsentName,
  arbCalcId,
  arbCheckedPath,
  arbInvalidFields,
  arbKeyVariation,
  arbNearMissName,
  arbPaddedName,
  arbStoredName,
  arbUnsupportedEdition,
  arbValidFields,
} from "../support/arbitraries";
import { realData } from "../support/oracle";
import { startServer, useSessionCleanup } from "../support/mcpClient";
import { assertProperty } from "../support/settings";

useSessionCleanup();

type Call = { name: string; args?: Record<string, unknown> };

const data = realData();

const validRun: fc.Arbitrary<Call> = arbCalcId(data).chain((calcId) =>
  arbValidFields(calcId, data).map((fields) => ({ name: TOOL_NAMES.runCalculator, args: { calcId, fields } })),
);
const invalidRun: fc.Arbitrary<Call> = arbCalcId(data).chain((calcId) =>
  arbInvalidFields(calcId, data).map((fields) => ({ name: TOOL_NAMES.runCalculator, args: { calcId, fields } })),
);

const arbCall: fc.Arbitrary<Call> = fc.oneof(
  fc.constant<Call>({ name: TOOL_NAMES.listCalculators, args: {} }),
  // valid
  arbCheckedPath(data).map((a): Call => ({ name: TOOL_NAMES.getCheckedValue, args: a })),
  validRun,
  arbStoredName(data).map((name): Call => ({ name: TOOL_NAMES.checkName, args: { name } })),
  arbPaddedName(data).map((p): Call => ({ name: TOOL_NAMES.checkName, args: { name: p.padded } })),
  arbCalcId(data).map((calcId): Call => ({ name: TOOL_NAMES.validateDataSet, args: { calcId } })),
  fc.constant<Call>({ name: TOOL_NAMES.validateDataSet, args: { target: "drills" } }),
  fc.string({ minLength: 1, maxLength: 80 }).map((text): Call => ({ name: TOOL_NAMES.checkReadingLevel, args: { text } })),
  // absent
  arbKeyVariation(data).map((a): Call => ({ name: TOOL_NAMES.getCheckedValue, args: a })),
  fc
    .tuple(arbAbsentCalcId(data), arbAbsentKey(data))
    .map(([calcId, key]): Call => ({ name: TOOL_NAMES.getCheckedValue, args: { calcId, key } })),
  arbAbsentName(data).map((name): Call => ({ name: TOOL_NAMES.checkName, args: { name } })),
  arbNearMissName(data).map((name): Call => ({ name: TOOL_NAMES.checkName, args: { name } })),
  arbAbsentCalcId(data).map((calcId): Call => ({ name: TOOL_NAMES.validateDataSet, args: { calcId } })),
  // invalid (reported as isError results)
  invalidRun,
  fc.constant<Call>({ name: TOOL_NAMES.getCheckedValue, args: {} }),
  fc.constant<Call>({ name: TOOL_NAMES.checkName, args: { name: "   " } }),
  arbStoredName(data).chain((name) =>
    arbUnsupportedEdition(data).map((edition): Call => ({ name: TOOL_NAMES.checkName, args: { name, edition } })),
  ),
  fc.constant<Call>({ name: TOOL_NAMES.validateDataSet, args: { calcId: "x", target: "drills" } }),
  fc.constant<Call>({ name: TOOL_NAMES.validateDataSet, args: {} }),
  fc.constant<Call>({ name: TOOL_NAMES.validateCodeTrail, args: { trail: 5 } }),
  fc.constant<Call>({ name: TOOL_NAMES.checkReadingLevel, args: { text: "" } }),
  // unknown tool name
  fc.string({ minLength: 1, maxLength: 20 }).map((name): Call => ({ name: `no_such_${name}`, args: {} })),
);

describe("Property 16: Standard output carries only protocol messages", () => {
  it("every non-empty stdout line is a JSON-RPC message and the first is the initialize response", async () => {
    const session = await startServer({ reportTiming: false });
    try {
      await assertProperty(
        fc.asyncProperty(fc.array(arbCall, { minLength: 1, maxLength: 4 }), async (calls) => {
          for (const call of calls) {
            await session.callTool(call.name, call.args);
          }
          session.assertStdoutIsProtocol();
        }),
        { numRuns: 100 },
      );
      session.assertStdoutIsProtocol();
      expect(session.nonEmptyStdoutLines.length).toBeGreaterThan(100);
    } finally {
      await session.close();
    }
  }, 300_000);
});
