// Feature: checked-facts-mcp, Property 2: Refused value lookups equal absent ones
// Validates: Requirements 6.1, 6.2, 6.5, 9.4, 9.8, 15.8
import { describe, expect, it } from "vitest";
import * as fc from "fast-check";
import { TOOL_NAMES } from "../../src/contracts/names";
import { notInData } from "../../src/contracts/outputs";
import { arbAbsentCalcId, arbInvalidFields, arbValidFields } from "../support/arbitraries";
import {
  buildMirror,
  changeFlag,
  countFlag,
  FLAG_NAMES,
  REPLACEMENTS,
  type DataFileId,
  type FlagName,
  type Replacement,
} from "../support/mirror";
import { dataFromRoot, oraclePasses, realData, sourcedItems } from "../support/oracle";
import { startServer, useSessionCleanup } from "../support/mcpClient";
import { assertProperty } from "../support/settings";

useSessionCleanup({ eachTest: true });

const real = realData();

// The three calculator data files, in the order of the real data's entries.
const CALC_FILES: readonly DataFileId[] = ["boxFill", "conduitFill", "motor"];

type Spec = { file: DataFileId; calcId: string; flag: FlagName; occurrence: number; replacement: Replacement };

/** Every one-flag change worth trying: first, middle, and last occurrence of each flag found in a file. */
function buildSpecs(): Spec[] {
  const base = buildMirror();
  try {
    const specs: Spec[] = [];
    CALC_FILES.forEach((file, index) => {
      const calcId = real.calculators[index].dataSet.calcId;
      for (const flag of FLAG_NAMES) {
        const total = countFlag(base, file, flag);
        const spots = [...new Set([0, Math.floor((total - 1) / 2), total - 1])].filter((n) => n >= 0 && n < total);
        for (const occurrence of spots) {
          for (const replacement of REPLACEMENTS) specs.push({ file, calcId, flag, occurrence, replacement });
        }
      }
    });
    return specs;
  } finally {
    base.dispose();
  }
}

const SPECS = buildSpecs();

type Case = {
  spec: Spec;
  keyIndexes: number[];
  absentId: string;
  validFields: Array<Record<string, string | number>>;
  invalidFields: Array<Record<string, string | number>>;
};

const arbCase: fc.Arbitrary<Case> = fc.constantFrom(...SPECS).chain((spec) =>
  fc.record({
    spec: fc.constant(spec),
    keyIndexes: fc.array(fc.nat({ max: 10_000 }), { minLength: 1, maxLength: 3 }),
    absentId: arbAbsentCalcId(real),
    validFields: fc.array(arbValidFields(spec.calcId, real), { minLength: 1, maxLength: 2 }),
    invalidFields: fc.array(arbInvalidFields(spec.calcId, real), { minLength: 0, maxLength: 1 }),
  }),
);

function parse(outcome: { isError: boolean; text: string }): unknown {
  expect(outcome.isError).toBe(false);
  return JSON.parse(outcome.text);
}

describe("Property 2: Refused value lookups equal absent ones", () => {
  it("a data set that fails the gate through one changed flag answers like an unknown calculator id", async () => {
    expect(SPECS.length).toBeGreaterThan(0);
    let refusedCases = 0;

    await assertProperty(
      fc.asyncProperty(arbCase, async (c) => {
        const mirror = buildMirror();
        const session = await (async () => {
          try {
            changeFlag(mirror, c.spec);
            const mirrorData = await dataFromRoot(mirror.root);
            const changed = mirrorData.calculators.find((e) => e.dataSet.calcId === c.spec.calcId);
            // Only fixtures that really fail the gate belong to this property.
            if (changed === undefined || oraclePasses(changed.dataSet)) return undefined;
            return await startServer({ command: process.execPath, args: [mirror.startPath], reportTiming: false });
          } catch (error) {
            mirror.dispose();
            throw error;
          }
        })();
        if (session === undefined) {
          mirror.dispose();
          return;
        }
        refusedCases += 1;

        try {
          // Keys of the changed data set, including values whose own flag is true.
          const keys = sourcedItems(real.calculators.find((e) => e.dataSet.calcId === c.spec.calcId)?.dataSet).map(
            (s) => s.path,
          );
          for (const index of c.keyIndexes) {
            const key = keys[index % keys.length];
            const refused = parse(
              await session.callTool(TOOL_NAMES.getCheckedValue, { calcId: c.spec.calcId, key }),
            );
            expect(refused).toEqual(notInData({ calcId: c.spec.calcId, key }));
            const absent = parse(await session.callTool(TOOL_NAMES.getCheckedValue, { calcId: c.absentId, key }));
            expect(absent).toEqual(notInData({ calcId: c.absentId, key }));
            expect(Object.keys(refused as object).sort()).toEqual(Object.keys(absent as object).sort());
          }

          for (const fields of [...c.validFields, ...c.invalidFields]) {
            const refused = parse(await session.callTool(TOOL_NAMES.runCalculator, { calcId: c.spec.calcId, fields }));
            expect(refused).toEqual(notInData({ calcId: c.spec.calcId }));
            expect(refused).not.toHaveProperty("result");
            const absent = parse(await session.callTool(TOOL_NAMES.runCalculator, { calcId: c.absentId, fields }));
            expect(absent).toEqual(notInData({ calcId: c.absentId }));
          }
        } finally {
          await session.close();
          mirror.dispose();
        }
      }),
      { numRuns: 100 },
    );

    // The changed flags must usually be gate failures, or the property says little.
    expect(refusedCases).toBeGreaterThanOrEqual(100);
  }, 900_000);
});
