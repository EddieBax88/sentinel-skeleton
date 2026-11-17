// The Rules_File. It is the one file in this package that the Source_Scan
// exempts from the number-before-step rule and from the pronoun check. Each
// entry below is one contiguous literal and is never assembled from fragments.
// Every other rule still applies to this file.

/** The eight pronouns the scan reports as whole words, in any letter case. */
export const PRONOUN_WORDS: readonly string[] = [
  "he",
  "him",
  "his",
  "himself",
  "she",
  "her",
  "hers",
  "herself",
];

/**
 * Sample phrases that pair a number with the step word, in several separators
 * and letter cases. Tests read these at run time to build violating text.
 */
export const STEP_PHRASE_SAMPLES: readonly string[] = [
  "3 steps",
  "5-Step",
  "five steps",
  "Five-Step",
  "TWENTY STEPS",
  "1 step",
  "one-step",
  "12 Steps",
];
