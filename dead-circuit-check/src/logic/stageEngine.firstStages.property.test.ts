// Feature: dead-circuit-check, Property 20: Stage checker accepts the calculator's answers for the first three stages
// **Validates: Requirements 13.3, 13.4, 13.5, 13.19**
// Fixture-built arbitraries only. No NEC value lives here.

import { describe, expect, it } from "vitest";
import * as fc from "fast-check";
import type { BoxFillDataSet, ConduitFillDataSet, MotorDataSet, StageBlock, TrailSet } from "../data/types";
import { buildBoxFill } from "./calc/boxFill";
import { buildConduitFill } from "./calc/conduitFill";
import { buildMotor } from "./calc/motor";
import type { CalcPluginFor } from "./registry";
import type { Fields } from "./fields";
import { roundTo } from "./numberCompare";
import { availableMethods, trailFor, trailRows } from "./trailSets";
import type { Method } from "./trailSets";
import { checkPick, initialStepState } from "./stageEngine";
import type { CalcOk, StageId, StepContext, StepState } from "./stageEngine";
import { boxFillArbitraries, conduitArbitraries, fixtures, motorArbitraries } from "../../test/support/arbitraries";

type Case = { calcId: string; plugin: CalcPluginFor; trails: TrailSet; stages: StageBlock; fields: Fields; method: Method };

const makeCases = (
  ds: BoxFillDataSet | ConduitFillDataSet | MotorDataSet,
  plugin: CalcPluginFor,
  fields: fc.Arbitrary<Fields>,
): fc.Arbitrary<Case> =>
  fc
    .record({ fields, method: fc.constantFrom(...availableMethods(ds.trails)) })
    .map(({ fields, method }) => ({
      calcId: ds.calcId,
      plugin,
      trails: ds.trails,
      stages: ds.stages,
      fields,
      method,
    }));

const arbCase: fc.Arbitrary<Case> = fc.oneof(
  makeCases(fixtures.boxFill, buildBoxFill(fixtures.boxFill), boxFillArbitraries().valid),
  makeCases(fixtures.conduit, buildConduitFill(fixtures.conduit), conduitArbitraries().valid),
  makeCases(fixtures.motor, buildMotor(fixtures.motor), motorArbitraries().valid),
);

function contextOf(c: Case): StepContext | null {
  const result = c.plugin.calculate(c.fields);
  if (result.kind !== "ok") return null;
  return { result: result as CalcOk, trails: c.trails, stages: c.stages };
}

const stateAt = (c: Case, stage: StageId, within: readonly string[] = []): StepState => ({
  ...initialStepState(c.calcId, "preset", c.method),
  stage,
  within,
});

const usedKeysFor = (result: CalcOk, output: string): string[] => {
  const exact = result.usedKeys[output];
  if (exact !== undefined) return [exact];
  return Object.keys(result.usedKeys)
    .filter((k) => k.startsWith(`${output}:`))
    .map((k) => result.usedKeys[k] as string);
};

const RUNS = { numRuns: 150 };

describe("Property 20: first three stages accept the calculator's own answers", () => {
  it("Find the rule accepts every trail step in order and rejects a different step", () => {
    fc.assert(
      fc.property(arbCase, (c) => {
        const ctx = contextOf(c);
        fc.pre(ctx !== null);
        const rows = trailRows(trailFor(c.trails, c.method));
        const idOf = (r: (typeof rows)[number]) => (r.kind === "keyword" ? "keyword" : r.level);
        const accepted: string[] = [];
        rows.forEach((row, i) => {
          const state = stateAt(c, "findRule", accepted);
          const ok = checkPick(state, { type: "pick", pickId: idOf(row), value: row.answer }, ctx as StepContext);
          expect(ok).toEqual({ verdict: "correct" });
          // A different value at the same row.
          const bad = checkPick(
            state,
            { type: "pick", pickId: idOf(row), value: `${row.answer} (different)` },
            ctx as StepContext,
          );
          expect(bad?.verdict).toBe("wrong");
          // A different row id at this position.
          const other = rows.find((r) => idOf(r) !== idOf(row));
          if (other !== undefined) {
            const wrongRow = checkPick(
              state,
              { type: "pick", pickId: idOf(other), value: other.answer },
              ctx as StepContext,
            );
            expect(wrongRow?.verdict).toBe("wrong");
          }
          accepted.push(row.answer);
          expect(accepted.length).toBe(i + 1);
        });
      }),
      RUNS,
    );
  });

  it("Look up the value accepts the key the calculator used and rejects any other", () => {
    fc.assert(
      fc.property(arbCase, (c) => {
        const ctx = contextOf(c);
        fc.pre(ctx !== null);
        const { result, stages } = ctx as StepContext;
        stages.lookUp.forEach((item, i) => {
          const keys = usedKeysFor(result, item.usedKeyOutput);
          const state = stateAt(c, "lookUp", new Array<string>(i).fill("x"));
          for (const key of keys) {
            expect(checkPick(state, { type: "pick", pickId: item.id, value: key }, ctx as StepContext)).toEqual({
              verdict: "correct",
            });
          }
          const bad = checkPick(
            state,
            { type: "pick", pickId: item.id, value: `${keys.join("|")}-not-used` },
            ctx as StepContext,
          );
          expect(bad?.verdict).toBe("wrong");
        });
      }),
      RUNS,
    );
  });

  it("Do the math accepts the target number at the Data_Set precision and rejects one that differs after rounding", () => {
    fc.assert(
      fc.property(arbCase, (c) => {
        const ctx = contextOf(c);
        fc.pre(ctx !== null);
        const { result, stages } = ctx as StepContext;
        const expected = result.numbers[stages.doMath.targetOutput];
        fc.pre(expected !== undefined && Number.isFinite(expected));
        const d = stages.doMath.precision.decimals;
        const rounded = roundTo(expected as number, d);
        const state = stateAt(c, "doMath");
        expect(checkPick(state, { type: "submitNumber", text: rounded.toFixed(d) }, ctx as StepContext)).toEqual({
          verdict: "correct",
        });
        const off = (rounded + 10 ** -d).toFixed(d);
        expect(checkPick(state, { type: "submitNumber", text: off }, ctx as StepContext)?.verdict).toBe("wrong");
      }),
      RUNS,
    );
  });
});
