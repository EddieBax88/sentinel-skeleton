// Feature: dropped-input-key, Property P1: an own __proto__ key in fields is refused, not dropped
// Validates: bugfix items 2.1, 2.2, 2.7, 2.8, 3.1, 3.2
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import * as fc from "fast-check";
import { STATUS, TOOL_NAMES } from "../../src/contracts/names";
import { REASONS } from "../../src/io/errors";
import { arbCalcId, arbInvalidFields, arbValidFields } from "../support/arbitraries";
import { expectedSdkText, parseInputError } from "../support/inputErrors";
import { startServer, useSessionCleanup, type Outcome, type ServerSession } from "../support/mcpClient";
import { expectedCalcResult, realData } from "../support/oracle";
import { assertProperty } from "../support/settings";
import { arbJsonValue, validFieldsFor, withOwnKey } from "../support/validArgs";

useSessionCleanup();

const data = realData();
const OWN_KEY = "__proto__";
const refusedLines = [{ reason: REASONS.unsupported, parameter: "fields" }];

let session: ServerSession;

beforeAll(async () => {
  session = await startServer({ reportTiming: false });
}, 120_000);

afterAll(async () => {
  await session?.close();
});

/** A read-only call whose bytes show that a rejected call changed nothing. */
async function probeBytes(): Promise<string> {
  const outcome = await session.callTool(TOOL_NAMES.listCalculators, {});
  expect(outcome.isError).toBe(false);
  return outcome.text;
}

/** The checks every rejection of this file shares. */
function expectRefusedFields(outcome: Outcome): void {
  expect(outcome.isError).toBe(true);
  expect(outcome.content.every((item) => item.type === "text")).toBe(true);
  expect(outcome.text.includes(`"status"`)).toBe(false);
  const parsed = parseInputError(outcome.text);
  expect(parsed, `error text not recognised: ${outcome.text.slice(0, 200)}`).not.toBeNull();
  expect(parsed?.lines).toEqual(refusedLines);
  expect(outcome.text).toBe(expectedSdkText(TOOL_NAMES.runCalculator, refusedLines));
}

const arbRefusedCall = arbCalcId(data).chain((calcId) =>
  fc
    .tuple(fc.oneof(arbValidFields(calcId, data), arbInvalidFields(calcId, data)), arbJsonValue, fc.nat({ max: 60 }))
    .map(([fields, value, index]) => ({
      calcId,
      fields: withOwnKey({ ...fields }, OWN_KEY, value, index),
    })),
);

describe("P1: an own __proto__ key in fields is refused, not dropped", () => {
  it("T01 P1: an own `__proto__` key in `fields` is rejected whatever its value, the other fields, and the calculator", async () => {
    await assertProperty(
      fc.asyncProperty(arbRefusedCall, async (args) => {
        expect(Object.hasOwn(args.fields, OWN_KEY)).toBe(true);
        const before = await probeBytes();
        const outcome = await session.callTool(TOOL_NAMES.runCalculator, args);
        expectRefusedFields(outcome);
        expect(await probeBytes()).toBe(before);
      }),
      { numRuns: 150 },
    );
  });

  it("T02 P1: the bug-report example for each calculator is rejected, and the app called directly answers \"unknown field\"", async () => {
    for (const entry of data.calculators) {
      const calcId = entry.dataSet.calcId;
      const plain = validFieldsFor(entry);
      const withKey = withOwnKey({ ...plain }, OWN_KEY, "", Object.keys(plain).length);
      expect(Object.hasOwn(withKey, OWN_KEY)).toBe(true);

      // The app, called directly with the key, names the key as unknown. This is the answer the old server hid.
      const direct = expectedCalcResult(data, calcId, withKey as Record<string, string | number>) as { kind: string; field?: string };
      expect(direct.kind).toBe("invalid");
      expect(direct.field).toBe(OWN_KEY);

      const without = await session.callTool(TOOL_NAMES.runCalculator, { calcId, fields: plain });
      expect(without.isError).toBe(false);
      expect((JSON.parse(without.text) as { status: string }).status).toBe(STATUS.calculated);

      const refused = await session.callTool(TOOL_NAMES.runCalculator, { calcId, fields: withKey });
      expectRefusedFields(refused);
      expect(refused.text).not.toBe(without.text);
    }
  });

  it("T03 P1: the same call without the key returns the app's own result", async () => {
    for (const entry of data.calculators) {
      const calcId = entry.dataSet.calcId;
      const plain = validFieldsFor(entry);
      const outcome = await session.callTool(TOOL_NAMES.runCalculator, { calcId, fields: plain });
      expect(outcome.isError).toBe(false);
      const answer = JSON.parse(outcome.text) as { status: string; calcId: string; result: unknown };
      expect(answer.status).toBe(STATUS.calculated);
      expect(answer.calcId).toBe(calcId);
      expect(answer.result).toEqual(expectedCalcResult(data, calcId, plain));
    }
  });
});
