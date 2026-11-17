// Feature: checked-facts-mcp, Property 1: Absent subjects return the fixed result
// Validates: Requirements 6.4, 6.6, 8.3, 9.4, 10.11, 11.6, 13.5, 15.1
import { describe, expect, it } from "vitest";
import * as fc from "fast-check";
import { TOOL_NAMES } from "../../src/contracts/names";
import { notInData } from "../../src/contracts/outputs";
import {
  arbAbsentCalcId,
  arbAbsentKey,
  arbAbsentName,
  arbCalcId,
  arbEdition,
  arbKeyVariation,
  arbNearMissName,
  arbPadding,
  arbValidFields,
} from "../support/arbitraries";
import { realData } from "../support/oracle";
import { startServer, useSessionCleanup, type ServerSession } from "../support/mcpClient";
import { assertProperty } from "../support/settings";

useSessionCleanup();

const data = realData();

/** Calls a tool and asserts the reply is exactly the fixed not-in-data result for `echo`. */
async function expectNotInData(
  session: ServerSession,
  tool: string,
  args: Record<string, unknown>,
  echo: Record<string, unknown>,
): Promise<void> {
  const outcome = await session.callTool(tool, args);
  expect(outcome.isError, outcome.text).toBe(false);
  const parsed = JSON.parse(outcome.text) as Record<string, unknown>;
  expect(parsed).toStrictEqual(JSON.parse(JSON.stringify(notInData(echo))));
  expect(Object.keys(parsed).sort()).toEqual(["input", "status"]);
}

describe("Property 1: Absent subjects return the fixed result", () => {
  it("get_checked_value: absent calculator ids, absent keys, and key variations", async () => {
    const session = await startServer({ reportTiming: false });
    try {
      const arbPair = fc.oneof(
        fc.tuple(arbAbsentCalcId(data), arbAbsentKey(data)).map(([calcId, key]) => ({ calcId, key })),
        fc.tuple(arbAbsentCalcId(data), fc.constant("")).map(([calcId, key]) => ({ calcId, key })),
        arbCalcId(data).chain((calcId) => arbAbsentKey(data).map((key) => ({ calcId, key }))),
        arbKeyVariation(data),
      );
      await assertProperty(
        fc.asyncProperty(arbPair, async ({ calcId, key }) => {
          await expectNotInData(session, TOOL_NAMES.getCheckedValue, { calcId, key }, { calcId, key });
        }),
        { numRuns: 100 },
      );
    } finally {
      await session.close();
    }
  }, 300_000);

  it("get_checked_value: an empty key returns the not-in-checked-data result", async () => {
    const session = await startServer({ reportTiming: false });
    try {
      await assertProperty(
        fc.asyncProperty(arbCalcId(data), async (calcId) => {
          await expectNotInData(session, TOOL_NAMES.getCheckedValue, { calcId, key: "" }, { calcId, key: "" });
        }),
        { numRuns: 100 },
      );
    } finally {
      await session.close();
    }
  }, 300_000);

  it("run_calculator: an absent calculator id returns the fixed result whatever the fields", async () => {
    const session = await startServer({ reportTiming: false });
    try {
      const arbFields = arbCalcId(data).chain((id) => arbValidFields(id, data));
      await assertProperty(
        fc.asyncProperty(arbAbsentCalcId(data), fc.oneof(fc.constant({}), arbFields), async (calcId, fields) => {
          await expectNotInData(session, TOOL_NAMES.runCalculator, { calcId, fields }, { calcId });
        }),
        { numRuns: 100 },
      );
    } finally {
      await session.close();
    }
  }, 300_000);

  it("validate_data_set: an absent calculator id returns the fixed result", async () => {
    const session = await startServer({ reportTiming: false });
    try {
      await assertProperty(
        fc.asyncProperty(arbAbsentCalcId(data), async (calcId) => {
          await expectNotInData(session, TOOL_NAMES.validateDataSet, { calcId }, { calcId });
        }),
        { numRuns: 100 },
      );
    } finally {
      await session.close();
    }
  }, 300_000);

  it("check_name: absent, near-miss, and padded absent names return the fixed result", async () => {
    const session = await startServer({ reportTiming: false });
    try {
      const arbName = fc.oneof(
        arbAbsentName(data),
        arbNearMissName(data),
        fc
          .tuple(arbPadding(), arbAbsentName(data), arbPadding())
          .map(([left, name, right]) => `${left}${name}${right}`),
      );
      await assertProperty(
        fc.asyncProperty(arbName, fc.option(arbEdition(data), { nil: undefined }), async (name, edition) => {
          const args = edition === undefined ? { name } : { name, edition };
          await expectNotInData(session, TOOL_NAMES.checkName, args, args);
        }),
        { numRuns: 100 },
      );
    } finally {
      await session.close();
    }
  }, 300_000);
});
