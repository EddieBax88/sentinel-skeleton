// Feature: checked-facts-mcp, Property 11: Validator tools return the validators' own issues
// Validates: Requirement 4 criterion three, and Requirement 11 criteria one, three, four, five and eight
import { afterAll, describe, expect, it } from "vitest";
import * as fc from "fast-check";
import { ALLOWED_LEVELS, validateCodeTrail } from "@sentinel/skeleton-core";
import { validateDataSet } from "../../../../dead-circuit-check/src/data/validateDataSet";
import { validateDrillData } from "../../../../midnight-code-hunt/src/data/validateDrillData";
import { isDraft } from "../../../../dead-circuit-check/src/logic/filterCalculators";
import { STATUS, TARGET_DRILLS, TOOL_NAMES } from "../../src/contracts/names";
import { dataFromRoot, realData } from "../support/oracle";
import type { OracleData } from "../support/oracle";
import { buildMirror, changeFlag, countFlag } from "../support/mirror";
import type { DataFileId, FlagName, Replacement } from "../support/mirror";
import { startServer, useSessionCleanup } from "../support/mcpClient";
import type { ServerSession } from "../support/mcpClient";
import { assertProperty } from "../support/settings";

useSessionCleanup();

type Fixture = { file: DataFileId; flag: FlagName; occurrence: number; replacement: Replacement } | undefined;

/** The one-flag changes this property uses: each calculator file and each drill-side file, first occurrence. */
function enumerateFixtures(): Fixture[] {
  const probe = buildMirror();
  try {
    const out: Fixture[] = [undefined];
    const plan: Array<[DataFileId, FlagName, Replacement]> = [
      ["boxFill", "founder_checked", "false"],
      ["boxFill", "nfpa_checked", "false"],
      ["conduitFill", "founder_checked", "remove"],
      ["conduitFill", "nfpa_checked", "string"],
      ["motor", "founder_checked", "null"],
      ["motor", "nfpa_checked", "number"],
      ["drillLibrary", "founder_checked", "false"],
      ["names2026", "checked", "false"],
    ];
    for (const [file, flag, replacement] of plan) {
      if (countFlag(probe, file, flag) > 0) out.push({ file, flag, occurrence: 0, replacement });
    }
    return out;
  } finally {
    probe.dispose();
  }
}

const fixtures = enumerateFixtures();

/** JSON round trip, as the tool's text result is. */
function wire<T>(value: T): unknown {
  return JSON.parse(JSON.stringify(value));
}

type Running = { session: ServerSession; data: OracleData; dispose: () => void };
const running = new Map<string, Promise<Running>>();

/** Starts the server once per fixture, on a copy with that one change. */
function serverFor(fixture: Fixture): Promise<Running> {
  const key = JSON.stringify(fixture ?? null);
  const known = running.get(key);
  if (known !== undefined) return known;
  const job = (async (): Promise<Running> => {
    const mirror = buildMirror();
    try {
      if (fixture !== undefined) changeFlag(mirror, fixture);
      const data = await dataFromRoot(mirror.root);
      const session = await startServer({ args: [mirror.startPath], reportTiming: false });
      return { session, data, dispose: () => mirror.dispose() };
    } catch (cause) {
      mirror.dispose();
      throw cause;
    }
  })();
  running.set(key, job);
  return job;
}

async function closeFixtures(): Promise<void> {
  for (const job of running.values()) {
    try {
      const { session, dispose } = await job;
      await session.close();
      dispose();
    } catch {
      // A failed start was already reported by the case that needed it.
    }
  }
  running.clear();
}

/** The drill side expected from the validator, read from a data set loaded in this process. */
function expectedDrillIssues(data: OracleData): unknown {
  const [names2026, names2023] = data.namesFiles;
  return wire(validateDrillData(data.drills, { y2023: names2023, y2026: names2026 }));
}

// ---- Trail generators, built from the data's own trails --------------------

function arbTrailsFrom(data: OracleData): fc.Arbitrary<Record<string, unknown>> {
  const real: Array<Record<string, unknown>> = [];
  for (const drill of data.drills) for (const t of drill.def.trails) real.push(wire(t) as Record<string, unknown>);
  for (const { dataSet } of data.calculators) {
    for (const t of [dataSet.trails.toc, dataSet.trails.index]) if (t !== undefined) real.push(wire(t) as Record<string, unknown>);
  }
  const values = real.flatMap((t) => [t.keyword as string, ...(t.legs as Array<Array<{ value: string }>>).flat().map((s) => s.value)]);

  const arbLevel = fc.oneof(
    { weight: 6, arbitrary: fc.constantFrom(...ALLOWED_LEVELS) },
    { weight: 1, arbitrary: fc.string({ maxLength: 8 }) },
  );
  const arbValue = fc.oneof(
    fc.constantFrom(...values),
    fc.integer({ min: 0, max: 400 }).map((n) => String(n)),
    fc.string({ maxLength: 30 }),
  );
  const arbStep = fc.record({ level: arbLevel, value: arbValue });
  const arbLeg = fc.array(arbStep, { maxLength: 5 });
  const arbKeyword = fc.oneof(fc.constantFrom(...values), fc.string({ maxLength: 30 }), fc.string({ minLength: 201, maxLength: 210 }));
  const generated = fc.record({ keyword: arbKeyword, legs: fc.array(arbLeg, { maxLength: 3 }) });

  // A real trail with one edit: a step's level changed, a step dropped, or the legs emptied.
  const edited = fc.tuple(fc.constantFrom(...real), fc.nat(), fc.nat(), arbLevel, fc.constantFrom("level", "drop", "empty")).map(
    ([trail, i, j, level, how]) => {
      const copy = wire(trail) as { keyword: string; legs: Array<Array<{ level: string; value: string }>> };
      if (copy.legs.length === 0) return copy;
      const leg = copy.legs[i % copy.legs.length];
      if (how === "level" && leg.length > 0) leg[j % leg.length].level = level;
      else if (how === "drop" && leg.length > 0) leg.splice(j % leg.length, 1);
      else if (how === "empty") copy.legs = [];
      return copy;
    },
  );
  return fc.oneof(fc.constantFrom(...real), edited, generated);
}

function arbDefinitionsFrom(data: OracleData): fc.Arbitrary<Record<string, unknown>> {
  const trail = arbTrailsFrom(data);
  const realDefs = data.drills.map((d) => wire(d.def) as Record<string, unknown>);
  const generated = fc.record(
    {
      trails: fc.array(trail, { maxLength: 3 }),
      movedFrom: trail,
      editionNote: fc.oneof(fc.string({ maxLength: 20 }), fc.string({ minLength: 290, maxLength: 310 })),
    },
    { requiredKeys: ["trails"] },
  );
  return fc.oneof(fc.constantFrom(...realDefs), generated);
}

describe("Property 11: validator tools return the validators' own issues", () => {
  it("validate_data_set returns the validators' issues for every calculator id and for drills, gate-failing sets included", async () => {
    let withIssues = 0;
    let gateFailing = 0;
    try {
      await assertProperty(
        fc.asyncProperty(
          fc.constantFrom(...fixtures),
          fc.nat(),
          async (fixture, pickIndex) => {
            const { session, data } = await serverFor(fixture);
            const ids = data.calculators.map((c) => c.dataSet.calcId);
            const choice = pickIndex % (ids.length + 1);

            if (choice === ids.length) {
              const answer = (await session.callJson(TOOL_NAMES.validateDataSet, { target: TARGET_DRILLS })) as Record<string, unknown>;
              const expected = expectedDrillIssues(data) as unknown[];
              expect(answer.status).toBe(STATUS.validated);
              expect(answer.target).toBe(TARGET_DRILLS);
              expect(answer.issues).toEqual(expected);
              if (expected.length > 0) withIssues += 1;
              return;
            }

            const entry = data.calculators[choice];
            const all = data.calculators.map((c) => c.dataSet);
            const expected = wire(validateDataSet(entry.dataSet, all)) as unknown[];
            const answer = (await session.callJson(TOOL_NAMES.validateDataSet, { calcId: ids[choice] })) as Record<string, unknown>;
            expect(answer.status).toBe(STATUS.validated);
            expect(Array.isArray(answer.issues)).toBe(true);
            expect(answer.issues).toEqual(expected);
            if (expected.length > 0) withIssues += 1;
            if (isDraft(entry.dataSet)) gateFailing += 1;
          },
        ),
      );
    } finally {
      // Kept for the failure report: how much of each kind the run covered.
      console.log(`validate_data_set cases with issues: ${withIssues}, with a gate-failing set: ${gateFailing}`);
    }
    expect(gateFailing).toBeGreaterThan(0);
  }, 900_000);

  it("validate_code_trail returns the validator's failures, in order, for any trail or drill definition", async () => {
    const data = realData();
    const session = await startServer({ reportTiming: false });
    let rejected = 0;
    try {
      await assertProperty(
        fc.asyncProperty(fc.oneof(arbTrailsFrom(data), arbDefinitionsFrom(data)), async (input) => {
          const before = JSON.stringify(input);
          const expected = validateCodeTrail(wire(input) as Parameters<typeof validateCodeTrail>[0]);
          const answer = (await session.callJson(TOOL_NAMES.validateCodeTrail, { trail: input })) as Record<string, unknown>;
          expect(answer.status).toBe(STATUS.validated);
          expect(answer.ok).toBe(expected.ok);
          expect(answer.failures).toEqual(expected.ok ? [] : wire(expected.failures));
          if (!expected.ok) rejected += 1;
          expect(JSON.stringify(input)).toBe(before);
        }),
      );
    } finally {
      await session.close();
    }
    expect(rejected).toBeGreaterThan(0);
  }, 300_000);
});

// Close the fixture servers when the file is done.
afterAll(closeFixtures);
