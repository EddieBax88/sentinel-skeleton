// Feature: checked-facts-mcp, Property 8: Name matching is exact after trimming
// Validates: Requirements 10.5
import { afterAll, describe, expect, it } from "vitest";
import * as fc from "fast-check";
import { STATUS, TOOL_NAMES } from "../../src/contracts/names";
import { notInData } from "../../src/contracts/outputs";
import { arbPadding } from "../support/arbitraries";
import { buildMirror, setNamesEntries, type Mirror, type NamesEntry } from "../support/mirror";
import { startServer, useSessionCleanup, type ServerSession } from "../support/mcpClient";
import { dataFromRoot, oracleName, realData, storedNames, trimName, type OracleData } from "../support/oracle";
import { assertProperty } from "../support/settings";

useSessionCleanup();

const mirrors: Mirror[] = [];
afterAll(() => {
  for (const m of mirrors) m.dispose();
});

/** Calls check_name and returns the parsed reply. */
async function ask(session: ServerSession, name: string): Promise<unknown> {
  const outcome = await session.callTool(TOOL_NAMES.checkName, { name });
  expect(outcome.isError, outcome.text).toBe(false);
  return JSON.parse(outcome.text);
}

const SWAPPED = (s: string): string =>
  [...s].map((c) => (c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase())).join("");

const INNER_SPACES = [" ", "\t", "\u00a0", "\u3000"];

/** Strings that differ from a stored name by case, or by inner white space. */
function arbVariant(stored: readonly string[]): fc.Arbitrary<{ base: string; variant: string }> {
  return fc.constantFrom(...stored).chain((base) => {
    const inner = fc
      .tuple(fc.integer({ min: 1, max: Math.max(1, base.length - 1) }), fc.constantFrom(...INNER_SPACES))
      .map(([i, space]) => `${base.slice(0, i)}${space}${base.slice(i)}`);
    const variants: Array<fc.Arbitrary<string>> = [
      fc.constant(base.toUpperCase()),
      fc.constant(base.toLowerCase()),
      fc.constant(SWAPPED(base)),
      inner,
    ];
    if (/\s/u.test(base)) {
      variants.push(fc.constant(base.replace(/\s+/gu, "")));
      variants.push(fc.constant(base.replace(/\s/u, "")));
      variants.push(fc.constant(base.replace(/ /gu, "  ")));
    }
    return fc.oneof(...variants).map((variant) => ({ base, variant }));
  });
}

/** Both claims of the property, checked on a running server and the data it was started on. */
async function checkProperty(session: ServerSession, data: OracleData): Promise<void> {
  const stored = storedNames(data, true);
  expect(stored.length).toBeGreaterThan(0);
  const storedSet = new Set(stored);

  await assertProperty(
    fc.asyncProperty(fc.constantFrom(...stored), arbPadding(), arbPadding(), async (name, left, right) => {
      const plain = await ask(session, name);
      const padded = await ask(session, `${left}${name}${right}`);
      expect(padded).toStrictEqual(plain);
      expect((plain as { status: string }).status).toBe(STATUS.found);
    }),
    { numRuns: 100 },
  );

  await assertProperty(
    fc.asyncProperty(arbVariant(stored), arbPadding(), async ({ variant }, pad) => {
      const supplied = `${pad}${variant}${pad}`;
      const reply = await ask(session, supplied);
      const trimmed = trimName(supplied);
      if (storedSet.has(trimmed)) {
        // The changed string is itself a stored name, so it is answered as one.
        expect(reply).toStrictEqual(JSON.parse(JSON.stringify(oracleExpected(data, supplied))));
      } else {
        expect(reply).toStrictEqual(JSON.parse(JSON.stringify(notInData({ name: supplied }))));
      }
    }),
    { numRuns: 100 },
  );
}

function oracleExpected(data: OracleData, supplied: string): unknown {
  const answer = oracleName(data, supplied);
  if (answer.kind !== "found") throw new Error(`oracle gave ${answer.kind} for a stored name`);
  return { status: STATUS.found, name: answer.name, matches: answer.matches };
}

describe("Property 8: Name matching is exact after trimming", () => {
  it("names found with the real data (drills and calculator trails)", async () => {
    const session = await startServer({ reportTiming: false });
    try {
      await checkProperty(session, realData());
    } finally {
      await session.close();
    }
  }, 300_000);

  it("names-file entries, on a copy where the entries carry a checked flag", async () => {
    const mirror = buildMirror();
    mirrors.push(mirror);
    const real = realData().namesFiles.find((f) => f.edition === 2026);
    if (real === undefined) throw new Error("the 2026 names file is missing");
    const extra: NamesEntry[] = [
      { key: "fixture-mixed-case", shortDescription: "Mixed Case Heading", checked: true },
      { key: "fixture-inner-spaces", shortDescription: "two words and more", checked: true },
      { key: "fixture-single", shortDescription: "Single", checked: true },
    ];
    const entries: NamesEntry[] = [
      ...real.entries.map((e) => ({ key: e.key, shortDescription: e.shortDescription, checked: true })),
      ...extra,
    ];
    setNamesEntries(mirror, "names2026", entries);

    const data = await dataFromRoot(mirror.root);
    const stored = new Set(storedNames(data, true));
    for (const e of extra) expect(stored.has(e.shortDescription)).toBe(true);

    const session = await startServer({ args: [mirror.startPath], reportTiming: false });
    try {
      await checkProperty(session, data);
    } finally {
      await session.close();
    }
  }, 300_000);
});
