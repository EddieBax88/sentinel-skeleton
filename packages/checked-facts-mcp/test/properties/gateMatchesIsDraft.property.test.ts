// Feature: checked-facts-mcp, Property 3: The gate matches isDraft
// Validates: Requirements 6.8, 7.1, 7.2, 7.4, 7.5, and Requirement 7 criterion six (no sourced values in entries)
import { describe, expect, it } from "vitest";
import * as fc from "fast-check";
import { isDraft } from "../../../../dead-circuit-check/src/logic/filterCalculators";
import { GATE_DOES_NOT_PASS, GATE_PASSES, STATUS, TOOL_NAMES } from "../../src/contracts/names";
import { dataFromRoot, realData } from "../support/oracle";
import type { OracleData } from "../support/oracle";
import { buildMirror, changeFlag, countFlag } from "../support/mirror";
import type { DataFileId, FlagName, Replacement } from "../support/mirror";
import { REPLACEMENTS } from "../support/mirror";
import { startServer, useSessionCleanup, withSession } from "../support/mcpClient";
import { assertProperty } from "../support/settings";

useSessionCleanup();

type Listed = { status: string; calculators: Array<Record<string, unknown>> };
type Fixture = { file: DataFileId; flag: FlagName; occurrence: number; replacement: Replacement } | undefined;

const CALC_FILES: readonly DataFileId[] = ["boxFill", "conduitFill", "motor"];
const CALC_FLAGS: readonly FlagName[] = ["founder_checked", "nfpa_checked"];

/** Every one-flag change that can be made to a calculator data file, found by counting in a copy. */
function enumerateFixtures(): Fixture[] {
  const probe = buildMirror();
  try {
    const out: Fixture[] = [undefined];
    for (const file of CALC_FILES) {
      for (const flag of CALC_FLAGS) {
        const total = countFlag(probe, file, flag);
        for (let occurrence = 0; occurrence < total; occurrence += 1) {
          for (const replacement of REPLACEMENTS) out.push({ file, flag, occurrence, replacement });
        }
      }
    }
    return out;
  } finally {
    probe.dispose();
  }
}

const fixtures = enumerateFixtures();

function codeUnitSorted(ids: readonly string[]): boolean {
  return ids.every((id, i) => i === 0 || ids[i - 1] < id);
}

/** Checks one list_calculators answer against isDraft of the data it was built from. */
function checkAgainst(listed: Listed, data: OracleData): { passing: number } {
  expect(listed.status).toBe(STATUS.listed);
  const entries = listed.calculators;
  expect(entries).toHaveLength(data.calculators.length);
  expect(codeUnitSorted(entries.map((e) => e.calcId as string))).toBe(true);
  let passing = 0;
  for (const { dataSet } of data.calculators) {
    const entry = entries.find((e) => e.calcId === dataSet.calcId);
    expect(entry).toBeDefined();
    expect(Object.keys(entry as object).sort()).toEqual(["calcId", "founder_checked", "gate", "label"]);
    expect(entry?.label).toBe(dataSet.calcLabel);
    expect(entry?.founder_checked).toBe(dataSet.founder_checked === true);
    const expected = isDraft(dataSet) ? GATE_DOES_NOT_PASS : GATE_PASSES;
    expect(entry?.gate).toBe(expected);
    if (expected === GATE_PASSES) passing += 1;
  }
  return { passing };
}

describe("Property 3: the gate matches isDraft", () => {
  it("real data: gate, flag, label, order and field set agree with isDraft", async () => {
    const data = realData();
    await withSession({ reportTiming: false }, async (session) => {
      await assertProperty(
        fc.asyncProperty(fc.constant(null), async () => {
          const first = (await session.callJson(TOOL_NAMES.listCalculators)) as Listed;
          const second = (await session.callJson(TOOL_NAMES.listCalculators, {})) as Listed;
          expect(second).toEqual(first);
          checkAgainst(first, data);
        }),
      );
    });
  });

  const cache = new Map<string, Promise<void>>();

  /** Starts the server on a copy with the one change, and checks its answer. Each fixture is run once. */
  function runFixture(fixture: Fixture): Promise<void> {
    const key = JSON.stringify(fixture ?? null);
    const known = cache.get(key);
    if (known !== undefined) return known;
    const job = (async () => {
      const mirror = buildMirror();
      try {
        if (fixture !== undefined) changeFlag(mirror, fixture);
        const data = await dataFromRoot(mirror.root);
        const session = await startServer({ args: [mirror.startPath], reportTiming: false });
        try {
          const listed = (await session.callJson(TOOL_NAMES.listCalculators)) as Listed;
          const { passing } = checkAgainst(listed, data);
          if (fixture !== undefined) {
            // The data set in the changed file no longer passes, and its entry says so.
            const changed = data.calculators[CALC_FILES.indexOf(fixture.file)];
            const entry = listed.calculators.find((e) => e.calcId === changed.dataSet.calcId);
            expect(entry?.gate).toBe(GATE_DOES_NOT_PASS);
            expect(passing).toBe(data.calculators.length - 1);
            // An item flag change leaves the founder flag as stored.
            if (fixture.flag === "nfpa_checked") expect(entry?.founder_checked).toBe(true);
          }
        } finally {
          await session.close();
        }
      } finally {
        mirror.dispose();
      }
    })();
    cache.set(key, job);
    return job;
  }

  it("one-flag-changed copies: the gate follows isDraft of the copy's own data", async () => {
    await assertProperty(
      fc.asyncProperty(fc.constantFrom(...fixtures), async (fixture) => {
        await runFixture(fixture);
      }),
    );
  }, 600_000);
});
