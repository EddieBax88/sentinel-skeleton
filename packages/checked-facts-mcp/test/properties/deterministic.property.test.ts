// Feature: checked-facts-mcp, Property 14: Results are deterministic
// Validates: Requirements 7.2, 8.5, 10.19, 12.6, 13.6
import { describe, expect, it } from "vitest";
import * as fc from "fast-check";
import { LEVEL_KEYWORD, TARGET_DRILLS, TOOL_NAMES } from "../../src/contracts/names";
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
import { realData } from "../support/oracle";
import { startServer, useSessionCleanup, type Outcome, type ServerSession } from "../support/mcpClient";
import { assertProperty } from "../support/settings";

useSessionCleanup({ eachTest: true });

const data = realData();

type Call = { tool: string; args?: Record<string, unknown> };

const arbLevel = fc.oneof(fc.constant(LEVEL_KEYWORD), fc.string({ maxLength: 12 }));
const arbLeg = fc.array(fc.record({ level: arbLevel, value: fc.string({ maxLength: 20 }) }), { maxLength: 6 });
const arbTrail = fc.record({ keyword: fc.string({ maxLength: 20 }), legs: fc.array(arbLeg, { maxLength: 3 }) });
const arbTrailInput = fc.oneof(
  arbTrail,
  fc.record({ trails: fc.array(arbTrail, { maxLength: 3 }), editionNote: fc.string({ maxLength: 20 }) }),
  fc.record({ keyword: fc.string(), legs: fc.string() }),
  fc.string(),
);

const arbCall: fc.Arbitrary<Call> = fc.oneof(
  fc.constant<Call>({ tool: TOOL_NAMES.listCalculators }),
  arbCheckedPath(data).map<Call>((args) => ({ tool: TOOL_NAMES.getCheckedValue, args })),
  arbKeyVariation(data).map<Call>((args) => ({ tool: TOOL_NAMES.getCheckedValue, args })),
  fc
    .tuple(arbAbsentCalcId(data), fc.string({ maxLength: 20 }))
    .map<Call>(([calcId, key]) => ({ tool: TOOL_NAMES.getCheckedValue, args: { calcId, key } })),
  arbCalcId(data)
    .chain((calcId) =>
      fc.oneof(arbValidFields(calcId, data), arbInvalidFields(calcId, data)).map((fields) => ({ calcId, fields })),
    )
    .map<Call>((args) => ({ tool: TOOL_NAMES.runCalculator, args })),
  fc
    .tuple(arbAbsentCalcId(data), fc.constant({}))
    .map<Call>(([calcId, fields]) => ({ tool: TOOL_NAMES.runCalculator, args: { calcId, fields } })),
  fc
    .tuple(
      fc.oneof(arbAnyStoredName(data), arbPaddedName(data).map((p) => p.padded), arbNearMissName(data), arbAbsentName(data)),
      fc.option(fc.oneof(arbEdition(data), arbUnsupportedEdition(data)), { nil: undefined }),
    )
    .map<Call>(([name, edition]) => ({
      tool: TOOL_NAMES.checkName,
      args: edition === undefined ? { name } : { name, edition },
    })),
  arbTrailInput.map<Call>((trail) => ({ tool: TOOL_NAMES.validateCodeTrail, args: { trail } })),
  fc.oneof(
    arbCalcId(data).map<Record<string, unknown>>((calcId) => ({ calcId })),
    arbAbsentCalcId(data).map<Record<string, unknown>>((calcId) => ({ calcId })),
    fc.constant<Record<string, unknown>>({ target: TARGET_DRILLS }),
    fc.constant<Record<string, unknown>>({}),
  ).map<Call>((args) => ({ tool: TOOL_NAMES.validateDataSet, args })),
  fc
    .oneof(fc.string({ maxLength: 300 }), fc.string({ unit: "binary", maxLength: 120 }), fc.constant(""))
    .map<Call>((text) => ({ tool: TOOL_NAMES.checkReadingLevel, args: { text } })),
);

/** The bytes a client sees: the error flag and every content item as received. */
function bytes(outcome: Outcome): string {
  return JSON.stringify({ isError: outcome.isError, content: outcome.content });
}

async function run(session: ServerSession, calls: readonly Call[]): Promise<string[]> {
  const out: string[] = [];
  for (const call of calls) out.push(bytes(await session.callTool(call.tool, call.args)));
  return out;
}

/** Starts a new server process. A start that times out on a loaded machine is retried. */
async function startFresh(): Promise<ServerSession> {
  let lastError: unknown;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      return await startServer({ reportTiming: false });
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError;
}

describe("Property 14: Results are deterministic", () => {
  it("two calls on one server and a call on a fresh server return the same bytes", async () => {
    const session = await startFresh();
    try {
      await assertProperty(
        fc.asyncProperty(fc.array(arbCall, { minLength: 1, maxLength: 3 }), async (calls) => {
          const first = await run(session, calls);
          const second = await run(session, calls);
          expect(second).toEqual(first);

          const fresh = await startFresh();
          try {
            expect(await run(fresh, calls)).toEqual(first);
          } finally {
            await fresh.close();
          }
        }),
        { numRuns: 100 },
      );
    } finally {
      await session.close();
    }
  }, 900_000);
});
