import type { ValidationFailure, ValidationResult } from "../trail/validate.js";
import { countWords } from "./words.js";

const ROOT = "(root)";
const MAX_READ_AT_WORDS = 15;
const RECORD_FIELDS: readonly string[] = ["english", "readAt"];
const BLANK = /^\p{White_Space}*$/u;

// Fixed message templates. No input value is ever copied into a message.
const MSG = {
  entriesNotList: "must be a list",
  recordsNotList: "must be a list",
  notObject: "must be an object",
  extraField: "holds a field that is not allowed",
  englishNotText: "must be text",
  noRecord: "must have exactly one audit record because the entry is found",
  manyRecords: "must be the only audit record for its entry",
  readAtNotText: "must be text",
  readAtEmpty: "must not be empty",
  readAtBlank: "must not be blank",
  readAtWords: `must have ${MAX_READ_AT_WORDS} Words or fewer`,
  noEntry: "must match the English term of an entry",
  notFound: "must match an entry whose status is found",
  internal: "could not be checked",
} as const;

function hasOwn(obj: object, key: string): boolean {
  return Object.prototype.hasOwnProperty.call(obj, key);
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function read(obj: Record<string, unknown>, key: string): unknown {
  return hasOwn(obj, key) ? obj[key] : undefined;
}

/**
 * Check a list of audit records against a term pack. Accepts any value for
 * both arguments. Every "found" entry, checked or not, needs exactly one
 * record. No record may exist for a missing or non-"found" entry. Reports
 * every failure in one call, never throws, never mutates, never repairs.
 * Messages are fixed templates; paths use fixed names and indexes only.
 * The Core never imports an audit file: the data arrives as arguments.
 */
export function validateTermPackAudit(pack: unknown, records: unknown): ValidationResult {
  const failures: ValidationFailure[] = [];
  const fail = (field: string, reason: string): void => {
    failures.push({ field, message: `${field}: ${reason}` });
  };

  try {
    const entries: unknown = isRecord(pack) ? read(pack, "entries") : undefined;
    const entriesOk = Array.isArray(entries);
    const recordsOk = Array.isArray(records);
    if (!entriesOk) fail("entries", MSG.entriesNotList);
    if (!recordsOk) fail("records", MSG.recordsNotList);

    // English term -> status flags and entry indexes, from entries whose term is text.
    const found = new Map<string, number[]>();
    const known = new Set<string>();
    if (entriesOk) {
      const list = entries as readonly unknown[];
      for (let i = 0; i < list.length; i++) {
        const e = list[i];
        if (!isRecord(e)) continue;
        const english = read(e, "english");
        if (typeof english !== "string") continue;
        known.add(english);
        if (read(e, "status") === "found") {
          const idx = found.get(english);
          if (idx) idx.push(i);
          else found.set(english, [i]);
        }
      }
    }

    // English term -> number of well-formed records carrying it.
    const recordCounts = new Map<string, number>();
    if (recordsOk) {
      const list = records as readonly unknown[];
      for (let i = 0; i < list.length; i++) {
        const r = list[i];
        if (!isRecord(r)) continue;
        const english = read(r, "english");
        if (typeof english === "string") {
          recordCounts.set(english, (recordCounts.get(english) ?? 0) + 1);
        }
      }
    }

    if (recordsOk) {
      const list = records as readonly unknown[];
      for (let i = 0; i < list.length; i++) {
        const path = `records[${i}]`;
        const r = list[i];
        if (!isRecord(r)) {
          fail(path, MSG.notObject);
          continue;
        }
        if (Object.keys(r).some((k) => !RECORD_FIELDS.includes(k))) {
          fail(path, MSG.extraField);
        }

        const english = read(r, "english");
        if (typeof english !== "string") {
          fail(`${path}.english`, MSG.englishNotText);
          continue;
        }

        if (entriesOk) {
          if (!known.has(english)) {
            fail(`${path}.english`, MSG.noEntry);
            continue;
          }
          if (!found.has(english)) {
            fail(`${path}.english`, MSG.notFound);
            continue;
          }
          if ((recordCounts.get(english) ?? 0) > 1) fail(path, MSG.manyRecords);
        }

        const readAt = read(r, "readAt");
        if (typeof readAt !== "string") fail(`${path}.readAt`, MSG.readAtNotText);
        else if (readAt.length === 0) fail(`${path}.readAt`, MSG.readAtEmpty);
        else if (BLANK.test(readAt)) fail(`${path}.readAt`, MSG.readAtBlank);
        else if (countWords(readAt) > MAX_READ_AT_WORDS) fail(`${path}.readAt`, MSG.readAtWords);
      }
    }

    // Every found entry, checked or not, needs a record. Skipped when records is not a list.
    if (entriesOk && recordsOk) {
      for (const [english, indexes] of found) {
        if ((recordCounts.get(english) ?? 0) === 0) {
          for (const i of indexes) fail(`entries[${i}]`, MSG.noRecord);
        }
      }
    }
  } catch {
    fail(ROOT, MSG.internal);
  }

  return failures.length === 0 ? { ok: true } : { ok: false, failures };
}
