// Ghost Voltage's judge demo in "Work it step by step" (job of Dec 2026). Pure rules only: the
// timing constants, when a spoken line is finished, and the right event for each open Stage.
// The pacing rules match the presenter run of Midnight Code Hunt: a line is never called finished
// before the voice is done, a silent page waits a fixed time, and a voice that never ends cannot
// stall the run.
import type { Candidate } from "./calc/result";
import { minimumAnswer } from "./minimumAnswer";
import type { StepContext, StepEvent, StepState } from "./stageEngine";
import { trailFor, trailRows } from "./trailSets";

/** The wait for each word just said, in milliseconds. */
export const RUN_MS_PER_WORD = 450;
/** The shortest wait after a spoken line, in milliseconds. */
export const RUN_MIN_LINE_MS = 2500;
/** The wait for a line while Audio is Off or the browser cannot speak, in milliseconds. */
export const RUN_QUIET_MS = 1200;
/**
 * The shortest time a run line stays in Ghost Voltage's bubble while Audio is Off or the browser cannot
 * speak, in milliseconds. It changes only what the bubble shows, never when a pick happens.
 */
export const RUN_HOLD_MS = 2500;
/** The gap before the ring marks the next Option, in milliseconds. */
export const RUN_GAP_MS = 1000;
/** How long the ring marks an Option before the pick, in milliseconds. */
export const RUN_AIM_MS = 800;
/** The time between two typed characters of the number, in milliseconds. */
export const RUN_TYPE_MS = 140;
/** How often the run checks whether Ghost Voltage has finished its line, in milliseconds. */
export const RUN_POLL_MS = 100;
/** The shortest time a spoken line is given before the run checks whether it has ended, in milliseconds. */
export const RUN_SETTLE_MS = 500;
/** No voice says a word faster than this, in milliseconds. */
export const RUN_FLOOR_MS_PER_WORD = 150;

/** The number of words in a line, split on white space. */
export function wordCount(line: string): number {
  return line.split(/\s+/).filter((w) => w !== "").length;
}

/** How long to wait after a line, so it can be read or heard. */
export function waitAfter(line: string, speaking: boolean): number {
  if (!speaking) return RUN_QUIET_MS;
  return Math.max(RUN_MIN_LINE_MS, RUN_MS_PER_WORD * wordCount(line));
}

/**
 * Whether the line started elapsedMs ago is finished. Without speech it is finished after the quiet
 * time. With speech it is finished once the browser is no longer busy, but not before the settle
 * time or the floor for its words, and always after twice the word wait.
 */
export function lineDone(
  line: string,
  elapsedMs: number,
  speaking: boolean,
  busy: boolean,
  quietMs: number = RUN_QUIET_MS,
): boolean {
  if (!speaking) return elapsedMs >= quietMs;
  if (elapsedMs >= 2 * waitAfter(line, true)) return true;
  return elapsedMs >= Math.max(RUN_SETTLE_MS, RUN_FLOOR_MS_PER_WORD * wordCount(line)) && !busy;
}

/**
 * How much longer a silent run line stays in the bubble after the line is finished: the bubble keeps it
 * for the quiet time, and for RUN_HOLD_MS if the quiet time is shorter. With a voice the line leaves the
 * bubble as soon as it is finished, so the answer is 0.
 */
export function bubbleHoldLeft(elapsedMs: number, speaking: boolean, quietMs: number = RUN_QUIET_MS): number {
  if (speaking) return 0;
  return Math.max(0, Math.max(quietMs, RUN_HOLD_MS) - elapsedMs);
}

/**
 * The least time each of the two long run lines (the skeleton line and the Kiro line, Commit 4) stays in
 * the bubble, and counts as not finished, while Audio is Off or the browser cannot speak, in milliseconds.
 */
export const RUN_LONG_QUIET_MS = 5000;

/** The first key the calculator used for one used-key output (exact entry, else `<output>:<key>`). */
function usedKey(ctx: StepContext, output: string): string {
  const used = ctx.result.usedKeys;
  const exact = used[output];
  if (exact !== undefined) return exact;
  const hit = Object.keys(used).find((k) => k.startsWith(`${output}:`));
  return hit === undefined ? "" : (used[hit] as string);
}

/** The number to type for Do the math: the calculator's own value at the stage's precision. */
export function demoNumberText(ctx: StepContext): string | null {
  const value = ctx.result.numbers[ctx.stages.doMath.targetOutput];
  if (value === undefined || !Number.isFinite(value)) return null;
  return String(Number(value.toFixed(ctx.stages.doMath.precision.decimals)));
}

/**
 * The right event for the open Stage, from the calculator's own result, or null when the flow is
 * done or the Stage has no right answer. Applying it with the stage reducer, over and over, ends
 * the flow with every verdict correct.
 */
export function nextDemoEvent(state: StepState, ctx: StepContext): StepEvent | null {
  const i = state.within.length;
  switch (state.stage) {
    case "findRule": {
      const row = trailRows(trailFor(ctx.trails, state.method))[i];
      if (row === undefined) return null;
      return { type: "pick", pickId: row.kind === "keyword" ? "keyword" : row.level, value: row.answer };
    }
    case "lookUp": {
      const item = ctx.stages.lookUp[i];
      if (item === undefined) return null;
      return { type: "pick", pickId: item.id, value: usedKey(ctx, item.usedKeyOutput) };
    }
    case "doMath": {
      const text = demoNumberText(ctx);
      return text === null ? null : { type: "submitNumber", text };
    }
    case "pickSize": {
      const item = ctx.stages.pickSize[i];
      if (item === undefined) return null;
      const cands: readonly Candidate[] = ctx.result.candidates[item.candidatesOutput] ?? [];
      const best = minimumAnswer(cands, item.direction);
      return best === null ? null : { type: "pick", pickId: item.id, value: best.key };
    }
    default:
      return null;
  }
}

/** The text typed so far after n characters. */
export function typedSoFar(text: string, n: number): string {
  return text.slice(0, Math.max(0, Math.min(n, text.length)));
}
