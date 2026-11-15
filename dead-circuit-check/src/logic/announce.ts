/**
 * State-change announcement rule. Pure. No NEC values or wording.
 * Returns text for the polite live region, or null when nothing should be said.
 */

export type PartLimitState = "within" | "over";

/** One reported part of a result, for example "Box fill" or "Conductors". */
export interface PartState {
  key: string;
  label: string;
  state: PartLimitState;
}

function stateWords(state: PartLimitState): string {
  return state === "over" ? "over the limit" : "within the limit";
}

/**
 * null on first render (prev is null), and when no part changes between within and over.
 * Otherwise one sentence naming each part whose state changed.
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
    return `${p.label} is now ${stateWords(p.state)}.`;
  }
  const overParts = changed.filter((p) => p.state === "over").map((p) => p.label);
  const withinParts = changed.filter((p) => p.state === "within").map((p) => p.label);
  const clauses: string[] = [];
  if (overParts.length > 0) clauses.push(`${overParts.join(" and ")} now over the limit`);
  if (withinParts.length > 0) clauses.push(`${withinParts.join(" and ")} now within the limit`);
  return `${clauses.join(", ")}.`;
}
