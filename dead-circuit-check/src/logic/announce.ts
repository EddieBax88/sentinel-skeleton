/**
 * State-change announcement rule. Pure. No NEC values or wording.
 * Returns text for the polite live region, or null when nothing should be said.
 */

import { STATUS_WORDS, type StatusRule } from "../copy/strings";

export type PartLimitState = "within" | "over";

/** One reported part of a result, for example "Box fill" or "Conductors". */
export interface PartState {
  key: string;
  label: string;
  state: PartLimitState;
  /** Which rule the part is checked against. Missing means the main limit. */
  rule?: StatusRule;
}

function stateWords(state: PartLimitState): string {
  return state === "over" ? "over the limit" : "within the limit";
}

const isLimit = (p: PartState): boolean => p.rule === undefined || p.rule === "limit";

/**
 * null on first render (prev is null), and when no part changes between within and over.
 * Otherwise one sentence naming each part whose state changed. A part checked against a
 * minimum or maximum is named with its own status word.
 */
export function announcement(prev: PartState[] | null, next: PartState[]): string | null {
  if (prev === null) return null;
  const before = new Map(prev.map((p) => [p.key, p.state] as const));
  const changed = next.filter((p) => {
    const was = before.get(p.key);
    return was !== undefined && was !== p.state;
  });
  if (changed.length === 0) return null;
  if (changed.length === 1) {
    const p = changed[0];
    if (!isLimit(p)) return `${p.label}: ${STATUS_WORDS[p.rule as StatusRule][p.state]}.`;
    return `${p.label} is now ${stateWords(p.state)}.`;
  }
  const limited = changed.filter(isLimit);
  const overParts = limited.filter((p) => p.state === "over").map((p) => p.label);
  const withinParts = limited.filter((p) => p.state === "within").map((p) => p.label);
  const clauses: string[] = [];
  if (overParts.length > 0) clauses.push(`${overParts.join(" and ")} now over the limit`);
  if (withinParts.length > 0) clauses.push(`${withinParts.join(" and ")} now within the limit`);
  for (const p of changed.filter((q) => !isLimit(q))) {
    clauses.push(`${p.label}: ${STATUS_WORDS[p.rule as StatusRule][p.state]}`);
  }
  return `${clauses.join(", ")}.`;
}
