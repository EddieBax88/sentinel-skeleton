// When the learner asks, Ghost Voltage works the open Guided drill by itself, one right pick at a
// time, so the learner can watch a worked example and then try it (founder change of Dec 1, 2026,
// job W1). This file holds the rules and GuidedScreen.tsx drives them.
import { nextTheme, type ThemeId } from "@sentinel/skeleton-core";
import type { DrillRecord, MethodId } from "../model/types";
import { judgePick } from "./guided";
import { canCheck, optionsAt, resolvePath, stepLabelAt, treeFor, type StepLabel } from "./stepEngine";
import type { Clock } from "./timer";

/** The wait for each word just said, in milliseconds. */
export const RUN_MS_PER_WORD = 450;

/** The shortest wait after a spoken line, in milliseconds. */
export const RUN_MIN_LINE_MS = 2500;

/** The wait while Audio is Off or the browser cannot speak, in milliseconds. */
export const RUN_QUIET_MS = 1200;

/** How long the ring marks an Option before the pick, in milliseconds. */
export const RUN_AIM_MS = 700;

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

// Ghost Voltage's presenter run (founder change of Dec 1, 2026, job W2). The picks stay silent and
// Ghost Voltage says three lines. Each line is given until the browser has finished it.

/** A short beat, in milliseconds: before the wrong pick the run makes on purpose, and before the finish line once the path is lit. */
export const RUN_BEAT_MS = 600;

/** How often the run checks whether Ghost Voltage has finished its line, in milliseconds. */
export const RUN_POLL_MS = 100;

/** The shortest time a spoken line is given before the run checks whether it has ended, in milliseconds. */
export const RUN_SETTLE_MS = 500;

/** No voice says a word faster than this, so a line is never called finished sooner than this for each word, in milliseconds. */
export const RUN_FLOOR_MS_PER_WORD = 150;

/** The room left around the run's action when the page follows it, in CSS pixels. */
export const RUN_FRAME_MARGIN = 16;

/**
 * The value of the first Option at the open click that the Guided judge offers and calls incorrect.
 * Undefined when the path has ended or no Option at that click is incorrect.
 */
export function nextWrongPick(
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
    if (judged.offered && judged.verdict === "incorrect") return judged.node.value;
  }
  return undefined;
}

/** True when the next right pick is the one that ends the path. */
export function isLastRightPick(
  drill: DrillRecord,
  method: MethodId,
  picks: readonly string[],
): boolean {
  const value = nextRightPick(drill, method, picks);
  if (value === undefined) return false;
  return canCheck(treeFor(drill, method), [...picks, value]);
}

/**
 * Whether the line Ghost Voltage started elapsedMs ago is finished. Without speech it is finished
 * after the quiet time. With speech it is finished once the browser is no longer busy, but not
 * before the settle time or the floor for its words (a voice that starts late is not cut off), and
 * always after twice the word wait (a voice that never ends cannot stop the run). quietMs is the
 * time a silent line is given; the long jobs line asks for RUN_JOBS_QUIET_MS.
 */
export function lineDone(
  line: string,
  elapsedMs: number,
  speaking: boolean,
  busy: boolean,
  quietMs: number = RUN_QUIET_MS,
): boolean {
  if (!speaking) return elapsedMs >= quietMs;
  if (elapsedMs >= 2 * waitAfter([line], true)) return true;
  return elapsedMs >= Math.max(RUN_SETTLE_MS, RUN_FLOOR_MS_PER_WORD * wordCount([line])) && !busy;
}

/**
 * Calls check every RUN_POLL_MS through the injected clock. The first time check returns true, the
 * interval cancels itself and done is called once. The returned function cancels it early.
 */
export function until(clock: Clock, check: () => boolean, done: () => void): () => void {
  const cancel = clock.setInterval(() => {
    if (!check()) return;
    cancel();
    done();
  }, RUN_POLL_MS);
  return cancel;
}

/**
 * How far the page must move down (a positive number) or up (a negative one), in CSS pixels, so the
 * range from top to bottom, both measured from the top edge of the view, is inside a view of that
 * height. A range taller than the view is placed with its top the margin below the top edge.
 */
export function frameShift(top: number, bottom: number, height: number): number {
  const m = RUN_FRAME_MARGIN;
  if (bottom - top + 2 * m <= height) {
    if (bottom + m > height) return bottom + m - height;
    if (top < 0) return top - m;
    return 0;
  }
  return top - m;
}

// The judge demo shows the three themes live (job of Dec 2026).

/** How long each theme shows during the demo's theme tour, in milliseconds. */
export const RUN_THEME_STEP_MS = 800;

/**
 * The themes the demo shows, in order, starting from the theme the page has: the next two, then
 * the page's own theme again. From dark that is light, high-contrast, dark.
 */
export function themeTour(start: ThemeId): ThemeId[] {
  const second = nextTheme(start);
  return [second, nextTheme(second), start];
}

// The jobs line (Commit 4, Dec 2, 2026) comes right after the start line. While it is said, the
// run's other right picks before the last one are spread evenly across it.

/** The least time the jobs line stays in the bubble while Audio is Off or the browser cannot speak, in milliseconds. */
export const RUN_JOBS_QUIET_MS = 5000;

/** The time per word the run plans for when a voice says the jobs line, in milliseconds. */
export const RUN_JOBS_PLAN_MS_PER_WORD = 300;

/** How many right picks come before the last one, counting from these picks. Zero when the next right pick is the last. */
export function rightPicksBeforeLast(
  drill: DrillRecord,
  method: MethodId,
  picks: readonly string[],
): number {
  let now = [...picks];
  let count = 0;
  for (let guard = 0; guard < 64; guard += 1) {
    const value = nextRightPick(drill, method, now);
    if (value === undefined || isLastRightPick(drill, method, now)) return count;
    now = [...now, value];
    count += 1;
  }
  return count;
}

/** The time the run plans for the jobs line, over which the picks are spaced, in milliseconds. */
export function jobsLineSpan(line: string, speaking: boolean): number {
  if (!speaking) return RUN_JOBS_QUIET_MS;
  return Math.max(RUN_JOBS_QUIET_MS, RUN_JOBS_PLAN_MS_PER_WORD * wordCount([line]));
}

/**
 * When, in milliseconds after the jobs line began, the pick number k (1 to n) is made, so n picks
 * fall evenly inside the line and none at its very start or very end.
 */
export function jobsPickAt(k: number, n: number, span: number): number {
  return Math.round((k * span) / (n + 1));
}

// Commit 6 (Dec 2, 2026): the picks follow the talk. Five founder lines explain what each click is.

/** The least time each of the five explaining lines stays in the bubble while Audio is Off or the browser cannot speak, in milliseconds. */
export const RUN_LINE_QUIET_MS = 2500;

/** The lines that explain a click, in the order the run says them. */
export type ExplainBeat = "method" | "keyword" | "index" | "section";

/** One right pick of the run: its value and the label of the step that owns its click. */
export interface PlannedPick {
  readonly value: string;
  readonly label: StepLabel;
}

/** Every right pick of the drill with the method, in click order, each with its step label. */
export function rightPath(drill: DrillRecord, method: MethodId): PlannedPick[] {
  const values: string[] = [];
  for (let guard = 0; guard < 64; guard += 1) {
    const value = nextRightPick(drill, method, values);
    if (value === undefined) break;
    values.push(value);
  }
  const nodes = resolvePath(treeFor(drill, method), values) ?? [];
  return values.map((value, depth) => ({ value, label: stepLabelAt(nodes, depth) }));
}

/**
 * For each line that is said as a contact closes, the place in the path of the pick whose closing
 * starts the line. The Keyword line follows the first Keyword pick, the Index line the last Index
 * pick (the Index step has two clicks), the Section line the first Section pick. A line has no
 * owner when the drill has no such pick, when it is the last pick of the path (it stays for the
 * lit end), or when it was made before the run began (from is the number of picks at the start).
 */
export function lineOwners(
  path: readonly PlannedPick[],
  from: number,
): Partial<Record<"keyword" | "index" | "section", number>> {
  const last = path.length - 1;
  const usable = (i: number) => (i >= from && i < last ? i : undefined);
  const first = (label: StepLabel) => path.findIndex((p) => p.label === label);
  const lastOf = (label: StepLabel) => path.map((p) => p.label).lastIndexOf(label);
  const out: Partial<Record<"keyword" | "index" | "section", number>> = {};
  const k = first("keyword") >= 0 ? usable(first("keyword")) : undefined;
  const i = lastOf("index") >= 0 ? usable(lastOf("index")) : undefined;
  const c = first("section") >= 0 ? usable(first("section")) : undefined;
  if (k !== undefined) out.keyword = k;
  if (i !== undefined) out.index = i;
  if (c !== undefined) out.section = c;
  return out;
}
