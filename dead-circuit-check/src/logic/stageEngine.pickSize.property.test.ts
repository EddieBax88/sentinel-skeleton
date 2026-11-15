// Feature: dead-circuit-check, Property 21: Minimum-answer rule in Pick the size
// **Validates: Requirements 13.9, 13.10, 23.1, 23.2, 23.3, 23.4, 23.5, 23.8**
// Fixture-built arbitraries only. No NEC value lives here.

import { describe, expect, it } from "vitest";
import * as fc from "fast-check";
import type { StageBlock, TrailSet } from "../data/types";
import { PROSE } from "../copy/strings";
import type { Candidate } from "./calc/result";
import { judgeSize } from "./minimumAnswer";
import type { Direction } from "./minimumAnswer";
import { availableMethods } from "./trailSets";
import { initialStepState, stepReducer } from "./stageEngine";
import type { CalcOk, StepContext, StepState } from "./stageEngine";
import { arbCandidates } from "../../test/support/arbitraries.stage";
import { fixtures } from "../../test/support/arbitraries";

const arbDirection: fc.Arbitrary<Direction> = fc.constantFrom<Direction>("min", "max");

const RUNS = { numRuns: 150 };
const UNKNOWN_KEY = "no-such-size";

/** Reference model: first within-limit entry (list order) holding the extreme order. */
function expectedMinimumKey(cands: readonly Candidate[], direction: Direction): string | null {
  const fit = cands.filter((c) => c.status === "within");
  if (fit.length === 0) return null;
  const extreme = direction === "min" ? Math.min(...fit.map((c) => c.order)) : Math.max(...fit.map((c) => c.order));
  return (fit.find((c) => c.order === extreme) as Candidate).key;
}

function contextFor(cands: readonly Candidate[], direction: Direction): StepContext {
  const base = fixtures.boxFill;
  const stages: StageBlock = {
    ...base.stages,
    pickSize: [{ id: "size", prompt: "Pick one", candidatesOutput: "sizes", direction }],
  };
  const result: CalcOk = {
    kind: "ok",
    calcId: base.calcId,
    overall: null,
    parts: [],
    numbers: {},
    usedKeys: {},
    candidates: { sizes: cands },
  };
  return { result, trails: base.trails as TrailSet, stages };
}

function openState(): StepState {
  const method = availableMethods(fixtures.boxFill.trails)[0] as StepState["method"];
  return {
    ...initialStepState(fixtures.boxFill.calcId, "preset", method),
    stage: "pickSize",
    accepted: { findRule: ["a"], lookUp: ["b"], doMath: ["1"] },
  };
}

describe("Property 21: minimum-answer rule in Pick the size", () => {
  it("judgeSize marks the minimum, other within-limit keys, and over-limit or unknown keys", () => {
    fc.assert(
      fc.property(arbCandidates, arbDirection, (cands, direction) => {
        const best = expectedMinimumKey(cands, direction);
        for (const c of cands) {
          const v = judgeSize(cands, direction, c.key);
          if (c.status === "over") expect(v).toBe("wrong");
          else expect(v).toBe(c.key === best ? "minimum" : "fitsNotMinimum");
        }
        expect(judgeSize(cands, direction, UNKNOWN_KEY)).toBe("wrong");
      }),
      RUNS,
    );
  });

  it("the reducer advances only on the minimum and keeps stage and accepted otherwise", () => {
    fc.assert(
      fc.property(arbCandidates, arbDirection, (cands, direction) => {
        const ctx = contextFor(cands, direction);
        const best = expectedMinimumKey(cands, direction);
        const start = openState();
        const keys = [...cands.map((c) => c.key), UNKNOWN_KEY];
        for (const key of keys) {
          const next = stepReducer(start, { type: "pick", pickId: "size", value: key }, ctx);
          const verdict = judgeSize(cands, direction, key);
          if (verdict === "minimum") {
            expect(key).toBe(best);
            expect(next.stage).toBe("done");
            expect(next.accepted.pickSize).toEqual([key]);
            expect(next.feedback.kind).toBe("correct");
          } else {
            expect(next.stage).toBe("pickSize");
            expect(next.accepted).toEqual(start.accepted);
            expect(next.within).toEqual(start.within);
            if (verdict === "fitsNotMinimum") {
              expect(next.feedback).toEqual({
                kind: "notMinimum",
                message: direction === "min" ? PROSE.pickSizeSmallest : PROSE.pickSizeLargest,
              });
            } else {
              expect(next.feedback.kind).toBe("wrong");
            }
          }
        }
      }),
      RUNS,
    );
  });
});
