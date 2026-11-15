// Stage engine example tests. Fixture data only; no NEC value lives here.
// Validates: Requirements 13.5, 13.6, 13.12, 13.13, 13.14, 13.16, 21.4, 21.12, 23.3

import { describe, expect, it } from "vitest";
import type { StageBlock, TrailSet } from "../data/types";
import { PROSE } from "../copy/strings";
import type { Candidate } from "./calc/result";
import { availableMethods } from "./trailSets";
import { initialStepState, stepReducer, STAGE_NAMES, STAGE_ORDER } from "./stageEngine";
import type { CalcOk, StepContext, StepState } from "./stageEngine";
import { buildOptions, WRONG_OPTION_CAP } from "./options";
import { fixtures } from "../../test/support/arbitraries";

const base = fixtures.boxFill;
const method = availableMethods(base.trails)[0] as StepState["method"];

const cands: Candidate[] = [
  { key: "small", order: 1, status: "within" },
  { key: "mid", order: 2, status: "within" },
  { key: "big", order: 3, status: "within" },
  { key: "huge", order: 4, status: "over" },
] as Candidate[];

function makeCtx(direction: "min" | "max", why?: StepContext["why"]): StepContext {
  const stages: StageBlock = {
    ...base.stages,
    pickSize: [{ id: "size", prompt: "Pick one", candidatesOutput: "sizes", direction }],
  };
  const result: CalcOk = {
    kind: "ok",
    calcId: base.calcId,
    overall: null,
    parts: [],
    numbers: { [base.stages.doMath.targetOutput]: 35 },
    usedKeys: {},
    candidates: { sizes: cands },
  };
  return { result, trails: base.trails as TrailSet, stages, ...(why ? { why } : {}) };
}

const at = (stage: StepState["stage"]): StepState => ({
  ...initialStepState(base.calcId, "preset", method),
  stage,
});

const doMath = (s: StepState, text: string, ctx: StepContext) =>
  stepReducer(s, { type: "submitNumber", text }, ctx);

describe("stage engine examples", () => {
  it("returns a Why_Sentence only when the Preset has one", () => {
    const withWhy = doMath(at("doMath"), "35", makeCtx("min", { doMath: "Because fixture." }));
    expect(withWhy.feedback).toEqual({ kind: "correct", why: "Because fixture." });

    const without = doMath(at("doMath"), "35", makeCtx("min"));
    expect(without.feedback).toEqual({ kind: "correct" });
    expect("why" in without.feedback).toBe(false);

    const empty = doMath(at("doMath"), "35", makeCtx("min", { doMath: "" }));
    expect(empty.feedback).toEqual({ kind: "correct" });
  });

  it("holds no time or best time in state or feedback", () => {
    const ctx = makeCtx("min");
    const states = [
      initialStepState(base.calcId, "preset", method),
      doMath(at("doMath"), "35", ctx),
      doMath(at("doMath"), "99", ctx),
      doMath(at("doMath"), "abc", ctx),
      stepReducer(at("pickSize"), { type: "pick", pickId: "size", value: "small" }, ctx),
    ];
    for (const s of states) {
      const keys = [...Object.keys(s), ...Object.keys(s.feedback), ...Object.keys(s.accepted)];
      for (const k of keys) expect(k).not.toMatch(/time|best|elapsed|clock|timer/i);
      for (const v of Object.values(s)) expect(typeof v).not.toBe("function");
    }
  });

  it('accepts "35", "35.0", and "35.00" alike', () => {
    const ctx = makeCtx("min");
    for (const text of ["35", "35.0", "35.00"]) {
      const next = doMath(at("doMath"), text, ctx);
      expect(next.feedback.kind).toBe("correct");
      expect(next.stage).toBe("pickSize");
      expect(next.accepted.doMath).toEqual([text]);
    }
    expect(doMath(at("doMath"), "36", ctx).feedback.kind).toBe("wrong");
  });

  it("gives a different helpful line for the smallest and largest directions", () => {
    const small = stepReducer(at("pickSize"), { type: "pick", pickId: "size", value: "mid" }, makeCtx("min"));
    const large = stepReducer(at("pickSize"), { type: "pick", pickId: "size", value: "mid" }, makeCtx("max"));
    expect(small.feedback).toEqual({ kind: "notMinimum", message: PROSE.pickSizeSmallest });
    expect(large.feedback).toEqual({ kind: "notMinimum", message: PROSE.pickSizeLargest });
    expect(PROSE.pickSizeSmallest).not.toBe(PROSE.pickSizeLargest);
  });

  it("offers at most three wrong options", () => {
    const pool = ["a", "b", "c", "d", "e", "f", "g"].map((value) => ({ value }));
    const opts = buildOptions("right", pool, "seed");
    expect(WRONG_OPTION_CAP).toBe(3);
    expect(opts.values.filter((v) => v !== "right").length).toBeLessThanOrEqual(3);
    expect(opts.values).toContain("right");
  });

  it("carries no number in the Stage names", () => {
    expect(STAGE_ORDER.length).toBeGreaterThan(0);
    for (const id of STAGE_ORDER) {
      expect(STAGE_NAMES[id]).not.toMatch(/\d/);
      expect(STAGE_NAMES[id]).not.toMatch(/\b(one|two|three|four|first|second|third|fourth|step)\b/i);
    }
  });
});
