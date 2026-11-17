// Feature: checked-facts-mcp, Property 10: A failed governing flag removes exactly that source
// Validates: Requirements 6.3, 6.11, 10.12, 15.9
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import * as fc from "fast-check";
import { TOOL_NAMES, SOURCE_KINDS } from "../../src/contracts/names";
import { notInData } from "../../src/contracts/outputs";
import {
  buildMirror,
  changeFlag,
  countFlag,
  REPLACEMENTS,
  setNamesEntries,
  type FlagName,
  type Mirror,
  type NamesEntry,
  type Replacement,
} from "../support/mirror";
import { dataFromRoot, oracleName, realData, storedNames, type OracleData, type OracleHit } from "../support/oracle";
import { METHOD_LABELS } from "../../../../midnight-code-hunt/src/model/methods";
import { startServer, useSessionCleanup, type ServerSession } from "../support/mcpClient";
import { assertProperty } from "../support/settings";

useSessionCleanup();

// Each scenario is a copy of the source tree with exactly one governing flag
// changed to a value that is not the boolean true, and a real server started on
// the copy. The expected answers come from the oracle on the pristine data.

type Hit = { sourceKind: string; id: string; lookupMethod: string; edition: number | string };
type Found = { status: string; name: string; matches: Array<{ level: string; sources: Hit[] }> };
type KeyedHit = { level: string; hit: OracleHit };

type Scenario = {
  label: string;
  group: string;
  session: ServerSession;
  changed: OracleData;
  baseline: OracleData;
  /** True for a hit that the changed flag governs. */
  governed: (hit: OracleHit) => boolean;
  /** Names the governed source held before the change. */
  removedNames: string[];
  /** The calculator whose nfpa flag failed, when that is the scenario. */
  keepCalc?: string;
};

const real = realData();
const mirrors: Mirror[] = [];
const scenarios: Scenario[] = [];
let probeNames: string[] = [];

function flatten(data: OracleData, name: string): KeyedHit[] {
  const answer = oracleName(data, name);
  if (answer.kind !== "found") return [];
  return answer.matches.flatMap((m) => m.sources.map((hit) => ({ level: m.level, hit })));
}

function keyOf(h: KeyedHit): string {
  const { hit } = h;
  return JSON.stringify([h.level, hit.sourceKind, hit.id, hit.lookupMethod, hit.edition]);
}

function removedFor(baseline: OracleData, governed: (hit: OracleHit) => boolean): string[] {
  return storedNames(baseline).filter((n) => flatten(baseline, n).some((h) => governed(h.hit)));
}

async function launch(mirror: Mirror): Promise<ServerSession> {
  return startServer({ command: process.execPath, args: [mirror.startPath], reportTiming: false });
}

async function addFlagScenario(
  group: string,
  file: "drillLibrary" | "boxFill" | "conduitFill" | "motor",
  flag: FlagName,
  occurrence: number,
  replacement: Replacement,
  find: (changed: OracleData) => (hit: OracleHit) => boolean,
  keepCalc?: string,
): Promise<void> {
  const mirror = buildMirror();
  mirrors.push(mirror);
  changeFlag(mirror, { file, flag, occurrence, replacement });
  const changed = await dataFromRoot(mirror.root);
  const governed = find(changed);
  scenarios.push({
    label: `${group} ${occurrence} ${replacement}`,
    group,
    session: await launch(mirror),
    changed,
    baseline: real,
    governed,
    removedNames: removedFor(real, governed),
    keepCalc,
  });
}

beforeAll(async () => {
  // Group one: drills, founder flag.
  const drillFlagCount = countFlag(buildTemp(), "drillLibrary", "founder_checked");
  expect(drillFlagCount).toBeGreaterThan(0);
  for (const i of sampleOccurrences(drillFlagCount)) {
    await addFlagScenario("drill founder", "drillLibrary", "founder_checked", i, REPLACEMENTS[i % REPLACEMENTS.length], (changed) => {
      const ids = changed.drills.filter((d, k) => d.founder_checked !== true && real.drills[k].founder_checked === true).map((d) => d.def.id);
      expect(ids).toHaveLength(1);
      return (hit) => hit.sourceKind === SOURCE_KINDS.drill && hit.id === ids[0];
    });
  }

  // Group one: drills, Index flag. Only the Index trail hits go.
  const indexCount = countFlag(buildTemp(), "drillLibrary", "index_checked");
  expect(indexCount).toBeGreaterThan(0);
  for (const i of sampleOccurrences(indexCount)) {
    await addFlagScenario("drill index", "drillLibrary", "index_checked", i, REPLACEMENTS[(i + 1) % REPLACEMENTS.length], (changed) => {
      const ids = changed.drills.filter((d, k) => d.index_checked !== true && real.drills[k].index_checked === true).map((d) => d.def.id);
      expect(ids).toHaveLength(1);
      return (hit) => hit.sourceKind === SOURCE_KINDS.drill && hit.id === ids[0] && hit.lookupMethod === indexMethod();
    });
  }

  // Group two: calculators, founder flag.
  const calcFiles = ["boxFill", "conduitFill", "motor"] as const;
  for (const [i, file] of calcFiles.entries()) {
    await addFlagScenario("calculator founder", file, "founder_checked", 0, REPLACEMENTS[(i + 2) % REPLACEMENTS.length], (changed) => {
      const ids = changed.calculators.filter((c, k) => c.dataSet.founder_checked !== true && real.calculators[k].dataSet.founder_checked === true).map((c) => c.dataSet.calcId);
      expect(ids).toHaveLength(1);
      return (hit) => hit.sourceKind === SOURCE_KINDS.calculator && hit.id === ids[0];
    });
  }

  // Group two: a failing table flag does not remove the calculator.
  for (const [i, file] of calcFiles.entries()) {
    const keep = real.calculators[i].dataSet.calcId;
    await addFlagScenario("calculator nfpa", file, "nfpa_checked", 0, REPLACEMENTS[(i + 3) % REPLACEMENTS.length], () => () => false, keep);
  }

  // Group three: one names-file entry, every kind of non-true value.
  const pool = storedNames(real).filter((n) => n.trim() === n && n.length > 0);
  expect(pool.length).toBeGreaterThanOrEqual(2);
  for (const [i, replacement] of REPLACEMENTS.entries()) {
    const mirror = buildMirror();
    mirrors.push(mirror);
    const shared = i % 2 === 1;
    const targetName = shared ? pool[i % pool.length] : `held only by entry ${replacement}`;
    const entries: NamesEntry[] = [
      { key: `target-${replacement}`, shortDescription: targetName, checked: true, printed: `printed ${replacement}` },
      { key: "control", shortDescription: "held by the control entry", checked: true },
    ];
    // The baseline has every entry checked. The copy has the target entry changed.
    const baselineFiles = real.namesFiles.map((f, k) => (k === 0 ? { ...f, entries } : { ...f, entries: [] }));
    const baseline: OracleData = { ...real, namesFiles: baselineFiles };
    const literal = { false: false, string: "true", number: 1, null: null, remove: undefined }[replacement] as unknown;
    const written = entries.map((e, k) => {
      if (k !== 0) return e;
      const { checked: _drop, ...rest } = e;
      return (replacement === "remove" ? rest : { ...rest, checked: literal }) as unknown as NamesEntry;
    });
    setNamesEntries(mirror, "names2026", written);
    const changed = await dataFromRoot(mirror.root);
    const governed = (hit: OracleHit) => hit.sourceKind === SOURCE_KINDS.namesFile && hit.id === `target-${replacement}`;
    scenarios.push({
      label: `names ${replacement}`,
      group: "names",
      session: await launch(mirror),
      changed,
      baseline,
      governed,
      removedNames: removedFor(baseline, governed),
    });
  }

  probeNames = [...new Set([...scenarios.flatMap((s) => storedNames(s.baseline))])];
}, 600_000);

/** The first and the last occurrence of a flag. Starting a server per occurrence would be slow. */
function sampleOccurrences(count: number): number[] {
  return count > 1 ? [0, count - 1] : [0];
}

let temp: Mirror | undefined;
function buildTemp(): Mirror {
  temp ??= buildMirror();
  return temp;
}

function indexMethod(): string {
  return METHOD_LABELS.index;
}

afterAll(async () => {
  for (const s of scenarios) await s.session.close();
  for (const m of mirrors) m.dispose();
  temp?.dispose();
}, 60_000);

const arbCase: fc.Arbitrary<{ scenario: number; pick: number; fromRemoved: boolean }> = fc.record({
  scenario: fc.nat({ max: 10_000 }),
  pick: fc.nat({ max: 100_000 }),
  fromRemoved: fc.boolean(),
});

describe("Property 10: A failed governing flag removes exactly that source", () => {
  it("every scenario changes one flag, and the failing flags remove names or keep trail names as expected", () => {
    expect(scenarios.length).toBeGreaterThan(0);
    for (const s of scenarios) {
      if (s.group === "calculator nfpa") {
        expect(s.removedNames).toEqual([]);
        expect(storedNames(s.changed).length).toBeGreaterThan(0);
      } else {
        expect(s.removedNames.length).toBeGreaterThan(0);
      }
    }
    expect(new Set(scenarios.map((s) => s.group))).toEqual(
      new Set(["drill founder", "drill index", "calculator founder", "calculator nfpa", "names"]),
    );
  });

  it("the server returns no hit from the source whose flag failed, and keeps every other hit", async () => {
    let sawNotInData = false;
    let sawRemainingHit = false;
    await assertProperty(
      fc.asyncProperty(arbCase, async ({ scenario, pick, fromRemoved }) => {
        const s = scenarios[scenario % scenarios.length];
        const source = fromRemoved && s.removedNames.length > 0 ? s.removedNames : probeNames;
        const name = source[pick % source.length];

        const outcome = await s.session.callTool(TOOL_NAMES.checkName, { name });
        expect(outcome.isError).toBe(false);
        const body = JSON.parse(outcome.text) as Found | ReturnType<typeof notInData>;

        // The result equals the oracle on the changed data.
        const expected = oracleName(s.changed, name);
        expect(expected.kind).not.toBe("ambiguous");
        const before = flatten(s.baseline, name);
        const kept = before.filter((h) => !s.governed(h.hit));

        if (body.status === "found") {
          const found = body as Found;
          const got = found.matches.flatMap((m) => m.sources.map((hit) => ({ level: m.level, hit: hit as OracleHit })));
          // No hit from the governed source.
          for (const h of got) expect(s.governed(h.hit)).toBe(false);
          // The remaining hits are exactly the baseline hits of the other sources.
          expect(new Set(got.map(keyOf))).toEqual(new Set(kept.map(keyOf)));
          expect(expected.kind).toBe("found");
          if (expected.kind === "found") expect(found.matches).toEqual(expected.matches);
          if (before.some((h) => s.governed(h.hit))) sawRemainingHit = true;
        } else {
          // Held by no other source: the same answer as for an absent name.
          expect(kept).toEqual([]);
          expect(expected.kind).toBe("absent");
          expect(body).toEqual(notInData({ name }));
          if (before.some((h) => s.governed(h.hit))) sawNotInData = true;
        }

        // A calculator whose table flags fail still gives its trail names.
        if (s.keepCalc !== undefined && before.some((h) => h.hit.id === s.keepCalc)) {
          expect(body.status).toBe("found");
          const found = body as Found;
          expect(found.matches.some((m) => m.sources.some((h) => h.sourceKind === SOURCE_KINDS.calculator && h.id === s.keepCalc))).toBe(true);
        }
      }),
      { numRuns: 300 },
    );
    expect(sawNotInData).toBe(true);
    expect(sawRemainingHit).toBe(true);
  }, 900_000);
});
