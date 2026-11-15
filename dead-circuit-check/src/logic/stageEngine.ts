// Step-by-step stage engine: pure checkers and a pure reducer.
// No timer, no clock, no storage. Every check asks the calculator's own output
// (or Core `gradeTrail`), so step mode cannot disagree with the Live calculator.

import { gradeTrail } from "@sentinel/skeleton-core";
import type { TrailLevel } from "@sentinel/skeleton-core";
import type { StageBlock, TrailSet } from "../data/types";
import { PROSE } from "../copy/strings";
import type { CalcResult } from "./calc/result";
import { judgeSize } from "./minimumAnswer";
import { parseTypedNumber, sameNumber } from "./numberCompare";
import { gradeKeyword, gradingInput, trailFor, trailRows } from "./trailSets";
import type { Method } from "./trailSets";

export type StageId = "findRule" | "lookUp" | "doMath" | "pickSize";
export const STAGE_ORDER: readonly StageId[] = ["findRule", "lookUp", "doMath", "pickSize"];
/** Stage names carry no ordinal. */
export const STAGE_NAMES: Record<StageId, string> = {
  findRule: "Find the rule",
  lookUp: "Look up the value",
  doMath: "Do the math",
  pickSize: "Pick the size",
};

export type Feedback =
  | { kind: "none" }
  /** `why` is the Preset's Why_Sentence for the stage just finished, only when the founder wrote one. */
  | { kind: "correct"; why?: string }
  | { kind: "wrong"; message: string }
  | { kind: "notMinimum"; message: string }
  | { kind: "rejected"; message: string };

export type StepState = {
  calcId: string;
  presetKey: string;
  method: Method;
  stage: StageId | "done";
  accepted: Partial<Record<StageId, readonly string[]>>;
  /** Picks accepted so far in the open stage. */
  within: readonly string[];
  feedback: Feedback;
};

export type StepEvent =
  | { type: "pick"; pickId: string; value: string }
  | { type: "submitNumber"; text: string }
  | { type: "setMethod"; method: Method }
  | { type: "leave" };

export type CalcOk = Extract<CalcResult, { kind: "ok" }>;

export type StepContext = {
  /** Calculator result for the preset's fields. */
  result: CalcOk;
  trails: TrailSet;
  stages: StageBlock;
  /** The Preset's Why_Sentences; read only when present. */
  why?: Partial<Record<StageId, string>>;
};

/** Outcome of checking one event against the open stage. */
export type CheckOutcome =
  | { verdict: "correct" }
  | { verdict: "wrong"; message: string }
  | { verdict: "notMinimum"; message: string }
  | { verdict: "rejected"; message: string };

const WRONG_MESSAGE = "That is not it. Try again.";

export function initialStepState(calcId: string, presetKey: string, method: Method): StepState {
  return { calcId, presetKey, method, stage: "findRule", accepted: {}, within: [], feedback: { kind: "none" } };
}

/** How many picks the stage needs. Do the math is one typed number. */
export function stageSize(stage: StageId, state: Pick<StepState, "method">, ctx: StepContext): number {
  switch (stage) {
    case "findRule":
      return trailRows(trailFor(ctx.trails, state.method)).length;
    case "lookUp":
      return ctx.stages.lookUp.length;
    case "doMath":
      return 1;
    case "pickSize":
      return ctx.stages.pickSize.length;
  }
}

/**
 * Keys the calculator used for one `usedKeyOutput`. An exact `usedKeys` entry wins;
 * otherwise every `<output>:<key>` entry counts (for example `conductor:<key>`).
 */
function usedKeysFor(result: CalcOk, output: string): string[] {
  const exact = result.usedKeys[output];
  if (exact !== undefined) return [exact];
  const prefix = `${output}:`;
  return Object.keys(result.usedKeys)
    .filter((k) => k.startsWith(prefix))
    .map((k) => result.usedKeys[k] as string);
}

const sameText = (a: string, b: string): boolean => a.trim().toLowerCase() === b.trim().toLowerCase();

function checkFindRule(s: StepState, e: { pickId: string; value: string }, ctx: StepContext): CheckOutcome {
  const trail = trailFor(ctx.trails, s.method);
  const rows = trailRows(trail);
  const i = s.within.length;
  const row = rows[i];
  if (row === undefined) return { verdict: "wrong", message: WRONG_MESSAGE };
  const rowId = row.kind === "keyword" ? "keyword" : row.level;
  if (e.pickId !== rowId) return { verdict: "wrong", message: WRONG_MESSAGE };
  if (row.kind === "keyword") {
    return gradeKeyword(e.value, trail) ? { verdict: "correct" } : { verdict: "wrong", message: WRONG_MESSAGE };
  }
  // Earlier accepted step picks (rows 1..i-1) plus this one, graded by Core.
  const picks = [
    ...s.within.slice(1).map((value, k) => ({ level: (rows[k + 1] as { level: TrailLevel }).level, value })),
    { level: row.level, value: e.value },
  ];
  const input = gradingInput(trail, picks);
  const graded = gradeTrail(input.drill, input.picks);
  const ok = graded.stepResults.slice(0, picks.length).every((r) => r.verdict === "correct");
  return ok ? { verdict: "correct" } : { verdict: "wrong", message: WRONG_MESSAGE };
}

function checkLookUp(s: StepState, e: { pickId: string; value: string }, ctx: StepContext): CheckOutcome {
  const item = ctx.stages.lookUp[s.within.length];
  if (item === undefined || e.pickId !== item.id) return { verdict: "wrong", message: WRONG_MESSAGE };
  const ok = usedKeysFor(ctx.result, item.usedKeyOutput).some((k) => sameText(k, e.value));
  return ok ? { verdict: "correct" } : { verdict: "wrong", message: WRONG_MESSAGE };
}

function checkDoMath(text: string, ctx: StepContext): CheckOutcome {
  const parsed = parseTypedNumber(text);
  if (!parsed.ok) return { verdict: "rejected", message: parsed.message };
  const expected = ctx.result.numbers[ctx.stages.doMath.targetOutput];
  if (expected === undefined || !Number.isFinite(expected)) return { verdict: "wrong", message: WRONG_MESSAGE };
  return sameNumber(parsed.value, expected, ctx.stages.doMath.precision.decimals)
    ? { verdict: "correct" }
    : { verdict: "wrong", message: WRONG_MESSAGE };
}

function checkPickSize(s: StepState, e: { pickId: string; value: string }, ctx: StepContext): CheckOutcome {
  const item = ctx.stages.pickSize[s.within.length];
  if (item === undefined || e.pickId !== item.id) return { verdict: "wrong", message: WRONG_MESSAGE };
  const cands = ctx.result.candidates[item.candidatesOutput] ?? [];
  const verdict = judgeSize(cands, item.direction, e.value);
  if (verdict === "minimum") return { verdict: "correct" };
  if (verdict === "fitsNotMinimum") {
    return {
      verdict: "notMinimum",
      message: item.direction === "min" ? PROSE.pickSizeSmallest : PROSE.pickSizeLargest,
    };
  }
  return { verdict: "wrong", message: WRONG_MESSAGE };
}

/**
 * Checks one event against the open stage. Returns null when the event does not apply
 * (the flow is done, or the event kind does not belong to the open stage).
 */
export function checkPick(s: StepState, e: StepEvent, ctx: StepContext): CheckOutcome | null {
  if (s.stage === "done") return null;
  if (e.type === "pick") {
    switch (s.stage) {
      case "findRule":
        return checkFindRule(s, e, ctx);
      case "lookUp":
        return checkLookUp(s, e, ctx);
      case "pickSize":
        return checkPickSize(s, e, ctx);
      default:
        return null;
    }
  }
  if (e.type === "submitNumber" && s.stage === "doMath") return checkDoMath(e.text, ctx);
  return null;
}

/** First stage after `from` that has at least one pick to make, or "done". */
function nextStage(from: StageId, s: Pick<StepState, "method">, ctx: StepContext): StageId | "done" {
  for (let i = STAGE_ORDER.indexOf(from) + 1; i < STAGE_ORDER.length; i++) {
    const id = STAGE_ORDER[i] as StageId;
    if (stageSize(id, s, ctx) > 0) return id;
  }
  return "done";
}

export function stepReducer(s: StepState, e: StepEvent, ctx: StepContext): StepState {
  if (e.type === "leave") {
    return { ...s, within: [], feedback: { kind: "none" } };
  }
  if (e.type === "setMethod") {
    if (e.method === s.method) return s;
    // A different method means a different trail, so picks of the open Find the rule stage no longer apply.
    return s.stage === "findRule"
      ? { ...s, method: e.method, within: [], feedback: { kind: "none" } }
      : { ...s, method: e.method, feedback: { kind: "none" } };
  }

  const outcome = checkPick(s, e, ctx);
  if (outcome === null || s.stage === "done") return s;

  if (outcome.verdict !== "correct") {
    return { ...s, feedback: { kind: outcome.verdict, message: outcome.message } };
  }

  const stage = s.stage;
  const value = e.type === "pick" ? e.value : e.type === "submitNumber" ? e.text.trim() : "";
  const within = [...s.within, value];
  if (within.length < stageSize(stage, s, ctx)) {
    return { ...s, within, feedback: { kind: "correct" } };
  }
  const why = ctx.why?.[stage];
  return {
    ...s,
    stage: nextStage(stage, s, ctx),
    accepted: { ...s.accepted, [stage]: within },
    within: [],
    feedback: why !== undefined && why.length > 0 ? { kind: "correct", why } : { kind: "correct" },
  };
}
