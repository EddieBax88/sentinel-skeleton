import { PRONOUN_WORDS } from "./rulesFile";

// Content rules 2, 3, and 4 of the package content requirement. The patterns
// are built from the Rules_File lists and from alternations that never sit
// next to the step word, so this file is not itself a match.

const NUMERALS = "20|1[0-9]|[1-9]";
const NUMBER_WORDS: readonly string[] = [
  "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten",
  "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen",
  "eighteen", "nineteen", "twenty",
];
const STEP_WORD = "steps?";
const NOT_ALPHANUMERIC_BEFORE = "(?<![A-Za-z0-9])";
const NOT_LETTER_AFTER = "(?![A-Za-z])";

/** A number from 1 to 20 (numeral or word), a space or hyphen, then the step word. Any letter case. */
export function numberBeforeStepPattern(): RegExp {
  const numbers = `${NUMERALS}|${NUMBER_WORDS.join("|")}`;
  return new RegExp(`${NOT_ALPHANUMERIC_BEFORE}(?:${numbers})[ -]${STEP_WORD}${NOT_LETTER_AFTER}`, "gi");
}

/** The listed pronouns as whole words (bounded by non-letters or the line ends). Any letter case. */
export function pronounPattern(words: readonly string[] = PRONOUN_WORDS): RegExp {
  const alternation = [...words].sort((a, b) => b.length - a.length).join("|");
  return new RegExp(`(?<![\\p{L}])(?:${alternation})(?![\\p{L}])`, "giu");
}

/** Case-insensitive search pattern for one banned entry, taken as plain text. */
export function bannedEntryPattern(entry: string): RegExp {
  return new RegExp(entry.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi");
}
