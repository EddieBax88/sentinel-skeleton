/** Status of one term entry in a term pack. */
export type TermStatus = "found" | "not_in_book" | "hold";

/** One record in a term pack. Holds no read-at location. */
export type TermEntry = {
  /** English term, written exactly as an app uses it. */
  readonly english: string;
  readonly status: TermStatus;
  /** Wording stored exactly as printed in the source edition. */
  readonly wording?: string;
  /** Set to true only by the founder. */
  readonly checked: boolean;
  /** Short English note, 15 words or fewer. */
  readonly note?: string;
};

/** A term pack: wording from one published edition, in one language. */
export type TermPack = {
  /** Language tag of the pack. */
  readonly language: string;
  /** Source book title, supplied by the founder. */
  readonly sourceTitle: string;
  /** Whole-number year of the source edition. */
  readonly sourceEdition: number;
  /** Short English label that names the edition. */
  readonly editionLabel: string;
  readonly entries: readonly TermEntry[];
};

/** Audit-only record of where wording was read. Never part of a term pack. */
export type AuditRecord = {
  readonly english: string;
  readonly readAt: string;
};

/** Result that holds checked wording and the label of the pack it came from. */
export type WordingResult = {
  readonly english: string;
  readonly wording: string;
  readonly editionLabel: string;
};

/** Result that means no checked wording. */
export type NoWordingResult = { readonly found: false };

export type LearnerResult = WordingResult | NoWordingResult;
