// Feature: checked-facts-mcp, Property 7: check_name results are ordered and deduplicated
// Validates: Requirements 10 criteria 2, 3, 6, 7 and 22 of the check_name tool
import { describe, expect, it } from "vitest";
import * as fc from "fast-check";
import { ALLOWED_LEVELS } from "@sentinel/skeleton-core";
import type { CodeTrail } from "@sentinel/skeleton-core";
import { METHOD_LABELS } from "../../../../midnight-code-hunt/src/model/methods";
import { LEVEL_KEYWORD, NOT_APPLICABLE, NOT_RECORDED, SOURCE_KINDS, STATUS, TOOL_NAMES } from "../../src/contracts/names";
import { dataFromRoot, oracleName, realData, storedNames } from "../support/oracle";
import type { NameAnswer, OracleData } from "../support/oracle";
import { arbPadding, supportedEditions } from "../support/arbitraries";
import { buildMirror, setNamesEntries } from "../support/mirror";
import type { Mirror, NamesEntry } from "../support/mirror";
import { startServer, useSessionCleanup } from "../support/mcpClient";
import type { ServerSession } from "../support/mcpClient";
import { assertProperty } from "../support/settings";

useSessionCleanup();

type Hit = { sourceKind: string; id: string; lookupMethod: string; edition: number | string; printed?: string };
type Found = { status: string; name: string; matches: Array<{ level: string; sources: Hit[] }> };

const LEVEL_SEQUENCE: readonly string[] = [LEVEL_KEYWORD, ...ALLOWED_LEVELS, NOT_RECORDED];
const KIND_SEQUENCE: readonly string[] = [SOURCE_KINDS.drill, SOURCE_KINDS.calculator, SOURCE_KINDS.namesFile];
const METHOD_SEQUENCE: readonly string[] = [METHOD_LABELS.index, METHOD_LABELS.toc, NOT_APPLICABLE];

function lessOrEqualUnits(a: string, b: string): boolean {
  return a <= b;
}

/** The order rules and the no-repeat rule, written without the oracle. */
function checkShape(result: Found): void {
  expect(result.status).toBe(STATUS.found);
  const levels = result.matches.map((m) => LEVEL_SEQUENCE.indexOf(m.level));
  expect(levels.every((n) => n >= 0)).toBe(true);
  // Strictly increasing: fixed sequence, and one element per level.
  levels.forEach((n, i) => {
    if (i > 0) expect(n).toBeGreaterThan(levels[i - 1]);
  });
  for (const match of result.matches) {
    expect(match.sources.length).toBeGreaterThan(0);
    const seen = new Set<string>();
    match.sources.forEach((hit, i) => {
      const key = JSON.stringify([hit.sourceKind, hit.id, hit.lookupMethod, hit.edition]);
      expect(seen.has(key)).toBe(false);
      seen.add(key);
      if (i === 0) return;
      const before = match.sources[i - 1];
      const kindStep = KIND_SEQUENCE.indexOf(hit.sourceKind) - KIND_SEQUENCE.indexOf(before.sourceKind);
      expect(kindStep).toBeGreaterThanOrEqual(0);
      if (kindStep > 0) return;
      expect(lessOrEqualUnits(before.id, hit.id)).toBe(true);
      if (before.id !== hit.id) return;
      expect(METHOD_SEQUENCE.indexOf(hit.lookupMethod)).toBeGreaterThan(METHOD_SEQUENCE.indexOf(before.lookupMethod));
    });
  }
}

function expectAgainst(answer: NameAnswer, outcome: Found): void {
  expect(answer.kind).toBe("found");
  if (answer.kind !== "found") return;
  expect(outcome.name).toBe(answer.name);
  expect(outcome.matches).toEqual(answer.matches);
}

function trailsOf(data: OracleData): Array<{ trail: CodeTrail; sourceKind: string; id: string; lookupMethod: string }> {
  const out: Array<{ trail: CodeTrail; sourceKind: string; id: string; lookupMethod: string }> = [];
  for (const drill of data.drills) {
    if (drill.founder_checked !== true) continue;
    for (const trail of drill.def.trails) {
      const isIndex = trail.legs[0]?.[0]?.level === "index";
      if (isIndex && drill.index_checked !== true) continue;
      out.push({
        trail,
        sourceKind: SOURCE_KINDS.drill,
        id: drill.def.id,
        lookupMethod: isIndex ? METHOD_LABELS.index : METHOD_LABELS.toc,
      });
    }
  }
  for (const { dataSet } of data.calculators) {
    if (dataSet.founder_checked !== true) continue;
    if (dataSet.trails.toc !== undefined) {
      out.push({ trail: dataSet.trails.toc, sourceKind: SOURCE_KINDS.calculator, id: dataSet.calcId, lookupMethod: METHOD_LABELS.toc });
    }
    if (dataSet.trails.index !== undefined) {
      out.push({ trail: dataSet.trails.index, sourceKind: SOURCE_KINDS.calculator, id: dataSet.calcId, lookupMethod: METHOD_LABELS.index });
    }
  }
  return out;
}

/** Trails whose keyword is also a step value, with that step's level. */
function keywordAlsoStep(data: OracleData): Array<{ name: string; stepLevel: string; sourceKind: string; id: string; lookupMethod: string }> {
  const out: Array<{ name: string; stepLevel: string; sourceKind: string; id: string; lookupMethod: string }> = [];
  for (const t of trailsOf(data)) {
    for (const leg of t.trail.legs) {
      for (const step of leg) {
        if (step.value === t.trail.keyword) {
          out.push({ name: step.value, stepLevel: step.level, sourceKind: t.sourceKind, id: t.id, lookupMethod: t.lookupMethod });
        }
      }
    }
  }
  return out;
}

/** The same name on one trail twice at one level, in one source. */
function repeatedOnTrail(data: OracleData): string[] {
  const out: string[] = [];
  for (const t of trailsOf(data)) {
    const seen = new Set<string>();
    for (const leg of t.trail.legs) {
      for (const step of leg) {
        const key = `${step.level}\u0000${step.value}`;
        if (seen.has(key)) out.push(step.value);
        seen.add(key);
      }
    }
  }
  return out;
}

// ---- Fixture: names files that repeat the names found in drills and calculators ----

/**
 * Every name that a drill or a calculator gives is also written into both
 * names files. In one file the entry appears twice with the same key. In the
 * other file the key differs. Names are never given two keys in one file, so no
 * ambiguity arises. The real names files have every flag false.
 */
function namesFixture(names: readonly string[]): { first: NamesEntry[]; second: NamesEntry[] } {
  const first: NamesEntry[] = [];
  const second: NamesEntry[] = [];
  names.forEach((name, i) => {
    const entry: NamesEntry = { key: `fixture-a-${i}`, shortDescription: name, checked: true };
    first.push(entry, { ...entry });
    second.push({ key: `fixture-b-${i}`, shortDescription: name, checked: true, ...(i % 3 === 0 ? { printed: `printed ${i}` } : {}) });
  });
  first.push({ key: "fixture-unchecked", shortDescription: "unchecked fixture name", checked: false });
  return { first, second };
}

type Rig = { session: ServerSession; data: OracleData; names: string[]; mirror?: Mirror };

async function realRig(): Promise<Rig> {
  const data = realData();
  const session = await startServer({ reportTiming: false });
  return { session, data, names: storedNames(data, true) };
}

async function mirrorRig(): Promise<Rig> {
  const names = storedNames(realData(), true);
  const mirror = buildMirror();
  const { first, second } = namesFixture(names);
  setNamesEntries(mirror, "names2026", first);
  setNamesEntries(mirror, "names2023", second);
  const data = await dataFromRoot(mirror.root);
  const session = await startServer({ args: [mirror.startPath], reportTiming: false });
  return { session, data, names, mirror };
}

async function release(rig: Rig): Promise<void> {
  await rig.session.close();
  rig.mirror?.dispose();
}

function arbCase(rig: Rig): fc.Arbitrary<{ name: string; left: string; right: string; edition: number | undefined }> {
  return fc.record({
    name: fc.constantFrom(...rig.names),
    left: arbPadding(),
    right: arbPadding(),
    edition: fc.constantFrom<number | undefined>(undefined, ...supportedEditions(rig.data)),
  });
}

async function callName(rig: Rig, c: { name: string; left: string; right: string; edition: number | undefined }) {
  const args: Record<string, unknown> = { name: `${c.left}${c.name}${c.right}` };
  if (c.edition !== undefined) args.edition = c.edition;
  return rig.session.callTool(TOOL_NAMES.checkName, args);
}

async function runProperty(rig: Rig): Promise<{ multiLevel: number; multiSource: number }> {
  let multiLevel = 0;
  let multiSource = 0;
  await assertProperty(
    fc.asyncProperty(arbCase(rig), async (c) => {
      const outcome = await callName(rig, c);
      expect(outcome.isError).toBe(false);
      const result = JSON.parse(outcome.text) as Found;
      const answer = oracleName(rig.data, c.name, c.edition);
      if (answer.kind === "absent") {
        // The name is stored but excluded by the edition: not an error, not found.
        expect(result.status).not.toBe(STATUS.found);
        return;
      }
      checkShape(result);
      expectAgainst(answer, result);
      if (result.matches.length > 1) multiLevel += 1;
      if (result.matches.some((m) => m.sources.length > 1)) multiSource += 1;
    }),
  );
  return { multiLevel, multiSource };
}

describe("Property 7: check_name results are ordered and deduplicated", () => {
  it("real data: levels, hits, and repeats follow the fixed order", async () => {
    const rig = await realRig();
    try {
      await runProperty(rig);
    } finally {
      await release(rig);
    }
  }, 120_000);

  it("copy with names-file entries: drill, calculator, and names-file hits mix in order and repeats collapse", async () => {
    const rig = await mirrorRig();
    try {
      const seen = await runProperty(rig);
      expect(seen.multiLevel).toBeGreaterThan(0);
      expect(seen.multiSource).toBeGreaterThan(0);

      // A name from a trail and from both names files: one element per level, hits of all three kinds in order.
      const all = await rig.session.callJson(TOOL_NAMES.checkName, { name: "Article 314" });
      const found = all as Found;
      checkShape(found);
      const last = found.matches[found.matches.length - 1];
      expect(last.level).toBe(NOT_RECORDED);
      // The same-key duplicate in the first file gives one hit, so two hits come from the two files.
      expect(last.sources.map((h) => h.sourceKind)).toEqual([SOURCE_KINDS.namesFile, SOURCE_KINDS.namesFile]);
      const articleLevel = found.matches.find((m) => m.level === "article");
      expect(articleLevel?.sources.some((h) => h.sourceKind === SOURCE_KINDS.drill)).toBe(true);
      expect(articleLevel?.sources.some((h) => h.sourceKind === SOURCE_KINDS.calculator)).toBe(true);
      expect(found.matches.length).toBeGreaterThanOrEqual(2);
    } finally {
      await release(rig);
    }
  }, 180_000);

  it("a name that is the keyword and a step of one trail gives two hits in two elements", async () => {
    const data = realData();
    const cases = keywordAlsoStep(data);
    expect(cases.length).toBeGreaterThan(0);
    const rig = await realRig();
    try {
      await assertProperty(
        fc.asyncProperty(fc.constantFrom(...cases), arbPadding(), arbPadding(), async (target, left, right) => {
          const outcome = await rig.session.callTool(TOOL_NAMES.checkName, { name: `${left}${target.name}${right}` });
          expect(outcome.isError).toBe(false);
          const result = JSON.parse(outcome.text) as Found;
          checkShape(result);
          const keywordElement = result.matches.find((m) => m.level === LEVEL_KEYWORD);
          const stepElement = result.matches.find((m) => m.level === target.stepLevel);
          expect(keywordElement).toBeDefined();
          expect(stepElement).toBeDefined();
          expect(keywordElement).not.toBe(stepElement);
          const same = (h: Hit): boolean =>
            h.sourceKind === target.sourceKind && h.id === target.id && h.lookupMethod === target.lookupMethod;
          expect(keywordElement?.sources.filter(same)).toHaveLength(1);
          expect(stepElement?.sources.filter(same)).toHaveLength(1);
          expectAgainst(oracleName(data, target.name), result);
        }),
      );
    } finally {
      await release(rig);
    }
  }, 120_000);

  it("the same name twice on one trail at one level gives one hit for that source and method", async () => {
    // A copy whose box fill trails write each step of the first leg twice.
    const mirror = buildMirror();
    let session: ServerSession | undefined;
    try {
      const file = mirror.dataPath("boxFill");
      const stepLine = /^(\s*)(\{ level: "[a-z]+", value: "[^"]+" \},)$/gm;
      mirror.writeText(file, mirror.readText(file).replace(stepLine, (_all, indent: string, step: string) => `${indent}${step}\n${indent}${step}`));
      const data = await dataFromRoot(mirror.root);
      const repeated = repeatedOnTrail(data);
      expect(repeated.length).toBeGreaterThan(0);
      session = await startServer({ args: [mirror.startPath], reportTiming: false });
      const live = session;
      await assertProperty(
        fc.asyncProperty(fc.constantFrom(...repeated), async (name) => {
          const result = (await live.callJson(TOOL_NAMES.checkName, { name })) as Found;
          checkShape(result);
          expectAgainst(oracleName(data, name), result);
          // One hit for the calculator source and method at every level where the name appears.
          for (const match of result.matches) {
            const own = match.sources.filter((h) => h.sourceKind === SOURCE_KINDS.calculator);
            const keys = own.map((h) => `${h.id}|${h.lookupMethod}`);
            expect(new Set(keys).size).toBe(keys.length);
          }
        }),
      );
    } finally {
      await session?.close();
      mirror.dispose();
    }
  }, 120_000);
});
