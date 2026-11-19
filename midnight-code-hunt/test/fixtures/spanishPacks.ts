// FIXTURE TERM PACKS. Placeholder strings only. Test-only: no production file imports this folder.
// Nothing here is a real code term in any language, and nothing here is real wording from any
// edition. The shipped pack is never changed by a test. Tests reach the checked state with these.
import { defineTermPack } from "@sentinel/skeleton-core";
import type { TermEntry, TermPack } from "@sentinel/skeleton-core";

/** Placeholder language tag. Not a real tag for any code book. */
export const FIXTURE_LANGUAGE = "zz";
/** Placeholder edition label. It holds a four digit year so the label rules are met. */
export const FIXTURE_EDITION_LABEL = "placeholder edition 2099 label";
const WORDING_PREFIX = "placeholder wording";

export type PackOptions = {
  readonly language?: string;
  readonly editionLabel?: string;
};

/** Builds a pack through the same contract function the shipped pack uses. */
export function makePack(entries: readonly TermEntry[], options: PackOptions = {}): TermPack {
  return defineTermPack({
    language: options.language ?? FIXTURE_LANGUAGE,
    sourceTitle: "placeholder source title",
    sourceEdition: 2099,
    editionLabel: options.editionLabel ?? FIXTURE_EDITION_LABEL,
    entries,
  });
}

/** The placeholder wording a fixture gives to the term at `index`. Distinct per index. */
export function fixtureWording(index: number): string {
  return `${WORDING_PREFIX} ${index + 1}`;
}

export function checkedEntry(english: string, wording: string): TermEntry {
  return { english, status: "found", wording, checked: true };
}

export function uncheckedEntry(english: string, wording: string): TermEntry {
  return { english, status: "found", wording, checked: false };
}

/** A "hold" entry. It is given wording and a true flag on purpose: it must still show nothing. */
export function holdEntry(english: string, wording: string): TermEntry {
  return { english, status: "hold", wording, checked: true };
}

/** A "not_in_book" entry. Given wording and a true flag on purpose, like holdEntry. */
export function notInBookEntry(english: string, wording: string): TermEntry {
  return { english, status: "not_in_book", wording, checked: true };
}

/** A pack where every listed term is a checked "found" entry with its own placeholder wording. */
export function checkedPackFor(terms: readonly string[], options: PackOptions = {}): TermPack {
  return makePack(
    terms.map((term, i) => checkedEntry(term, fixtureWording(i))),
    options,
  );
}

/** One term per entry state, for tests that need unchecked, hold, and not_in_book entries. */
export function mixedPack(
  terms: {
    readonly checked: string;
    readonly unchecked: string;
    readonly hold: string;
    readonly notInBook: string;
  },
  options: PackOptions = {},
): TermPack {
  return makePack(
    [
      checkedEntry(terms.checked, fixtureWording(0)),
      uncheckedEntry(terms.unchecked, fixtureWording(1)),
      holdEntry(terms.hold, fixtureWording(2)),
      notInBookEntry(terms.notInBook, fixtureWording(3)),
    ],
    options,
  );
}

/** Terms displayed by the fictional fixture drill articleWithPartsDrill. */
export const PARTS_DRILL_TERMS = {
  keyword: "Fictional gizmo wiring",
  chapter: "Ch 4 Use: equipment",
  article: "Article 481",
  part: "Part II",
  section: "481.12",
} as const;
