// Feature: checked-facts-mcp, Property 6: check_name agrees with an independent scan
// Validates: Requirements 10 (name lookup) and 15 (property tests for name lookup)
import { afterAll, describe, expect, it } from "vitest";
import * as fc from "fast-check";
import {
  LEVEL_KEYWORD,
  NOT_APPLICABLE,
  NOT_RECORDED,
  SOURCE_KINDS,
  STATUS,
  TOOL_NAMES,
} from "../../src/contracts/names";
import { AMBIGUOUS_TEXT } from "../../src/io/errors";
import { arbPadding, supportedEditions } from "../support/arbitraries";
import { buildMirror, setNamesEntries } from "../support/mirror";
import type { Mirror, NamesEntry } from "../support/mirror";
import { dataFromRoot, nonNameStrings, oracleName, realData, storedNames, trimName } from "../support/oracle";
import type { OracleData } from "../support/oracle";
import { startServer, useSessionCleanup } from "../support/mcpClient";
import type { ServerSession } from "../support/mcpClient";
import { assertProperty } from "../support/settings";

useSessionCleanup();

type Hit = { sourceKind: string; id: string; lookupMethod: string; edition: unknown; printed?: string };
type Found = { status: string; name: string; matches: Array<{ level: string; sources: Hit[] }> };

/** Calls check_name and compares the whole answer with the independent scan. Returns the parsed answer. */
async function checkAgainstOracle(
  session: ServerSession,
  data: OracleData,
  name: string,
  edition: number | undefined,
): Promise<unknown> {
  const args = edition === undefined ? { name } : { name, edition };
  const outcome = await session.callTool(TOOL_NAMES.checkName, args);
  const expected = oracleName(data, name, edition);
  if (expected.kind === "ambiguous") {
    expect(outcome.isError).toBe(true);
    expect(outcome.text).toBe(AMBIGUOUS_TEXT);
    return undefined;
  }
  expect(outcome.isError, outcome.text).toBe(false);
  const parsed = JSON.parse(outcome.text) as Record<string, unknown>;
  if (expected.kind === "absent") {
    expect(parsed).toEqual({ status: STATUS.notInData, input: args });
    return parsed;
  }
  expect(parsed).toStrictEqual({ status: STATUS.found, name: expected.name, matches: expected.matches });
  return parsed;
}

/** Rules that hold for every hit, stated again without the oracle. */
function expectHitShape(result: Found, data: OracleData): void {
  const keywords = new Set<string>();
  for (const drill of data.drills) for (const t of drill.def.trails) keywords.add(t.keyword);
  for (const { dataSet } of data.calculators) {
    for (const t of [dataSet.trails.toc, dataSet.trails.index]) if (t !== undefined) keywords.add(t.keyword);
  }
  for (const match of result.matches) {
    for (const hit of match.sources) {
      if (hit.sourceKind === SOURCE_KINDS.namesFile) {
        expect(match.level).toBe(NOT_RECORDED);
        expect(hit.lookupMethod).toBe(NOT_APPLICABLE);
        expect(typeof hit.edition).toBe("number");
      } else {
        expect(hit.edition).toBe(NOT_RECORDED);
        expect(hit.lookupMethod).not.toBe(NOT_APPLICABLE);
        expect(hit.printed).toBeUndefined();
        expect(match.level).not.toBe(NOT_RECORDED);
      }
    }
  }
  // A name equal to a trail keyword that has a drill or calculator hit shows up at the keyword level.
  if (keywords.has(result.name)) {
    const trailHits = result.matches.some((m) => m.sources.some((h) => h.sourceKind !== SOURCE_KINDS.namesFile));
    if (trailHits) expect(result.matches.some((m) => m.level === LEVEL_KEYWORD)).toBe(true);
  }
}

describe("Property 6: check_name agrees with an independent scan (real data)", () => {
  it("stored names, padded names, and text that is not a name match the scan", async () => {
    const data = realData();
    const stored = storedNames(data, true);
    const nonNames = nonNameStrings(data).filter((s) => trimName(s) !== "" && !stored.includes(trimName(s)));
    const arbName = fc.oneof(
      ...(stored.length > 0
        ? [fc.tuple(arbPadding(), fc.constantFrom(...stored), arbPadding()).map(([l, n, r]) => `${l}${n}${r}`)]
        : []),
      ...(nonNames.length > 0 ? [fc.constantFrom(...nonNames)] : []),
    );
    const session = await startServer({ reportTiming: false });
    try {
      await assertProperty(
        fc.asyncProperty(arbName, fc.option(fc.constantFrom(...supportedEditions(data)), { nil: undefined }), async (name, edition) => {
          const answer = await checkAgainstOracle(session, data, name, edition);
          if (nonNames.includes(name)) {
            expect((answer as { status: string }).status).toBe(STATUS.notInData);
          } else if ((answer as { status?: string } | undefined)?.status === STATUS.found) {
            expectHitShape(answer as Found, data);
          }
        }),
      );
    } finally {
      await session.close();
    }
  }, 300_000);
});

describe("Property 6: check_name agrees with an independent scan (names-file mirror)", () => {
  let mirror: Mirror | undefined;
  afterAll(() => mirror?.dispose());

  /** Marks entries checked (some with printed wording), keeps names unique per file, and plants a trail name in one entry. */
  function fixtureEntries(entries: readonly NamesEntry[], plant: string | undefined, printedSeed: number): NamesEntry[] {
    const seen = new Set<string>();
    return entries.map((entry, i) => {
      const next: NamesEntry = { key: entry.key, shortDescription: entry.shortDescription, checked: true };
      if (i === 0 && plant !== undefined) next.shortDescription = plant;
      if (seen.has(next.shortDescription)) return { ...next, checked: false };
      seen.add(next.shortDescription);
      if ((i + printedSeed) % 3 === 0) next.printed = `printed ${entry.key}`;
      // Every few entries stay unchecked so the flag has an effect.
      return (i + printedSeed) % 5 === 4 ? { ...next, checked: false } : next;
    });
  }

  it("names-file hits, mixed hits, and keys that are not names match the scan", async () => {
    const real = realData();
    const trailName = real.drills.flatMap((d) => d.def.trails.map((t) => t.keyword))[0];
    mirror = buildMirror();
    setNamesEntries(mirror, "names2026", fixtureEntries(real.namesFiles[0].entries, trailName, 0));
    setNamesEntries(mirror, "names2023", fixtureEntries(real.namesFiles[1].entries, undefined, 1));
    const data = await dataFromRoot(mirror.root);

    const stored = storedNames(data, true);
    const unflagged = storedNames(data, false).filter((n) => !stored.includes(n));
    const keys = data.namesFiles.flatMap((f) => f.entries.map((e) => e.key)).filter((k) => !stored.includes(trimName(k)));
    const nonNames = nonNameStrings(data).filter((s) => trimName(s) !== "" && !stored.includes(trimName(s)));
    const hasNamesFileHit = stored.some((n) => {
      const a = oracleName(data, n);
      return a.kind === "found" && a.matches.some((m) => m.sources.some((h) => h.sourceKind === SOURCE_KINDS.namesFile));
    });
    expect(hasNamesFileHit).toBe(true);
    expect(oracleName(data, trailName).kind).toBe("found");

    const pool = [...stored, ...unflagged, ...keys, ...nonNames];
    const session = await startServer({ args: [mirror.startPath], reportTiming: false });
    try {
      await assertProperty(
        fc.asyncProperty(
          fc.tuple(arbPadding(), fc.constantFrom(...pool), arbPadding()).map(([l, n, r]) => `${l}${n}${r}`),
          fc.option(fc.constantFrom(...supportedEditions(data)), { nil: undefined }),
          async (name, edition) => {
            const answer = (await checkAgainstOracle(session, data, name, edition)) as Found | undefined;
            const bare = trimName(name);
            if (!stored.includes(bare) && answer !== undefined) expect(answer.status).toBe(STATUS.notInData);
            if (answer?.status === STATUS.found) {
              expectHitShape(answer, data);
              // A names-file hit carries the printed wording exactly when it is stored, and its id is the key.
              for (const hit of answer.matches.flatMap((m) => m.sources)) {
                if (hit.sourceKind !== SOURCE_KINDS.namesFile) continue;
                const file = data.namesFiles.find((f) => f.edition === hit.edition);
                const entry = file?.entries.find((e) => e.key === hit.id);
                expect(entry?.shortDescription).toBe(answer.name);
                expect(hit.printed).toBe(entry?.printed);
              }
            }
          },
        ),
      );
    } finally {
      await session.close();
    }
  }, 300_000);
});
