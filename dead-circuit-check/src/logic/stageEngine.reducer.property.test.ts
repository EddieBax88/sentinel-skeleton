// Feature: dead-circuit-check, Property 23: Reducer keeps state on a wrong pick and advances on a correct one
// **Validates: Requirements 13.2, 13.10, 13.11, 13.18**
// Fixture-built arbitraries only. No NEC value lives here.

import { describe, expect, it } from "vitest";
import * as fc from "fast-check";
import type { BoxFillDataSet, ConduitFillDataSet, MotorDataSet, StageBlock, TrailSet } from "../data/types";
import { buildBoxFill } from "./calc/boxFill";
import { buildConduitFill } from "./calc/conduitFill";
import { buildMotor } from "./calc/motor";
import type { CalcPluginFor } from "./registry";
import type { Fields } from "./fields";
import { minimumAnswer } from "./minimumAnswer";
import { roundTo } from "./numberCompare";
import { availableMethods, trailFor, trailRows } from "./trailSets";
import type { Method } from "./trailSets";
import { initialStepState, stageSize, STAGE_ORDER, stepReducer } from "./stageEngine";
import type { CalcOk, StageId, StepContext, StepEvent, StepState } from "./stageEngine";
import {
  arbBadNumberText,
} from "../../test/support/arbitraries.stage";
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

const usedKeysFor = (result: CalcOk, output: string): string[] => {
  const exact = result.usedKeys[output];
  if (exact !== undefined) return [exact];
  return Object.keys(result.usedKeys)
    .filter((k) => k.startsWith(`${output}:`))
    .map((k) => result.usedKeys[k] as string);
};

/** The correct event for the next pick of the open stage. */
function correctEvent(s: StepState, ctx: StepContext): StepEvent {
  const i = s.within.length;
  switch (s.stage) {
    case "findRule": {
      const row = trailRows(trailFor(ctx.trails, s.method))[i];
      return { type: "pick", pickId: row!.kind === "keyword" ? "keyword" : row!.level, value: row!.answer };
    }
    case "lookUp": {
      const item = ctx.stages.lookUp[i]!;
      return { type: "pick", pickId: item.id, value: usedKeysFor(ctx.result, item.usedKeyOutput)[0]! };
    }
    case "doMath": {
      const d = ctx.stages.doMath.precision.decimals;
      const expected = ctx.result.numbers[ctx.stages.doMath.targetOutput]!;
      return { type: "submitNumber", text: roundTo(expected, d).toFixed(d) };
    }
    case "pickSize": {
      const item = ctx.stages.pickSize[i]!;
      const best = minimumAnswer(ctx.result.candidates[item.candidatesOutput] ?? [], item.direction)!;
      return { type: "pick", pickId: item.id, value: best.key };
    }
    default:
      throw new Error("flow is done");
  }
}

/** Events that must be wrong or rejected at the open stage. */
function badEvents(s: StepState, ctx: StepContext, badText: string): StepEvent[] {
  const good = correctEvent(s, ctx);
  const out: StepEvent[] = [];
  if (good.type === "pick") {
    out.push({ type: "pick", pickId: good.pickId, value: `${good.value} (different)` });
    out.push({ type: "pick", pickId: "no-such-pick", value: good.value });
    // An event kind that does not belong to the open stage.
    out.push({ type: "submitNumber", text: "1" });
  } else if (good.type === "submitNumber") {
    const d = ctx.stages.doMath.precision.decimals;
    out.push({ type: "submitNumber", text: (Number(good.text) + 10 ** -d).toFixed(d) });
    out.push({ type: "pick", pickId: "keyword", value: "x" });
    if (!Number.isFinite(Number(badText)) || badText.trim() === "") {
      out.push({ type: "submitNumber", text: badText });
    }
  }
  return out;
}

const nextOpenStage = (from: StageId, s: StepState, ctx: StepContext): StageId | "done" => {
  for (let i = STAGE_ORDER.indexOf(from) + 1; i < STAGE_ORDER.length; i++) {
    const id = STAGE_ORDER[i] as StageId;
    if (stageSize(id, s, ctx) > 0) return id;
  }
  return "done";
};

const RUNS = { numRuns: 150 };

describe("Property 23: reducer keeps state on a wrong pick and advances on a correct one", () => {
  it("keeps stage, accepted, and within on wrong or rejected events; advances on correct final picks; leave drops unaccepted picks", () => {
    fc.assert(
      fc.property(arbCase, arbBadNumberText, (c, badText) => {
        const result = c.plugin.calculate(c.fields);
        fc.pre(result.kind === "ok");
        const ctx: StepContext = { result: result as CalcOk, trails: c.trails, stages: c.stages };
        // Every pick-size stage needs a minimum answer to be reachable.
        fc.pre(
          c.stages.pickSize.every(
            (item) => minimumAnswer(ctx.result.candidates[item.candidatesOutput] ?? [], item.direction) !== null,
          ),
        );

        let state = initialStepState(c.calcId, "preset", c.method);
        let guard = 0;
        while (state.stage !== "done" && guard++ < 100) {
          const stage = state.stage;

          // Wrong or rejected events leave stage, accepted, and within unchanged.
          for (const bad of badEvents(state, ctx, badText)) {
            const next = stepReducer(state, bad, ctx);
            expect(next.stage).toBe(state.stage);
            expect(next.accepted).toEqual(state.accepted);
            expect(next.within).toEqual(state.within);
          }

          // Leave drops the unaccepted picks and keeps the accepted stages.
          const left = stepReducer(state, { type: "leave" }, ctx);
          expect(left.within).toEqual([]);
          expect(left.stage).toBe(state.stage);
          expect(left.accepted).toEqual(state.accepted);

          const final = state.within.length + 1 === stageSize(stage, state, ctx);
          const next = stepReducer(state, correctEvent(state, ctx), ctx);
          if (final) {
            expect(next.stage).toBe(nextOpenStage(stage, state, ctx));
            expect(next.within).toEqual([]);
            for (const id of STAGE_ORDER) {
              if (id !== stage) expect(next.accepted[id]).toEqual(state.accepted[id]);
            }
            expect(next.accepted[stage]).toHaveLength(stageSize(stage, state, ctx));
          } else {
            expect(next.stage).toBe(stage);
            expect(next.within).toHaveLength(state.within.length + 1);
            expect(next.accepted).toEqual(state.accepted);
          }
          state = next;
        }
        expect(state.stage).toBe("done");
      }),
      RUNS,
    );
  });
});
