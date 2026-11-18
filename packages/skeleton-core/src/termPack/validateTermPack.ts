import type { ValidationFailure, ValidationResult } from "../trail/validate.js";
import { countWords, hasEdgeWhiteSpace } from "./words.js";

const ROOT = "(root)";
const MAX_WORDING_WORDS = 15;
const MAX_NOTE_WORDS = 15;
const MAX_LABEL_WORDS = 6;
const MIN_YEAR = 1000;
const MAX_YEAR = 9999;

const TOP_FIELDS: readonly string[] = [
  "language",
  "sourceTitle",
  "sourceEdition",
  "editionLabel",
  "entries",
];
const ENTRY_FIELDS: readonly string[] = ["english", "status", "wording", "checked", "note"];
const STATUSES: readonly string[] = ["found", "not_in_book", "hold"];

// Fixed message templates. No input value is ever copied into a message.
const MSG = {
  notObject: "must be an object",
  extraField: "holds a field that is not allowed",
  notText: "must be text",
  empty: "must not be empty",
  blank: "must not be blank",
  edge: "must not have white space at either end",
  notList: "must be a list",
  year: "must be a whole number from 1000 to 9999",
  labelWords: `must have ${MAX_LABEL_WORDS} Words or fewer`,
  labelYear: "must contain the digits of the source edition as a digit run",
  duplicate: "must not equal the English term of another entry",
  status: "must be one of the three allowed status values",
  foundWording: "must be present for a found entry",
  otherWording: "must be absent unless the status is found",
  wordingWords: `must have ${MAX_WORDING_WORDS} Words or fewer`,
  notBoolean: "must be a boolean",
  noteWords: `must have ${MAX_NOTE_WORDS} Words or fewer`,
  internal: "could not be checked",
} as const;

const BLANK = /^\p{White_Space}*$/u;

function hasOwn(obj: object, key: string): boolean {
  return Object.prototype.hasOwnProperty.call(obj, key);
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function read(obj: Record<string, unknown>, key: string): unknown {
  return hasOwn(obj, key) ? obj[key] : undefined;
}

function hasExtraField(obj: Record<string, unknown>, allowed: readonly string[]): boolean {
  return Object.keys(obj).some((k) => !allowed.includes(k));
}

/**
 * Text rules shared by several fields. Returns one failure message or null.
 * Order: not text, empty, blank, edge white space.
 */
function textProblem(v: unknown, opts: { edge: boolean }): string | null {
  if (typeof v !== "string") return MSG.notText;
  if (v.length === 0) return MSG.empty;
  if (BLANK.test(v)) return MSG.blank;
  if (opts.edge && hasEdgeWhiteSpace(v)) return MSG.edge;
  return null;
}

function validateTop(root: Record<string, unknown>, fail: (f: string, m: string) => void): void {
  const language = read(root, "language");
  const langProblem = textProblem(language, { edge: true });
  if (langProblem) fail("language", langProblem);

  const title = read(root, "sourceTitle");
  const titleProblem = textProblem(title, { edge: false });
  if (titleProblem === MSG.notText || titleProblem === MSG.empty || titleProblem === MSG.blank) {
    fail("sourceTitle", titleProblem === MSG.empty ? MSG.blank : titleProblem);
  }

  const year = read(root, "sourceEdition");
  const yearOk =
    typeof year === "number" && Number.isInteger(year) && year >= MIN_YEAR && year <= MAX_YEAR;
  if (!yearOk) fail("sourceEdition", MSG.year);

  const label = read(root, "editionLabel");
  if (typeof label !== "string") {
    fail("editionLabel", MSG.notText);
  } else {
    if (BLANK.test(label)) fail("editionLabel", MSG.blank);
    else if (hasEdgeWhiteSpace(label)) fail("editionLabel", MSG.edge);
    if (countWords(label) > MAX_LABEL_WORDS) fail("editionLabel", MSG.labelWords);
    if (yearOk) {
      const digits = String(year);
      const run = new RegExp(`(?<![0-9])${digits}(?![0-9])`, "u");
      if (!run.test(label)) fail("editionLabel", MSG.labelYear);
    }
  }

  if (!Array.isArray(read(root, "entries"))) fail("entries", MSG.notList);

  if (hasExtraField(root, TOP_FIELDS)) fail(ROOT, MSG.extraField);
}

function validateEntries(
  entries: readonly unknown[],
  fail: (f: string, m: string) => void,
): void {
  // Count each English term among entries whose term is text, for duplicate checks.
  const counts = new Map<string, number>();
  for (let i = 0; i < entries.length; i++) {
    const e = entries[i];
    if (isRecord(e)) {
      const english = read(e, "english");
      if (typeof english === "string") counts.set(english, (counts.get(english) ?? 0) + 1);
    }
  }

  for (let i = 0; i < entries.length; i++) {
    const path = `entries[${i}]`;
    const e = entries[i];
    if (!isRecord(e)) {
      fail(path, MSG.notObject);
      continue;
    }

    const english = read(e, "english");
    const englishProblem = textProblem(english, { edge: true });
    if (englishProblem) fail(`${path}.english`, englishProblem);
    if (typeof english === "string" && (counts.get(english) ?? 0) > 1) {
      fail(`${path}.english`, MSG.duplicate);
    }

    const status = read(e, "status");
    const statusOk = typeof status === "string" && STATUSES.includes(status);
    if (!statusOk) fail(`${path}.status`, MSG.status);

    const wordingPresent = hasOwn(e, "wording");
    const wording = read(e, "wording");
    if (statusOk && status === "found") {
      if (!wordingPresent) {
        fail(`${path}.wording`, MSG.foundWording);
      } else if (typeof wording !== "string") {
        fail(`${path}.wording`, MSG.notText);
      } else {
        if (BLANK.test(wording)) fail(`${path}.wording`, MSG.blank);
        else if (hasEdgeWhiteSpace(wording)) fail(`${path}.wording`, MSG.edge);
        if (countWords(wording) > MAX_WORDING_WORDS) fail(`${path}.wording`, MSG.wordingWords);
      }
    } else if (statusOk && wordingPresent) {
      fail(`${path}.wording`, MSG.otherWording);
    }

    if (typeof read(e, "checked") !== "boolean") fail(`${path}.checked`, MSG.notBoolean);

    if (hasOwn(e, "note")) {
      const note = e.note;
      if (typeof note !== "string") fail(`${path}.note`, MSG.notText);
      else if (countWords(note) > MAX_NOTE_WORDS) fail(`${path}.note`, MSG.noteWords);
    }

    if (hasExtraField(e, ENTRY_FIELDS)) fail(path, MSG.extraField);
  }
}

/**
 * Check a term pack against every rule. Reports all failures in a fixed order
 * (top-level fields, then entries by index). Never throws, never mutates,
 * never repairs. Messages are fixed templates; paths use fixed names and indexes.
 */
export function validateTermPack(input: unknown): ValidationResult {
  const failures: ValidationFailure[] = [];
  const fail = (field: string, reason: string): void => {
    failures.push({ field, message: `${field}: ${reason}` });
  };

  try {
    if (!isRecord(input)) {
      fail(ROOT, MSG.notObject);
    } else {
      validateTop(input, fail);
      const entries = read(input, "entries");
      if (Array.isArray(entries)) validateEntries(entries, fail);
    }
  } catch {
    fail(ROOT, MSG.internal);
  }

  return failures.length === 0 ? { ok: true } : { ok: false, failures };
}
