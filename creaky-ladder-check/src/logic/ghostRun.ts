// Ghost Voltage's run in this pack. Pure rules only: the timing constants, when a spoken line is
// finished, and the picks the run plans for a drill. The pack has its own small run code.
import type { LadderDrill } from "../data/ladderDrills";
import { isRightPick, optionsAt, rightPicks } from "./pack";

/** The first pick comes no sooner than this after the ask line begins, in milliseconds. */
export const RUN_FIRST_PICK_MS = 1500;
/** How long the ring marks an option before the pick, in milliseconds. */
export const RUN_AIM_MS = 800;
/** The time between two picks, in milliseconds. */
export const RUN_PICK_GAP_MS = 1400;
/** The time from the wrong pick on purpose to the right pick, in milliseconds. */
export const RUN_WRONG_GAP_MS = 1600;
/** The least time the start line stays in the bubble while Audio is Off or the browser cannot speak. */
export const RUN_QUIET_MS = 5000;
/** The least time the ask line and the path line each stay in the bubble while Audio is Off or the browser cannot speak. */
export const RUN_LINE_QUIET_MS = 2500;
/** How often the run checks whether the line is finished, in milliseconds. */
export const RUN_POLL_MS = 100;
/** How long the rung may take to light before the end line is said anyway, in milliseconds. */
export const RUN_LIT_WAIT_MS = 6000;
/** How long Ghost Voltage keeps the sass mood after a wrong pick, in milliseconds. */
export const SASS_MS = 1500;
/** The wait for each word of a spoken line, in milliseconds. */
export const RUN_MS_PER_WORD = 450;
/** The shortest planned time for a spoken line, in milliseconds. */
export const RUN_MIN_LINE_MS = 2500;
/** The shortest time a spoken line is given before the run checks whether the voice has ended. */
export const RUN_SETTLE_MS = 500;
/** No voice says a word faster than this, in milliseconds. */
export const RUN_FLOOR_MS_PER_WORD = 150;

export function wordCount(line: string): number {
  return line.split(/\s+/).filter((w) => w !== "").length;
}

/** The planned time for a spoken line. */
export function plannedMs(line: string): number {
  return Math.max(RUN_MIN_LINE_MS, RUN_MS_PER_WORD * wordCount(line));
}

/**
 * True when a line that began `elapsedMs` ago is finished. Without a voice it is finished after `quietMs`.
 * With a voice it is finished when the voice is no longer busy (not before the settle time or the floor for
 * its words), and always after twice the planned time, so a voice that never ends cannot stall the run.
 */
export function lineDone(
  line: string,
  elapsedMs: number,
  speaking: boolean,
  busy: boolean,
  quietMs: number = RUN_QUIET_MS,
): boolean {
  if (!speaking) return elapsedMs >= quietMs;
  if (elapsedMs >= 2 * plannedMs(line)) return true;
  return elapsedMs >= Math.max(RUN_SETTLE_MS, RUN_FLOOR_MS_PER_WORD * wordCount(line)) && !busy;
}

export interface PlannedPick {
  readonly value: string;
  /** False for the one wrong pick on purpose. */
  readonly right: boolean;
}

/** The first option at a position that is not right for the picks made so far, or undefined. */
export function wrongOptionAt(drill: LadderDrill, picks: readonly string[], position: number): string | undefined {
  return optionsAt(drill, position).find((o) => !isRightPick(drill, picks, o.value))?.value;
}

/** Every right pick in order, with one wrong pick on purpose just before the right pick of the second contact. */
export function planPicks(drill: LadderDrill): readonly PlannedPick[] {
  const rights = rightPicks(drill);
  const plan: PlannedPick[] = [];
  rights.forEach((value, i) => {
    if (i === 1) {
      const wrong = wrongOptionAt(drill, rights.slice(0, 1), 1);
      if (wrong !== undefined) plan.push({ value: wrong, right: false });
    }
    plan.push({ value, right: true });
  });
  return plan;
}

/** The picks that stand after the plan is played: a wrong pick changes nothing, a right pick is added. */
export function picksAfter(drill: LadderDrill, plan: readonly PlannedPick[]): readonly string[] {
  let picks: readonly string[] = [];
  for (const p of plan) if (isRightPick(drill, picks, p.value)) picks = [...picks, p.value];
  return picks;
}

/** The wait before the pick at `index` of the plan, counted from the pick before it (or the ask line start). */
export function gapBefore(plan: readonly PlannedPick[], index: number): number {
  if (index === 0) return RUN_FIRST_PICK_MS;
  return plan[index - 1]?.right === false ? RUN_WRONG_GAP_MS : RUN_PICK_GAP_MS;
}
