// Feature: checked-facts-mcp, Property 15: Results hold only repository content
// Validates: Requirements 13.1, 13.2, 13.3, 15.3
import { describe, expect, it } from "vitest";
import * as fc from "fast-check";
import { TARGET_DRILLS, TOOL_NAMES } from "../../src/contracts/names";
import {
  arbAbsentCalcId,
  arbAbsentName,
  arbAnyStoredName,
  arbCalcId,
  arbCheckedPath,
  arbEdition,
  arbInvalidFields,
  arbKeyVariation,
  arbNearMissName,
  arbPaddedName,
  arbUnsupportedEdition,
  arbValidFields,
} from "../support/arbitraries";
import { buildPermitted, findForeignContent, oracleValue, realData } from "../support/oracle";
import { startServer, useSessionCleanup } from "../support/mcpClient";
import { assertProperty } from "../support/settings";

useSessionCleanup();

const data = realData();
const permitted = buildPermitted(data);

type Call = { tool: string; args?: Record<string, unknown> };

const arbDataCall: fc.Arbitrary<Call> = fc.oneof(
  fc.constant<Call>({ tool: TOOL_NAMES.listCalculators }),
  arbCheckedPath(data).map<Call>((args) => ({ tool: TOOL_NAMES.getCheckedValue, args })),
  arbKeyVariation(data).map<Call>((args) => ({ tool: TOOL_NAMES.getCheckedValue, args })),
  fc
    .tuple(arbAbsentCalcId(data), fc.string({ maxLength: 20 }))
    .map<Call>(([calcId, key]) => ({ tool: TOOL_NAMES.getCheckedValue, args: { calcId, key } })),
  fc
    .tuple(
      fc.oneof(arbAnyStoredName(data), arbPaddedName(data).map((p) => p.padded), arbNearMissName(data), arbAbsentName(data)),
      fc.option(fc.oneof(arbEdition(data), arbUnsupportedEdition(data)), { nil: undefined }),
    )
    .map<Call>(([name, edition]) => ({
      tool: TOOL_NAMES.checkName,
      args: edition === undefined ? { name } : { name, edition },
    })),
);

const arbOtherCall: fc.Arbitrary<Call> = fc.oneof(
  arbCalcId(data)
    .chain((calcId) =>
      fc.oneof(arbValidFields(calcId, data), arbInvalidFields(calcId, data)).map((fields) => ({ calcId, fields })),
    )
    .map<Call>((args) => ({ tool: TOOL_NAMES.runCalculator, args })),
  fc
    .record({ keyword: fc.string({ maxLength: 20 }), legs: fc.array(fc.array(fc.record({ level: fc.string({ maxLength: 8 }), value: fc.string({ maxLength: 20 }) }), { maxLength: 4 }), { maxLength: 2 }) })
    .map<Call>((trail) => ({ tool: TOOL_NAMES.validateCodeTrail, args: { trail } })),
  fc.oneof(
    arbCalcId(data).map<Record<string, unknown>>((calcId) => ({ calcId })),
    fc.constant<Record<string, unknown>>({ target: TARGET_DRILLS }),
    fc.constant<Record<string, unknown>>({}),
  ).map<Call>((args) => ({ tool: TOOL_NAMES.validateDataSet, args })),
  fc.string({ maxLength: 200 }).map<Call>((text) => ({ tool: TOOL_NAMES.checkReadingLevel, args: { text } })),
);

describe("Property 15: Results hold only repository content", () => {
  it("lookup, name, and list results hold only permitted content, and sources match the data", async () => {
    const session = await startServer({ reportTiming: false });
    try {
      await assertProperty(
        fc.asyncProperty(arbDataCall, async (call) => {
          const outcome = await session.callTool(call.tool, call.args);
          for (const item of outcome.content) expect(item.type).toBe("text");
          if (outcome.isError) return;
          const parsed: unknown = JSON.parse(outcome.text);
          expect(findForeignContent(parsed, call.args ?? {}, permitted)).toEqual([]);
          if (call.tool === TOOL_NAMES.getCheckedValue) {
            const { calcId, key } = call.args as { calcId: string; key: string };
            const expected = oracleValue(data, calcId, key);
            const got = parsed as { status: string; source?: unknown };
            if (expected.kind === "found") {
              expect(got.source).toBe(expected.source);
            } else {
              expect(got.source).toBeUndefined();
            }
          }
        }),
        { numRuns: 100 },
      );
    } finally {
      await session.close();
    }
  }, 300_000);

  it("every content item of every tool is text", async () => {
    const session = await startServer({ reportTiming: false });
    try {
      await assertProperty(
        fc.asyncProperty(fc.oneof(arbDataCall, arbOtherCall), async (call) => {
          const outcome = await session.callTool(call.tool, call.args);
          expect(outcome.thrown).toBe(false);
          expect(outcome.content.length).toBeGreaterThan(0);
          for (const item of outcome.content) {
            expect(item.type).toBe("text");
            expect(typeof item.text).toBe("string");
          }
        }),
        { numRuns: 100 },
      );
    } finally {
      await session.close();
    }
  }, 300_000);
});
