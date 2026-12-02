// When the learner asks, Ghost Voltage works the open Guided drill by itself, one right pick at a
// time, so the learner can watch a worked example and then try it (founder change of Dec 1, 2026,
// job W1). This file holds the rules and GuidedScreen.tsx drives them.
import type { DrillRecord, MethodId } from "../model/types";
import { judgePick } from "./guided";
import { canCheck, optionsAt, treeFor } from "./stepEngine";
import type { Clock } from "./timer";

/** The wait for each word just said, in milliseconds. */
export const RUN_MS_PER_WORD = 450;

/** The shortest wait after a spoken line, in milliseconds. */
export const RUN_MIN_LINE_MS = 2500;

/** The wait while Audio is Off or the browser cannot speak, in milliseconds. */
export const RUN_QUIET_MS = 1500;

/** How long the ring marks an Option before the pick, in milliseconds. */
export const RUN_AIM_MS = 900;

/**
 * The value of the first Option at the open click that the Guided judge offers and calls correct.
 * Undefined when the path has ended or no Option at that click is correct.
 */
export function nextRightPick(
  drill: DrillRecord,
  method: MethodId,
  picks: readonly string[],
): string | undefined {
  const tree = treeFor(drill, method);
  if (canCheck(tree, picks)) return undefined;
  const depth = picks.length;
  const options = optionsAt(tree, picks, depth) ?? [];
  for (const option of options) {
    const judged = judgePick(drill, method, picks, depth, option.value);
    if (judged.offered && judged.verdict === "correct") return judged.node.value;
  }
  return undefined;
}

/** The number of words in the lines: joined by a space, split on white space, empty parts dropped. */
export function wordCount(lines: readonly string[]): number {
  return lines
    .join(" ")
    .split(/\s+/)
    .filter((w) => w !== "").length;
}

/** How long to wait after Ghost Voltage says these lines, so they can be read or heard. */
export function waitAfter(lines: readonly string[], speaking: boolean): number {
  if (!speaking) return RUN_QUIET_MS;
  return Math.max(RUN_MIN_LINE_MS, RUN_MS_PER_WORD * wordCount(lines));
}

/**
 * Calls act once, ms milliseconds from now, through the injected clock. The interval cancels
 * itself in its first call. The returned function cancels it early.
 */
export function after(clock: Clock, ms: number, act: () => void): () => void {
  const cancel = clock.setInterval(() => {
    cancel();
    act();
  }, ms);
  return cancel;
}
