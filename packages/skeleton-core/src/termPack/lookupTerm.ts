import type { LearnerResult, NoWordingResult, TermPack, WordingResult } from "./types.js";

const WHITE_SPACE_ENDS = /^\p{White_Space}+|\p{White_Space}+$/gu;

/** The one result that means no checked wording. Shared and frozen. */
const NO_WORDING_RESULT: NoWordingResult = Object.freeze({ found: false as const });

/**
 * Look up checked wording for an exact English term.
 *
 * Trims Unicode White_Space at both ends only, then compares with ===.
 * Returns a wording result only when exactly one entry has the term, status
 * "found", checked true, and text wording. Never throws, never mutates the pack.
 */
export function lookupTerm(pack: TermPack, term: unknown): LearnerResult {
  try {
    if (typeof term !== "string") return NO_WORDING_RESULT;
    const trimmed = term.replace(WHITE_SPACE_ENDS, "");

    const matches: { english: string; wording: string }[] = [];
    for (const entry of pack.entries) {
      if (
        entry.english === trimmed &&
        entry.status === "found" &&
        entry.checked === true &&
        typeof entry.wording === "string"
      ) {
        matches.push({ english: entry.english, wording: entry.wording });
      }
    }

    if (matches.length !== 1) return NO_WORDING_RESULT;

    const result: WordingResult = {
      english: matches[0].english,
      wording: matches[0].wording,
      editionLabel: pack.editionLabel,
    };
    return result;
  } catch {
    return NO_WORDING_RESULT;
  }
}
