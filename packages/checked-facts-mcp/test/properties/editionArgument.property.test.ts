// Feature: checked-facts-mcp, Property 9: The edition argument filters and never assumes
// Validates: Requirements 10.8, 10.9, 10.10
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import * as fc from "fast-check";
import { TOOL_NAMES, NOT_RECORDED, SOURCE_KINDS } from "../../src/contracts/names";
import { notInData } from "../../src/contracts/outputs";
import { AMBIGUOUS_TEXT } from "../../src/io/errors";
import { buildMirror, setNamesEntries, type Mirror, type NamesEntry } from "../support/mirror";
import { dataFromRoot, oracleName, realData, storedNames, type OracleData } from "../support/oracle";
import { startServer, useSessionCleanup, type ServerSession } from "../support/mcpClient";
import { assertProperty } from "../support/settings";

useSessionCleanup();

// Every flag in the real names files is false and the older file has no entries,
// so the test runs the real server on a copy whose names files hold checked
// entries. Names and editions are read from the data, never typed here.

const real = realData();
const EDITIONS: number[] = real.namesFiles.map((file) => file.edition);

type Hit = { sourceKind: string; id: string; lookupMethod: string; edition: number | string };
type Found = { status: string; name: string; matches: Array<{ level: string; sources: Hit[] }> };

let mirror: Mirror;
let session: ServerSession;
let data: OracleData;
let queryNames: string[];

function buildEntries(pool: readonly string[]): NamesEntry[][] {
  // One list per names file, in the order of real.namesFiles.
  const [first, second, third] = pool;
  return real.namesFiles.map((file, index) => {
    const tag = `e${file.edition}`;
    const entries: NamesEntry[] = [
      // A name shared by every file and by the drills.
      { key: `shared-${tag}`, shortDescription: first, checked: true, printed: `printed ${tag}` },
      // A name that only this file holds.
      { key: `only-${tag}`, shortDescription: `${second} ${tag} only`, checked: true },
      // A name that equals a drill name and sits only in this file as well.
      { key: `drillname-${tag}`, shortDescription: third, checked: index === 0 },
      // A checked entry for a name written with inner spaces.
      { key: `inner-${tag}`, shortDescription: `${second}  ${tag}`, checked: true },
    ];
    // An ambiguous name in the last file only.
    if (index === real.namesFiles.length - 1) {
      entries.push({ key: `amb-a-${tag}`, shortDescription: `${first} ambiguous`, checked: true });
      entries.push({ key: `amb-b-${tag}`, shortDescription: `${first} ambiguous`, checked: true });
    }
    return entries;
  });
}

beforeAll(async () => {
  const pool = storedNames(real).filter((n) => n.trim() === n && n.length > 0);
  expect(pool.length).toBeGreaterThanOrEqual(3);
  mirror = buildMirror();
  const lists = buildEntries(pool);
  setNamesEntries(mirror, "names2026", lists[0]);
  setNamesEntries(mirror, "names2023", lists[1]);
  data = await dataFromRoot(mirror.root);
  session = await startServer({ command: process.execPath, args: [mirror.startPath], reportTiming: false });
  queryNames = storedNames(data);
}, 120_000);

afterAll(async () => {
  await session?.close();
  mirror?.dispose();
});

type Case = { name: string; edition: number | undefined };

const arbName: fc.Arbitrary<string> = fc.oneof(
  { weight: 6, arbitrary: fc.nat({ max: 100_000 }).map((n) => queryNames[n % queryNames.length]) },
  {
    weight: 2,
    arbitrary: fc
      .tuple(fc.nat({ max: 100_000 }), fc.constantFrom("", " ", "\t", "\n "), fc.constantFrom("", " ", "\n"))
      .map(([n, a, b]) => `${a}${queryNames[n % queryNames.length]}${b}`),
  },
  { weight: 1, arbitrary: fc.string({ minLength: 1, maxLength: 30 }).filter((s) => s.trim() !== "") },
);

const arbCase: fc.Arbitrary<Case> = fc.record({
  name: arbName,
  edition: fc.option(fc.constantFrom(...EDITIONS), { nil: undefined }),
});

async function ask(name: string, edition: number | undefined) {
  const args = edition === undefined ? { name } : { name, edition };
  return session.callTool(TOOL_NAMES.checkName, args);
}

function hitsOf(found: Found): Hit[] {
  return found.matches.flatMap((m) => m.sources);
}

describe("Property 9: The edition argument filters and never assumes", () => {
  it("the fixture holds checked names in every edition and drill names with no edition", () => {
    const hits = queryNames.flatMap((n) => {
      const answer = oracleName(data, n);
      return answer.kind === "found" ? answer.matches.flatMap((m) => m.sources) : [];
    });
    for (const edition of EDITIONS) expect(hits.some((h) => h.edition === edition)).toBe(true);
    expect(hits.some((h) => h.edition === NOT_RECORDED)).toBe(true);
  });

  it("a supplied edition keeps only hits of that edition, and an omitted one searches all and labels each hit", async () => {
    let sawFilteredDrop = false;
    await assertProperty(
      fc.asyncProperty(arbCase, async ({ name, edition }) => {
        const all = await ask(name, undefined);
        const filtered = await ask(name, edition);

        // Omitted: every source is searched, and every hit carries a marker.
        const expectedAll = oracleName(data, name);
        let allHits: Hit[] = [];
        if (expectedAll.kind === "ambiguous") {
          expect(all.isError).toBe(true);
          expect(all.text).toBe(AMBIGUOUS_TEXT);
        } else if (expectedAll.kind === "absent") {
          expect(all.isError).toBe(false);
          expect(JSON.parse(all.text)).toEqual(notInData({ name }));
        } else {
          expect(all.isError).toBe(false);
          const found = JSON.parse(all.text) as Found;
          expect(found).toEqual({ status: "found", name: expectedAll.name, matches: expectedAll.matches });
          allHits = hitsOf(found);
          for (const hit of allHits) {
            expect(hit).toHaveProperty("edition");
            if (hit.sourceKind === SOURCE_KINDS.namesFile) expect(EDITIONS).toContain(hit.edition);
            else expect(hit.edition).toBe(NOT_RECORDED);
          }
        }

        if (edition === undefined) {
          expect(filtered.text).toBe(all.text);
          return;
        }

        // Supplied: only hits of that edition, never a not recorded hit.
        const expected = oracleName(data, name, edition);
        if (expected.kind === "ambiguous") {
          expect(filtered.isError).toBe(true);
          expect(filtered.text).toBe(AMBIGUOUS_TEXT);
        } else if (expected.kind === "absent") {
          expect(filtered.isError).toBe(false);
          expect(JSON.parse(filtered.text)).toEqual(notInData({ name, edition }));
          if (allHits.length > 0) sawFilteredDrop = true;
        } else {
          expect(filtered.isError).toBe(false);
          const found = JSON.parse(filtered.text) as Found;
          expect(found).toEqual({ status: "found", name: expected.name, matches: expected.matches });
          const hits = hitsOf(found);
          expect(hits.length).toBeGreaterThan(0);
          for (const hit of hits) {
            expect(hit.edition).toBe(edition);
            expect(hit.edition).not.toBe(NOT_RECORDED);
          }
          // The filtered hits are exactly the omitted-call hits of that edition.
          if (expectedAll.kind === "found") {
            const keep = (h: Hit) => JSON.stringify([h.sourceKind, h.id, h.lookupMethod, h.edition]);
            expect(new Set(hits.map(keep))).toEqual(new Set(allHits.filter((h) => h.edition === edition).map(keep)));
          }
          if (hits.length < allHits.length) sawFilteredDrop = true;
        }
      }),
      { numRuns: 200 },
    );
    // The generator must reach cases where the edition removes something.
    expect(sawFilteredDrop).toBe(true);
  }, 600_000);
});
