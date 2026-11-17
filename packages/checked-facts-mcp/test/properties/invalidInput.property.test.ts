// Feature: checked-facts-mcp, Property 13: Invalid input is rejected naming the field
// Validates: input checks of the lookup, calculator, name, trail, data-set, and reading-level tools
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import * as fc from "fast-check";
import { BOUNDS } from "../../src/contracts/inputs";
import { TARGET_DRILLS, TOOL_NAMES } from "../../src/contracts/names";
import { arbCalcId } from "../support/arbitraries";
import { realData } from "../support/oracle";
import { startServer, useSessionCleanup, type Outcome, type ServerSession } from "../support/mcpClient";
import { assertProperty } from "../support/settings";

useSessionCleanup();

// Every case builds arguments for one tool, breaks one or more named fields,
// and keeps the other fields valid. The call goes through the real client to
// the real server. The text must name exactly the broken fields, hold none of
// the broken values, and not be a result value. A valid call made before and
// after the invalid one must return the same bytes.

type Args = Record<string, unknown>;
type Bad = { value: unknown; omit?: boolean; secret?: string };
type FieldSpec = { valid: fc.Arbitrary<unknown>; bad: fc.Arbitrary<Bad> };
type Case = { tool: string; args: Args; named: string[]; secrets: string[]; skipEcho: boolean };

const real = realData();
const EDITIONS: number[] = real.namesFiles.map((file) => file.edition);

let session: ServerSession;

beforeAll(async () => {
  session = await startServer({ reportTiming: false });
}, 120_000);

afterAll(async () => {
  await session?.close();
});

// ---- Value generators ------------------------------------------------------

const arbShortText = fc.string({ minLength: 1, maxLength: 20 }).filter((s) => s.trim() !== "");
const arbBlank = fc.array(fc.constantFrom(" ", "\t", "\n", "\u00a0"), { minLength: 0, maxLength: 8 }).map((a) => a.join(""));
const arbWrongType: fc.Arbitrary<unknown> = fc.oneof(
  fc.integer(),
  fc.boolean(),
  fc.constant(null),
  fc.array(fc.integer(), { maxLength: 3 }),
  fc.constant({}),
);
const arbExtra = fc.nat({ max: 40 });
const arbLetter = fc.constantFrom("a", "b", "c", "q", "z");
const arbAstral = fc.constantFrom("\u{1d4d0}", "\u{1f47b}", "\u{1f383}");

/** A single word of one letter, repeated, so nothing in it looks like a field name. */
function repeated(unit: string, count: number): string {
  return unit.repeat(count);
}

const MISSING: Bad = { value: undefined, omit: true };
const arbMissing: fc.Arbitrary<Bad> = fc.constant(MISSING);
const arbBadType: fc.Arbitrary<Bad> = arbWrongType.map((value) => ({ value }));

// ---- Per-field specs -------------------------------------------------------

const calcIdSpec: FieldSpec = {
  valid: arbCalcId(real),
  bad: fc.oneof(
    arbMissing,
    arbBadType,
    fc.constant<Bad>({ value: "" }),
    fc.tuple(arbLetter, arbExtra).map(([c, n]): Bad => {
      const value = repeated(c, BOUNDS.calcIdLength + 1 + n);
      return { value, secret: value };
    }),
  ),
};

const keySpec: FieldSpec = {
  valid: fc.oneof(fc.constant(""), arbShortText),
  bad: fc.oneof(
    arbMissing,
    arbBadType,
    fc.tuple(arbLetter, arbExtra).map(([c, n]): Bad => {
      const value = repeated(c, BOUNDS.keyLength + 1 + n);
      return { value, secret: value };
    }),
  ),
};

const arbFieldValue = fc.oneof(
  fc.double({ noNaN: true, noDefaultInfinity: true }),
  fc.string({ maxLength: BOUNDS.fieldStringLength }),
);

const fieldsSpec: FieldSpec = {
  valid: fc.dictionary(fc.string({ minLength: 1, maxLength: 12 }).filter((s) => s !== "__proto__"), arbFieldValue, {
    maxKeys: 6,
  }),
  bad: fc.oneof(
    arbMissing,
    // Not an object.
    fc.oneof(fc.integer(), fc.boolean(), fc.constant(null), arbShortText).map((value): Bad => ({ value })),
    // A key name over the bound. The error names the field object.
    fc.tuple(arbLetter, arbExtra).map(([c, n]): Bad => ({
      value: { [repeated(c, BOUNDS.fieldKeyLength + 1 + n)]: 1 },
    })),
    // More keys than the bound.
    arbExtra.map((n): Bad => ({
      value: Object.fromEntries(Array.from({ length: BOUNDS.fieldKeys + 1 + n }, (_, i) => [`k${i}`, i])),
    })),
    // A string value over the bound.
    fc.tuple(arbLetter, arbExtra).map(([c, n]): Bad => {
      const value = repeated(c, BOUNDS.fieldStringLength + 1 + n);
      return { value: { field: value }, secret: value };
    }),
    // A value that is neither a string nor a number.
    arbWrongType.filter((v) => typeof v !== "number" && typeof v !== "string").map((v): Bad => ({ value: { field: v } })),
  ),
};

const nameSpec: FieldSpec = {
  valid: arbShortText,
  bad: fc.oneof(
    arbMissing,
    arbBadType,
    arbBlank.map((value): Bad => ({ value })),
    fc.tuple(arbLetter, arbExtra).map(([c, n]): Bad => {
      const value = repeated(c, BOUNDS.nameCodePoints + 1 + n);
      return { value, secret: value };
    }),
    // Over the bound in code points, with every code point outside the basic plane.
    fc.tuple(arbAstral, arbExtra).map(([c, n]): Bad => {
      const value = repeated(c, BOUNDS.nameCodePoints + 1 + n);
      return { value, secret: value };
    }),
  ),
};

const editionSpec: FieldSpec = {
  // An omitted edition is valid.
  valid: fc.constantFrom(...EDITIONS, undefined),
  bad: fc.oneof(
    fc.string({ maxLength: 8 }).map((value): Bad => ({ value })),
    fc.constantFrom(...EDITIONS).map((e): Bad => ({ value: String(e) })),
    fc.constant<Bad>({ value: null }),
    fc
      .oneof(fc.integer(), fc.double({ noNaN: true, noDefaultInfinity: true }))
      .filter((n) => !EDITIONS.includes(n))
      .map((value): Bad => ({ value })),
  ),
};

const trailSpec: FieldSpec = {
  valid: fc.constant({ keyword: "k", legs: [[{ level: "index", value: "v" }]] }),
  bad: fc.oneof(
    arbMissing,
    fc.oneof(fc.integer(), fc.boolean(), fc.constant(null), arbShortText, fc.array(fc.integer(), { maxLength: 3 })).map(
      (value): Bad => ({ value }),
    ),
    // A trail object whose serialized form is over the bound.
    fc.tuple(arbLetter, arbExtra).map(([c, n]): Bad => {
      const big = repeated(c, BOUNDS.trailJsonLength + n);
      return { value: { keyword: "k", legs: [[{ level: "index", value: big }]] }, secret: big };
    }),
    // An object that is not a trail or a drill.
    fc.constant<Bad>({ value: {} }),
  ),
};

const textSpec: FieldSpec = {
  valid: fc.string({ minLength: 1, maxLength: 60 }).filter((s) => s.trim() !== ""),
  bad: fc.oneof(
    arbMissing,
    arbBadType,
    arbBlank.map((value): Bad => ({ value })),
    fc.tuple(arbLetter, arbExtra).map(([c, n]): Bad => {
      const value = repeated(c, BOUNDS.textLength + 1 + n);
      return { value, secret: value };
    }),
  ),
};

const SPECS: Array<{ tool: string; fields: Record<string, FieldSpec> }> = [
  { tool: TOOL_NAMES.getCheckedValue, fields: { calcId: calcIdSpec, key: keySpec } },
  { tool: TOOL_NAMES.runCalculator, fields: { calcId: calcIdSpec, fields: fieldsSpec } },
  { tool: TOOL_NAMES.checkName, fields: { name: nameSpec, edition: editionSpec } },
  { tool: TOOL_NAMES.validateCodeTrail, fields: { trail: trailSpec } },
  { tool: TOOL_NAMES.checkReadingLevel, fields: { text: textSpec } },
];

// ---- Case generators -------------------------------------------------------

function arbFieldCase(spec: { tool: string; fields: Record<string, FieldSpec> }): fc.Arbitrary<Case> {
  const names = Object.keys(spec.fields);
  return fc.subarray(names, { minLength: 1 }).chain((broken) =>
    fc
      .tuple(...names.map((n) => (broken.includes(n) ? spec.fields[n].bad : spec.fields[n].valid.map((value): Bad => ({ value })))))
      .map((bads) => {
        const args: Args = {};
        const secrets: string[] = [];
        names.forEach((n, i) => {
          const entry = bads[i];
          if (entry.omit !== true && entry.value !== undefined) args[n] = entry.value;
          if (broken.includes(n) && entry.secret !== undefined) secrets.push(entry.secret);
        });
        return { tool: spec.tool, args, named: [...broken], secrets, skipEcho: false };
      }),
  );
}

// validate_data_set: both fields, neither, a target other than the drills target, an empty or mistyped id.
const arbDataSetCase: fc.Arbitrary<Case> = fc.oneof(
  arbCalcId(real).map((calcId): Case => ({
    tool: TOOL_NAMES.validateDataSet,
    args: { calcId, target: TARGET_DRILLS },
    named: ["calcId", "target"],
    secrets: [],
    skipEcho: false,
  })),
  fc.constant<Case>({ tool: TOOL_NAMES.validateDataSet, args: {}, named: ["calcId", "target"], secrets: [], skipEcho: false }),
  fc
    .oneof(arbShortText, fc.integer(), fc.boolean(), fc.constant(null))
    .filter((t) => t !== TARGET_DRILLS)
    .map((target): Case => ({
      tool: TOOL_NAMES.validateDataSet,
      args: { target },
      named: ["target"],
      secrets: [],
      skipEcho: false,
    })),
  fc.oneof(fc.constant(""), fc.integer(), fc.boolean(), fc.constant(null)).map((calcId): Case => ({
    tool: TOOL_NAMES.validateDataSet,
    args: { calcId },
    named: ["calcId"],
    secrets: [],
    skipEcho: false,
  })),
  fc.tuple(arbCalcId(real), fc.oneof(arbShortText, fc.integer(), fc.constant(null))).map(([calcId, target]): Case => ({
    tool: TOOL_NAMES.validateDataSet,
    args: { calcId, target },
    named: target === TARGET_DRILLS ? ["calcId", "target"] : ["target"],
    secrets: [],
    skipEcho: false,
  })),
);

const arbInvalidCase: fc.Arbitrary<Case> = fc.oneof(
  ...SPECS.map((spec) => arbFieldCase(spec)),
  arbDataSetCase,
);

// ---- Checks ----------------------------------------------------------------

const SDK_PREFIX = /^(?:MCP error -?\d+: )?Input validation error: Invalid arguments for tool [a-z_]+: /;
const TEMPLATE_PREFIX = "input error: ";

/** The field names an error text names, read from either error shape. Null when the text is neither. */
function namedFields(text: string): string[] | null {
  if (text.startsWith(TEMPLATE_PREFIX)) {
    const out: string[] = [];
    for (const clause of text.slice(TEMPLATE_PREFIX.length).split("; ")) {
      const m = /^field ([A-Za-z]+): /.exec(clause);
      if (m === null) return null;
      out.push(m[1]);
    }
    return out;
  }
  const prefix = SDK_PREFIX.exec(text);
  if (prefix === null) return null;
  const out: string[] = [];
  for (const line of text.slice(prefix[0].length).split("\n")) {
    const at = line.lastIndexOf(" at ");
    if (at < 0) return null;
    out.push(line.slice(at + 4).split(".")[0]);
  }
  return out;
}

function sortedUnique(list: readonly string[]): string[] {
  return [...new Set(list)].sort();
}

async function probeCall(which: number, calcId: string): Promise<Outcome> {
  switch (which % 4) {
    case 0:
      return session.callTool(TOOL_NAMES.listCalculators, {});
    case 1:
      return session.callTool(TOOL_NAMES.getCheckedValue, { calcId, key: "" });
    case 2:
      return session.callTool(TOOL_NAMES.checkReadingLevel, { text: "A short plain sentence." });
    default:
      return session.callTool(TOOL_NAMES.validateCodeTrail, { trail: { keyword: "k", legs: [[{ level: "index", value: "v" }]] } });
  }
}

function assertRejected(c: Case, outcome: Outcome): void {
  expect(outcome.isError).toBe(true);
  const named = namedFields(outcome.text);
  expect(named, `error text not recognised: ${outcome.text.slice(0, 200)}`).not.toBeNull();
  expect(sortedUnique(named ?? [])).toEqual(sortedUnique(c.named));
  // No data value is held and no result value is returned.
  for (const secret of c.secrets) expect(outcome.text.includes(secret)).toBe(false);
  expect(outcome.text.trimStart().startsWith("{")).toBe(false);
  expect(outcome.content.every((item) => item.type === "text")).toBe(true);
}

describe("Property 13: Invalid input is rejected naming the field", () => {
  it("a violating call returns an error that names every broken field, and the next valid call is unchanged", async () => {
    const firstCalc = real.calculators[0].dataSet.calcId;
    await assertProperty(
      fc.asyncProperty(arbInvalidCase, fc.nat({ max: 3 }), async (c, which) => {
        const before = await probeCall(which, firstCalc);
        expect(before.isError).toBe(false);
        const rejected = await session.callTool(c.tool, c.args);
        assertRejected(c, rejected);
        const after = await probeCall(which, firstCalc);
        expect(after.isError).toBe(false);
        expect(after.text).toBe(before.text);
      }),
      { numRuns: 150 },
    );
  }, 600_000);

  it("an empty key and an omitted edition are not violations", async () => {
    const calcId = real.calculators[0].dataSet.calcId;
    const emptyKey = await session.callTool(TOOL_NAMES.getCheckedValue, { calcId, key: "" });
    expect(emptyKey.isError).toBe(false);
    expect(JSON.parse(emptyKey.text)).toHaveProperty("status");

    await assertProperty(
      fc.asyncProperty(arbShortText, async (name) => {
        const omitted = await session.callTool(TOOL_NAMES.checkName, { name });
        expect(namedFields(omitted.text)).toBeNull();
      }),
      { numRuns: 100 },
    );
  }, 300_000);
});
