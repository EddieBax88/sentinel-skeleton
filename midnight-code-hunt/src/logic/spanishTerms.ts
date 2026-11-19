// Spanish Book Terms: the saved choice and the one lookup call.
//
// This is the only file in the app that imports the term pack. It reads the pack's language tag
// and hands the whole pack to the Core lookup function. It reads nothing else from the pack.
// Matching rules (exact match, no case folding, no partial match) belong to that Core function.
// This file adds no matching, trimming, or fallback of its own.
import { lookupTerm } from "@sentinel/skeleton-core";
import type { LearnerResult } from "@sentinel/skeleton-core";
import { termPackEs2023 } from "../data/termPack.es2023";

/** Storage key of the saved choice. It never collides with a best-time key. */
export const SPANISH_CHOICE_KEY = "mch.terms.v1";

/** The pack's language tag, read once when this module loads. */
export const packLanguage: string = termPackEs2023.language;

export type ChoiceStorage = Pick<Storage, "getItem" | "setItem">;

/** The one result that means no checked wording. */
const NO_WORDING: LearnerResult = Object.freeze({ found: false as const });

/**
 * Looks up the whole displayed English text. Returns the no-wording result if the Core call
 * throws, so a lookup failure never reaches a screen.
 */
export function lookupDisplayed(text: string): LearnerResult {
  try {
    return lookupTerm(termPackEs2023, text);
  } catch {
    return NO_WORDING;
  }
}

/**
 * Reads the saved choice. Only the exact stored text true means on. A missing key, any other
 * text, missing storage, or storage that throws all mean off. Never throws.
 */
export function readSpanishChoice(storage: ChoiceStorage | undefined): boolean {
  if (storage === undefined || storage === null) return false;
  try {
    return storage.getItem(SPANISH_CHOICE_KEY) === JSON.stringify(true);
  } catch {
    return false;
  }
}

/** Writes the saved choice as the exact text true or false. Never throws. */
export function writeSpanishChoice(storage: ChoiceStorage | undefined, on: boolean): void {
  if (storage === undefined || storage === null) return;
  try {
    storage.setItem(SPANISH_CHOICE_KEY, JSON.stringify(on));
  } catch {
    // The choice stays in memory for this visit. Nothing is shown.
  }
}
