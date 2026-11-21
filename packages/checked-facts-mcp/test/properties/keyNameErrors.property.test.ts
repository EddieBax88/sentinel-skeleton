// Feature: dropped-input-key, Property P6: a key name that breaks a key rule never reaches the error text
// Validates: bugfix items 2.9, 2.10, 2.11, 2.12, 3.2, 3.3, 3.16
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import * as fc from "fast-check";
import { STATUS, TOOL_NAMES } from "../../src/contracts/names";
import { REASONS } from "../../src/io/errors";
import { arbCalcId, arbValidFields } from "../support/arbitraries";
import { expectedSdkText, parseInputError, type InputErrorLine } from "../support/inputErrors";
import { startServer, useSessionCleanup, type ServerSession } from "../support/mcpClient";
import { expectedCalcResult, realData } from "../support/oracle";
import { assertProperty } from "../support/settings";
import { arbJsonValue, validFieldsFor, withOwnKey } from "../support/validArgs";

useSessionCleanup();

const data = realData();
const OWN_KEY = "__proto__";
const MAX_KEY = 64;
const firstEntry = data.calculators[0];
const calcId = firstEntry.dataSet.calcId;
const valid = validFieldsFor(firstEntry);

const tooLongAtFields: InputErrorLine[] = [{ reason: REASONS.tooLong, parameter: "fields" }];
const emptyAtFields: InputErrorLine[] = [{ reason: REASONS.empty, parameter: "fields" }];

let session: ServerSession;

beforeAll(async () => {
  session = await startServer({ reportTiming: false });
}, 120_000);

afterAll(async () => {
  await session?.close();
});

/** Characters that include a newline, dots, spaces, and the letters of the words of an error line. */
const arbKeyUnit = fc.constantFrom("Q", "7", "\n", ".", " ", "_", "-", "a", "t", "f", "i");
const arbLongKey = fc.string({ unit: arbKeyUnit, minLength: MAX_KEY + 1, maxLength: 3000 });
const arbSmallLongKey = fc.string({ unit: arbKeyUnit, minLength: MAX_KEY + 1, maxLength: 200 });
const arbOrdinaryKey = fc.string({ minLength: 1, maxLength: 10 }).filter((key) => key !== OWN_KEY);

async function call(args: Record<string, unknown>) {
  return session.callTool(TOOL_NAMES.runCalculator, args);
}

describe("P6: a key name that breaks a key rule never reaches the error text", () => {
  it("T11 P6: a `fields` key over 64 characters gives exactly `too long at fields`", async () => {
    await assertProperty(
      fc.asyncProperty(arbCalcId(data), arbLongKey, arbJsonValue, fc.boolean(), fc.nat({ max: 10 }), async (id, key, value, withOthers, index) => {
        const others = withOthers ? { ...valid } : {};
        const outcome = await call({ calcId: id, fields: withOwnKey(others, key, value, index) });
        expect(outcome.isError).toBe(true);
        expect(outcome.content.every((item) => item.type === "text")).toBe(true);
        expect(outcome.text).toBe(expectedSdkText(TOOL_NAMES.runCalculator, tooLongAtFields));
      }),
      { numRuns: 150 },
    );
  });

  it("T12 P6: an empty `fields` key gives exactly `empty at fields`", async () => {
    await assertProperty(
      fc.asyncProperty(arbCalcId(data), arbJsonValue, fc.nat({ max: 10 }), async (id, value, index) => {
        const outcome = await call({ calcId: id, fields: withOwnKey({ ...valid }, "", value, index) });
        expect(outcome.isError).toBe(true);
        expect(outcome.text).toBe(expectedSdkText(TOOL_NAMES.runCalculator, emptyAtFields));
      }),
    );
  });

  it("T13 P6: the no-seed examples (65 letters, 5000 letters, empty, a key with a newline) give the exact texts", async () => {
    const examples: Array<{ label: string; key: string; expected: InputErrorLine[] }> = [
      { label: "65 letters", key: "b".repeat(65), expected: tooLongAtFields },
      { label: "5000 letters", key: "b".repeat(5000), expected: tooLongAtFields },
      { label: "empty", key: "", expected: emptyAtFields },
      { label: "a key with a newline", key: `${"K".repeat(30)}\nINJECTED line ${"K".repeat(40)}`, expected: tooLongAtFields },
    ];
    for (const example of examples) {
      const outcome = await call({ calcId, fields: { [example.key]: 1 } });
      expect(outcome.isError, example.label).toBe(true);
      expect(outcome.text, example.label).toBe(expectedSdkText(TOOL_NAMES.runCalculator, example.expected));
      expect(outcome.text.includes("INJECTED"), example.label).toBe(false);
    }
  });

  it("T14 P6: mixtures of bad keys, bad values, and a bad `calcId` give the exact expected lines", async () => {
    const arbAnyKey = fc.oneof(arbOrdinaryKey, arbSmallLongKey, fc.constant(""), fc.constant(OWN_KEY));
    const arbPair = fc.tuple(arbAnyKey, fc.oneof(fc.integer(), fc.boolean(), fc.constant(null)));
    await assertProperty(
      fc.asyncProperty(fc.array(arbPair, { minLength: 1, maxLength: 5 }), fc.boolean(), arbCalcId(data), async (pairs, badCalcId, goodId) => {
        let fields = Object.fromEntries(pairs) as Record<string, unknown>;
        const keys = Object.keys(fields);
        const hasEmpty = keys.includes("");
        const hasLong = keys.some((key) => key.length > MAX_KEY);
        const hasRefused = keys.includes(OWN_KEY);
        // Value errors are reported only while no key rule is broken, so values are made valid when none is.
        if (!hasEmpty && !hasLong && !hasRefused) {
          fields = Object.fromEntries(keys.map((key) => [key, 1]));
        }
        const lines: InputErrorLine[] = [];
        if (badCalcId) lines.push({ reason: REASONS.tooLong, parameter: "calcId" });
        if (hasEmpty) lines.push({ reason: REASONS.empty, parameter: "fields" });
        if (hasLong) lines.push({ reason: REASONS.tooLong, parameter: "fields" });
        if (hasRefused) lines.push({ reason: REASONS.unsupported, parameter: "fields" });
        const outcome = await call({ calcId: badCalcId ? "Q".repeat(65) : goodId, fields });
        if (lines.length === 0) {
          expect(parseInputError(outcome.text)).toBeNull();
          return;
        }
        expect(outcome.isError).toBe(true);
        expect(outcome.text).toBe(expectedSdkText(TOOL_NAMES.runCalculator, lines));
      }),
      { numRuns: 150 },
    );
  });

  it("T15 P7: keys of 1 to 64 characters, other than `__proto__`, reach the app", async () => {
    const arbEdgeKey = fc.constantFrom(1, MAX_KEY - 1, MAX_KEY).chain((length) =>
      fc.string({ unit: fc.constantFrom("Q", "7", ".", "x"), minLength: length, maxLength: length }),
    );
    const arbKey = fc.oneof(fc.string({ minLength: 1, maxLength: MAX_KEY }), arbEdgeKey).filter((key) => key !== OWN_KEY);
    const arbCase = arbCalcId(data).chain((id) =>
      fc
        .tuple(arbValidFields(id, data), arbKey, fc.oneof(fc.string({ maxLength: 10 }), fc.integer()))
        .map(([fields, key, value]) => ({ calcId: id, fields: { ...fields, [key]: value } as Record<string, string | number> })),
    );
    await assertProperty(
      fc.asyncProperty(arbCase, async (args) => {
        const outcome = await call(args);
        expect(outcome.isError).toBe(false);
        const answer = JSON.parse(outcome.text) as { status: string; calcId: string; result: unknown };
        expect(answer.status).toBe(STATUS.calculated);
        expect(answer.calcId).toBe(args.calcId);
        expect(answer.result).toEqual(expectedCalcResult(data, args.calcId, args.fields));
      }),
    );
  });
});
