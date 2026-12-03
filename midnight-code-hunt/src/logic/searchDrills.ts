import type { DrillEntry } from "./filterDrills";

/** The typed words: trimmed, split on spaces, lower case. Empty when nothing but spaces was typed. */
export function searchWords(typed: string): string[] {
  return typed
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter((word) => word !== "");
}

/**
 * Whether a drill matches: every typed word is found in the drill's label, question, or citation, or in
 * the words of its id (the id split on hyphens), whatever the letter case. Reads only the drill already
 * in memory.
 */
export function drillMatches(entry: DrillEntry, words: readonly string[]): boolean {
  const { drill } = entry;
  const idWords = drill.def.id.split("-").join(" ");
  const haystack = `${drill.def.label}\n${drill.question}\n${drill.citation}\n${idWords}`.toLowerCase();
  return words.every((word) => haystack.includes(word));
}

/**
 * The drills the picker shows for the typed text. Pure: a subset of `entries` in the same order, and
 * all of them when the box is empty. Never saved, never sent anywhere.
 */
export function searchDrills(entries: readonly DrillEntry[], typed: string): readonly DrillEntry[] {
  const words = searchWords(typed);
  return words.length === 0 ? entries : entries.filter((entry) => drillMatches(entry, words));
}
