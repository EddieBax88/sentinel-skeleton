// Feature: term-pack, task 6.10: example tests through a real MCP client
// Validates: Requirements 7.1, 7.16, 7.18, 10.16, 10.17, 10.19, 10.23
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { TOOL_NAME_LIST, TOOL_NAMES } from "../src/contracts/names";
import { AMBIGUOUS_TEXT } from "../src/io/errors";
import type { PackPair } from "../src/sources";
import { buildMirror, type Mirror } from "./support/mirror";
import { startServer, useSessionCleanup, type ServerSession } from "./support/mcpClient";
import {
  injectTermPacks,
  makeAudit,
  makeEntry,
  makePack,
  makePair,
  PLACEHOLDER_LABEL,
  PLACEHOLDER_LANGUAGE,
  PLACEHOLDER_TITLE,
  PLACEHOLDER_WORDING,
} from "./support/termFixtures";

useSessionCleanup();

// Every string below is a Placeholder_String. Each scenario has its own term, so
// one server serves all of them.

const T = {
  found: "placeholder term found",
  unchecked: "placeholder term unchecked",
  hold: "placeholder term hold",
  notInBook: "placeholder term not in book",
  conflict: "placeholder term conflict",
  identical: "placeholder term identical",
  oneChar: "placeholder term one char",
  label: "placeholder term label",
  language: "placeholder term language",
  negative: "placeholder term negative",
  missing: "placeholder term missing",
} as const;

const WORDING_TWO = "placeholder wording two";
const WORDING_ONE_CHAR = "placeholder wording onf"; // one character from PLACEHOLDER_WORDING
const OTHER_LABEL = `${PLACEHOLDER_LABEL} b`;
const OTHER_LANGUAGE = "placeholder-lang-b";

// Pairs are given out of path order on purpose: "b" before "a".
function buildPairs(): PackPair[] {
  const packA = makePack([
    makeEntry(T.found),
    makeEntry(T.unchecked, { checked: false }),
    makeEntry(T.hold, { status: "hold", note: "placeholder note" }),
    makeEntry(T.notInBook, { status: "not_in_book" }),
    makeEntry(T.conflict),
    makeEntry(T.identical),
    makeEntry(T.oneChar),
    makeEntry(T.label),
    makeEntry(T.language),
    makeEntry(T.negative),
  ]);
  const packB = makePack([
    makeEntry(T.conflict, { wording: WORDING_TWO }),
    makeEntry(T.identical),
    makeEntry(T.oneChar, { wording: WORDING_ONE_CHAR }),
    makeEntry(T.negative, { status: "not_in_book" }),
  ]);
  const packC = makePack([makeEntry(T.label)], { editionLabel: OTHER_LABEL });
  const packD = makePack([makeEntry(T.language)], { language: OTHER_LANGUAGE });
  return [
    makePair("b", packB),
    makePair("a", packA),
    makePair("c", packC),
    makePair("d", packD),
  ];
}

const AUDIT = {
  a: makeAudit(buildPairs()[1]!.pack, "a"),
  b: makeAudit(buildPairs()[0]!.pack, "b"),
};

let mirror: Mirror;
let session: ServerSession;

beforeAll(async () => {
  mirror = buildMirror();
  injectTermPacks(mirror, buildPairs());
  session = await startServer({ args: [mirror.startPath], reportTiming: false });
}, 120_000);

afterAll(async () => {
  await session?.close();
  mirror?.dispose();
});

const check = (term: string) => session.callTool(TOOL_NAMES.checkTerm, { term });

type Found = {
  status: string;
  english: string;
  wording: string;
  editionLabel: string;
  sources: Array<{ path: string; title: string; readAt: string }>;
};

async function expectNotInData(term: string): Promise<void> {
  const outcome = await check(term);
  expect(outcome.isError).toBe(false);
  expect(JSON.parse(outcome.text)).toEqual({ status: "not_in_checked_data", input: { term } });
}

async function expectConflict(term: string): Promise<void> {
  const outcome = await check(term);
  expect(outcome.isError).toBe(true);
  expect(outcome.text).toBe(AMBIGUOUS_TEXT);
}

describe("check_term examples through a real client", () => {
  it("found: returns the wording, the label, and one source with its Read_At", async () => {
    const outcome = await check(T.found);
    expect(outcome.isError).toBe(false);
    const result = JSON.parse(outcome.text) as Found;
    expect(Object.keys(result).sort()).toEqual(["editionLabel", "english", "sources", "status", "wording"]);
    expect(result.status).toBe("found");
    expect(result.english).toBe(T.found);
    expect(result.wording).toBe(PLACEHOLDER_WORDING);
    expect(result.editionLabel).toBe(PLACEHOLDER_LABEL);
    const record = AUDIT.a.find((r) => r.english === T.found)!;
    expect(result.sources).toEqual([
      { path: "fixture/placeholder-a.pack.ts", title: PLACEHOLDER_TITLE, readAt: record.readAt },
    ]);
  });

  it("a term the packs do not hold returns the not-in-checked-data result", async () => {
    await expectNotInData(T.missing);
  });

  it("unchecked: an unchecked entry gives the not-in-checked-data result", async () => {
    await expectNotInData(T.unchecked);
  });

  it('"hold": a hold entry gives the not-in-checked-data result', async () => {
    await expectNotInData(T.hold);
  });

  it('"not_in_book": a not_in_book entry gives the not-in-checked-data result', async () => {
    await expectNotInData(T.notInBook);
  });

  it("two entries with different wording return the ambiguity error", async () => {
    await expectConflict(T.conflict);
  });

  it("identical wording in two packs returns both sources in path order", async () => {
    const outcome = await check(T.identical);
    expect(outcome.isError).toBe(false);
    const result = JSON.parse(outcome.text) as Found;
    expect(result.wording).toBe(PLACEHOLDER_WORDING);
    const readAtA = AUDIT.a.find((r) => r.english === T.identical)!.readAt;
    const readAtB = AUDIT.b.find((r) => r.english === T.identical)!.readAt;
    expect(result.sources).toEqual([
      { path: "fixture/placeholder-a.pack.ts", title: PLACEHOLDER_TITLE, readAt: readAtA },
      { path: "fixture/placeholder-b.pack.ts", title: PLACEHOLDER_TITLE, readAt: readAtB },
    ]);
  });

  it("wording that differs by one character returns the ambiguity error", async () => {
    await expectConflict(T.oneChar);
  });

  it("the same wording under two different labels returns the ambiguity error", async () => {
    await expectConflict(T.label);
  });

  it("the same wording under two different languages returns the ambiguity error", async () => {
    await expectConflict(T.language);
  });

  it("a found entry beside a not_in_book entry returns the ambiguity error", async () => {
    await expectConflict(T.negative);
  });
});

describe("tool list and Read_At boundaries", () => {
  it("lists exactly eight tool names", async () => {
    const names = (await session.listTools()).map((t) => t.name);
    expect(names).toHaveLength(8);
    expect([...names].sort()).toEqual([...TOOL_NAME_LIST].sort());
  });

  it("the Audit_Result holds the Edition_Label and a Read_At", async () => {
    const result = JSON.parse((await check(T.found)).text) as Found;
    expect(result.editionLabel).toBe(PLACEHOLDER_LABEL);
    expect(result.sources[0]!.readAt).toMatch(/^placeholder read-at /);
  });

  it("no other tool result holds a Read_At", async () => {
    const outcomes = [
      await session.callTool(TOOL_NAMES.listCalculators, {}),
      await session.callTool(TOOL_NAMES.getCheckedValue, { calcId: "placeholder-calc", key: "placeholder-key" }),
      await session.callTool(TOOL_NAMES.runCalculator, { calcId: "placeholder-calc", fields: {} }),
      await session.callTool(TOOL_NAMES.checkName, { name: T.found }),
      await session.callTool(TOOL_NAMES.validateDataSet, {}),
      await session.callTool(TOOL_NAMES.checkReadingLevel, { text: "Placeholder text for a check." }),
      await check(T.missing),
      await check(T.hold),
      await check(T.conflict),
    ];
    for (const outcome of outcomes) {
      expect(outcome.text).not.toMatch(/read-?at/i);
    }
  });

  it("the check_term name, description, and schema hold no NEC number, heading, or Index word", async () => {
    const tool = (await session.listTools()).find((t) => t.name === TOOL_NAMES.checkTerm)!;
    const text = JSON.stringify({ name: tool.name, description: tool.description, schema: tool.inputSchema });
    // A section number made of digits around a dot, or an Article or Table citation.
    expect(text).not.toMatch(/\b\d{1,3}\.\d+/);
    expect(text).not.toMatch(/\b(Article|Chapter|Table|Section|Part|Index|Keyword|Annex)\b/i);
  });
});
