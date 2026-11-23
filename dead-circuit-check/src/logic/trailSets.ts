// Trail helpers: method availability, the row model, keyword grading, and grading input.
// Pure functions. The app grades the keyword itself; Core `gradeTrail` ignores it.

import type { CodeTrail, DrillDef, TrailLevel, UserPick } from "@sentinel/skeleton-core";
import type { TrailSet } from "../data/types";
import { FIXED } from "../copy/strings";

export type Method = "index" | "toc";

/** The two method names. Neither carries a step count. */
export const METHOD_LABELS: Readonly<Record<Method, string>> = {
  index: FIXED.methodIndex,
  toc: FIXED.methodToc,
};

/** Index Keyword Lookup first when the set has an Index route; Table of Contents Lookup always. */
export function availableMethods(set: TrailSet): readonly Method[] {
  return set.index !== undefined ? ["index", "toc"] : ["toc"];
}

/** The first available method. */
export function defaultMethod(set: TrailSet): Method {
  return availableMethods(set)[0] as Method;
}

/** The trail for a method, or the Table of Contents trail when that method is not available. */
export function trailFor(set: TrailSet, method: Method): CodeTrail {
  return method === "index" && set.index !== undefined ? set.index : set.toc;
}

export type TrailRow =
  | { readonly kind: "keyword"; readonly answer: string }
  | { readonly kind: "step"; readonly level: TrailLevel; readonly answer: string };

/**
 * Rows for a trail: the keyword first, then every step of the trail in order.
 * A part row appears only when the trail has a part step.
 */
export function trailRows(trail: CodeTrail): readonly TrailRow[] {
  const rows: TrailRow[] = [{ kind: "keyword", answer: trail.keyword }];
  for (const leg of trail.legs) {
    for (const step of leg) rows.push({ kind: "step", level: step.level, answer: step.value });
  }
  return rows;
}

const KEYWORD_NAME = "Keyword";

function levelName(level: string): string {
  return level.charAt(0).toUpperCase() + level.slice(1);
}

/** The name a row shows: "Keyword" for the keyword row, else the capitalized level. */
export function rowLabel(row: TrailRow): string {
  return row.kind === "keyword" ? KEYWORD_NAME : levelName(row.level);
}

/** Rows for the selected method of a set. */
export function rowsFor(set: TrailSet, method: Method): readonly TrailRow[] {
  return trailRows(trailFor(set, method));
}

const normalize = (value: string): string => value.trim().toLowerCase();

/** Keyword grading: trim and lower case, then compare. */
export function gradeKeyword(pick: string, trail: CodeTrail): boolean {
  return normalize(pick) === normalize(trail.keyword);
}

/**
 * Builds the `gradeTrail` input from the user's step picks, in row order.
 * The keyword is not included. No part pick is added for the user; a part pick
 * exists only when the caller passes one from a part row.
 */
export function gradingInput(
  trail: CodeTrail,
  stepPicks: readonly UserPick[],
): { readonly drill: DrillDef; readonly picks: readonly UserPick[] } {
  return { drill: { trails: [trail] }, picks: stepPicks.map((p) => ({ level: p.level, value: p.value })) };
}
