// Feature: dropped-input-key, Property P2: an own __proto__ key inside a declared parameter is refused at any depth
// Validates: bugfix items 2.1, 2.3, 2.4, 2.6, 2.7, 2.8, 3.6, 3.10, and the item on the escaped spelling of the key
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import * as fc from "fast-check";
import { ALLOWED_LEVELS } from "@sentinel/skeleton-core";
import { STATUS, TOOL_NAMES } from "../../src/contracts/names";
import { REASONS } from "../../src/io/errors";
import { arbAbsentCalcId } from "../support/arbitraries";
import { expectedSdkText, parseInputError } from "../support/inputErrors";
import { startServer, useSessionCleanup, type Outcome, type ServerSession } from "../support/mcpClient";
import { realData } from "../support/oracle";
import { startRawServer, type RawSession } from "../support/rawSession";
import { assertProperty } from "../support/settings";
import { arbJsonValue, toolCases, validFieldsFor, validTrail, withOwnKey } from "../support/validArgs";

useSessionCleanup();

const data = realData();
const OWN_KEY = "__proto__";
const ESCAPED_KEY_JSON = "\\u005f\\u005fproto\\u005f\\u005f";
const cases = toolCases(data);
const runCase = cases.find((c) => c.tool === TOOL_NAMES.runCalculator);
if (runCase === undefined) throw new Error("no run_calculator case");
const firstEntry = data.calculators[0];
const calcId = firstEntry.dataSet.calcId;

const refusedFields = [{ reason: REASONS.unsupported, parameter: "fields" }];
const refusedTrail = [{ reason: REASONS.unsupported, parameter: "trail" }];

let session: ServerSession;
let raw: RawSession;

beforeAll(async () => {
  session = await startServer({ reportTiming: false });
  raw = await startRawServer();
}, 120_000);

afterAll(async () => {
  await session?.close();
  await raw?.close();
});

async function probeBytes(): Promise<string> {
  const outcome = await session.callTool(TOOL_NAMES.listCalculators, {});
  expect(outcome.isError).toBe(false);
  return outcome.text;
}

function expectRefused(outcome: Outcome, tool: string, lines: readonly { reason: string; parameter: string }[]): void {
  expect(outcome.isError).toBe(true);
  expect(outcome.content.every((item) => item.type === "text")).toBe(true);
  expect(outcome.text.includes(`"status"`)).toBe(false);
  expect(outcome.text).toBe(expectedSdkText(tool, lines));
  expect(parseInputError(outcome.text)?.shape).toBe("sdk");
}

// ---- trail and drill generators ----------------------------------------------

const arbStep = fc.record({ level: fc.constantFrom(...ALLOWED_LEVELS), value: fc.string({ maxLength: 12 }) });
const arbLeg = fc.array(arbStep, { minLength: 1, maxLength: 3 });
const arbTrail = fc.record({ keyword: fc.string({ maxLength: 12 }), legs: fc.array(arbLeg, { maxLength: 2 }) });
const arbDrill = fc.record(
  {
    trails: fc.array(arbTrail, { minLength: 1, maxLength: 2 }),
    movedFrom: arbTrail,
    editionNote: fc.string({ maxLength: 20 }),
  },
  { requiredKeys: ["trails"] },
);
const arbTrailLike: fc.Arbitrary<unknown> = fc.oneof(arbTrail, arbDrill);

type Path = Array<string | number>;

/** The path of every plain object inside the value, the value itself included. Arrays are walked but not listed. */
function objectPaths(value: unknown, path: Path = []): Path[] {
  if (typeof value !== "object" || value === null) return [];
  const here: Path[] = Array.isArray(value) ? [] : [path];
  const children = Array.isArray(value)
    ? value.map((child, index) => objectPaths(child, [...path, index]))
    : Object.entries(value).map(([key, child]) => objectPaths(child, [...path, key]));
  return here.concat(...children);
}

/** A copy of the value in which the object at `path` is replaced by `make(thatObject)`. */
function replaceAt(value: unknown, path: Path, make: (node: Record<string, unknown>) => Record<string, unknown>): unknown {
  if (path.length === 0) return make(value as Record<string, unknown>);
  const [head, ...rest] = path;
  if (Array.isArray(value)) return value.map((child, index) => (index === head ? replaceAt(child, rest, make) : child));
  const record = value as Record<string, unknown>;
  return Object.fromEntries(Object.entries(record).map(([key, child]) => [key, key === head ? replaceAt(child, rest, make) : child]));
}

const arbInjected = fc.oneof(arbJsonValue, fc.string({ minLength: 20_001, maxLength: 20_200 }));

const arbTrailCase = arbTrailLike.chain((trail) => {
  const paths = objectPaths(trail);
  return fc.tuple(fc.nat({ max: paths.length - 1 }), arbInjected, fc.nat({ max: 10 })).map(([pick, injected, index]) => ({
    trail: replaceAt(trail, paths[pick], (node) => withOwnKey(node, OWN_KEY, injected, index)),
  }));
});

// ---- parameters of every tool ------------------------------------------------

const arbObjectShape: fc.Arbitrary<unknown> = arbJsonValue.chain((value) =>
  fc.constantFrom<unknown>(
    withOwnKey({}, OWN_KEY, value, 0),
    { inner: withOwnKey({}, OWN_KEY, value, 0) },
    [withOwnKey({}, OWN_KEY, value, 0)],
  ),
);

const toolsWithParameters = cases.filter((c) => c.parameters.length > 0);

describe("P2: an own __proto__ key inside a declared parameter is refused at any depth", () => {
  it("T04 P2: an own `__proto__` key at any object position of a trail or drill is rejected, and a valid call before and after is byte-identical", async () => {
    await assertProperty(
      fc.asyncProperty(arbTrailCase, async (args) => {
        const before = await probeBytes();
        const outcome = await session.callTool(TOOL_NAMES.validateCodeTrail, args);
        expectRefused(outcome, TOOL_NAMES.validateCodeTrail, refusedTrail);
        expect(await probeBytes()).toBe(before);
      }),
      { numRuns: 150 },
    );
  });

  it("T05 P2: an object holding the key, given to any declared parameter of any tool, is rejected, and only that parameter is named", async () => {
    // The table of declared parameters must equal the published tool list, so a new parameter has to be covered here.
    const listed = await session.listTools();
    expect(listed.map((tool) => tool.name).sort()).toEqual(cases.map((c) => c.tool).sort());
    for (const tool of listed) {
      const properties = (tool.inputSchema as { properties?: Record<string, unknown> }).properties ?? {};
      const known = cases.find((c) => c.tool === tool.name);
      expect(Object.keys(properties).sort(), `declared parameters of ${tool.name}`).toEqual([...(known?.parameters ?? [])].sort());
    }
    const arbCall = fc
      .constantFrom(...toolsWithParameters)
      .chain((toolCase) => fc.tuple(fc.constant(toolCase), fc.constantFrom(...toolCase.parameters), arbObjectShape));
    await assertProperty(
      fc.asyncProperty(arbCall, async ([toolCase, parameter, shape]) => {
        const args = { ...toolCase.valid, [parameter]: shape };
        const outcome = await session.callTool(toolCase.tool, args);
        expect(outcome.isError).toBe(true);
        expect(outcome.text.includes(`"status"`)).toBe(false);
        const parsed = parseInputError(outcome.text);
        expect(parsed, `error text not recognised: ${outcome.text.slice(0, 200)}`).not.toBeNull();
        expect([...new Set((parsed?.lines ?? []).map((line) => line.parameter))]).toEqual([parameter]);
      }),
    );
  });

  it("T06 P2: an undeclared top-level key, including `__proto__`, is ignored by all eight tools", async () => {
    const arbCall = fc.constantFrom(...cases).chain((toolCase) =>
      fc.tuple(
        fc.constant(toolCase),
        fc.oneof(
          fc.constant(OWN_KEY),
          fc.constant("other"),
          fc.string({ minLength: 1, maxLength: 12 }).filter((key) => !toolCase.parameters.includes(key)),
        ),
        arbJsonValue,
        fc.nat({ max: 5 }),
      ),
    );
    await assertProperty(
      fc.asyncProperty(arbCall, async ([toolCase, key, value, index]) => {
        const plain = await session.callTool(toolCase.tool, toolCase.valid);
        const extra = await session.callTool(toolCase.tool, withOwnKey({ ...toolCase.valid }, key, value, index));
        expect(extra.isError).toBe(plain.isError);
        expect(extra.text).toBe(plain.text);
      }),
    );
  });

  it("T07 P2: the JSON-escaped spelling is refused like the plain one, and ignored at the top level", async () => {
    const plainFields = validFieldsFor(firstEntry);
    const fieldsJson = JSON.stringify(plainFields);
    const withEscaped = (json: string, value: string): string =>
      json === "{}" ? `{"${ESCAPED_KEY_JSON}":${value}}` : `${json.slice(0, -1)},"${ESCAPED_KEY_JSON}":${value}}`;

    const inFields = await raw.callText(TOOL_NAMES.runCalculator, `{"calcId":${JSON.stringify(calcId)},"fields":${withEscaped(fieldsJson, '""')}}`);
    expect(inFields.kind).toBe("result");
    expect(inFields.isError).toBe(true);
    expect(inFields.text).toBe(expectedSdkText(TOOL_NAMES.runCalculator, refusedFields));

    const inTrail = await raw.callText(TOOL_NAMES.validateCodeTrail, `{"trail":${withEscaped(JSON.stringify(validTrail()), "1")}}`);
    expect(inTrail.isError).toBe(true);
    expect(inTrail.text).toBe(expectedSdkText(TOOL_NAMES.validateCodeTrail, refusedTrail));

    const validJson = `{"calcId":${JSON.stringify(calcId)},"fields":${fieldsJson}`;
    const plain = await raw.callText(TOOL_NAMES.runCalculator, `${validJson}}`);
    const topLevel = await raw.callText(TOOL_NAMES.runCalculator, `${validJson},"${ESCAPED_KEY_JSON}":1}`);
    expect(plain.isError).toBe(false);
    expect(topLevel.isError).toBe(plain.isError);
    expect(topLevel.text).toBe(plain.text);
  });

  it("T08 P2: the key is refused before any lookup: an unknown `calcId` plus the key gives the input error", async () => {
    const fields = validFieldsFor(firstEntry);
    await assertProperty(
      fc.asyncProperty(arbAbsentCalcId(data), arbJsonValue, async (absent, value) => {
        const control = await session.callTool(TOOL_NAMES.runCalculator, { calcId: absent, fields });
        expect(control.isError).toBe(false);
        expect((JSON.parse(control.text) as { status: string }).status).toBe(STATUS.notInData);
        const refused = await session.callTool(TOOL_NAMES.runCalculator, {
          calcId: absent,
          fields: withOwnKey({ ...fields }, OWN_KEY, value, 0),
        });
        expectRefused(refused, TOOL_NAMES.runCalculator, refusedFields);
        expect(refused.text.includes(STATUS.notInData)).toBe(false);
      }),
    );
  });

  it("T09 P2: the key is refused whatever the size and count of the other keys and values", async () => {
    const arbValue = fc.oneof(fc.string({ maxLength: 400 }), fc.integer(), fc.boolean());
    const arbOthers = fc
      .array(fc.tuple(fc.string({ minLength: 1, maxLength: 10 }).filter((key) => key !== OWN_KEY), arbValue), { maxLength: 80 })
      .map((pairs) => Object.fromEntries(pairs) as Record<string, unknown>);
    await assertProperty(
      fc.asyncProperty(arbOthers, arbInjected, fc.nat({ max: 90 }), async (others, injected, index) => {
        const outcome = await session.callTool(TOOL_NAMES.runCalculator, {
          calcId,
          fields: withOwnKey(others, OWN_KEY, injected, index),
        });
        expectRefused(outcome, TOOL_NAMES.runCalculator, refusedFields);
      }),
    );
    // Control: the same kind of call with 51 ordinary keys and no refused key is rejected for its count alone.
    const fiftyOne = Object.fromEntries(Array.from({ length: 51 }, (_, i) => [`k${i}`, i]));
    const counted = await session.callTool(TOOL_NAMES.runCalculator, { calcId, fields: fiftyOne });
    expect(counted.text).toBe(expectedSdkText(TOOL_NAMES.runCalculator, [{ reason: REASONS.tooLong, parameter: "fields" }]));
    const both = await session.callTool(TOOL_NAMES.runCalculator, { calcId, fields: withOwnKey(fiftyOne, OWN_KEY, 1, 0) });
    expectRefused(both, TOOL_NAMES.runCalculator, refusedFields);
  });

  it("T10 P2: exact texts for the five positions (`fields`, trail, leg step, drill entry, `movedFrom`)", async () => {
    const plain = validFieldsFor(firstEntry);
    const fieldsCase = await session.callTool(TOOL_NAMES.runCalculator, {
      calcId,
      fields: withOwnKey({ ...plain }, OWN_KEY, "", Object.keys(plain).length),
    });
    expectRefused(fieldsCase, TOOL_NAMES.runCalculator, refusedFields);

    const trail = validTrail() as { keyword: string; legs: Array<Array<Record<string, unknown>>> };
    const stepWithKey = withOwnKey(trail.legs[0][0], OWN_KEY, { x: 1 }, 0);
    const positions: Record<string, unknown> = {
      trail: withOwnKey({ ...trail }, OWN_KEY, { x: 1 }, 0),
      "leg step": { ...trail, legs: [[stepWithKey]] },
      "drill entry": { trails: [withOwnKey({ ...trail }, OWN_KEY, { x: 1 }, 0)] },
      movedFrom: { trails: [trail], movedFrom: withOwnKey({ ...trail }, OWN_KEY, { x: 1 }, 0) },
    };
    for (const [label, value] of Object.entries(positions)) {
      const outcome = await session.callTool(TOOL_NAMES.validateCodeTrail, { trail: value });
      expect(outcome.isError, label).toBe(true);
      expect(outcome.text, label).toBe(expectedSdkText(TOOL_NAMES.validateCodeTrail, refusedTrail));
    }
  });
});
