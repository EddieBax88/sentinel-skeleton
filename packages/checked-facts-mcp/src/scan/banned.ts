import { readFile } from "node:fs/promises";

// Extracts the banned-word entries from the steering file at run time. The
// extractor reads numbered rules whose bold heading begins with one of the
// prefixes below. It holds no entry list and no entry count.

const HEADING_PATTERN = /^\s*\d+\.\s+\*\*(.*?)\*\*/;
const HEADING_PREFIXES: readonly RegExp[] = [
  /^Never say\b/,
  /^Never use the word\b/,
  /^Never use the names\b/,
  /^Never promise\b/,
];
const NAME_LIST_PATTERN = /^Never use the (?:word|names)\s+(.*)$/;
const QUOTED_PATTERN = /["\u201C]([^"\u201D]+)["\u201D]/g;
const LEADING_NAME_PATTERN = /^[A-Z][\w-]*(?:\s+[A-Z][\w-]*)*/;
const TRAILING_PUNCTUATION = /[.,;:!?\s]+$/;

/** True when the line is a numbered rule whose heading starts with a banned-entry prefix. */
export function isBannedHeadingLine(line: string): boolean {
  const match = HEADING_PATTERN.exec(line);
  return match !== null && HEADING_PREFIXES.some((prefix) => prefix.test(match[1]));
}

/** Extracts the entries from the text of the steering file. May return an empty list. */
export function extractBannedEntries(steeringText: string): string[] {
  const seen = new Set<string>();
  const entries: string[] = [];
  const add = (raw: string): void => {
    const entry = raw.replace(TRAILING_PUNCTUATION, "").trim();
    if (entry === "" || seen.has(entry.toLowerCase())) return;
    seen.add(entry.toLowerCase());
    entries.push(entry);
  };
  for (const line of steeringText.split(/\r?\n/)) {
    if (!isBannedHeadingLine(line)) continue;
    for (const quoted of line.matchAll(QUOTED_PATTERN)) add(quoted[1]);
    const heading = (HEADING_PATTERN.exec(line) as RegExpExecArray)[1];
    const list = NAME_LIST_PATTERN.exec(heading);
    if (list === null) continue;
    for (const part of list[1].split(" or ")) {
      const name = LEADING_NAME_PATTERN.exec(part.trim());
      if (name !== null) add(name[0]);
    }
  }
  return entries;
}

export type BannedList =
  | { readonly ok: true; readonly entries: readonly string[] }
  | { readonly ok: false; readonly reason: string };

/** Reads the steering file. Not ok when it is unreadable or yields no entry. */
export async function readBannedEntries(steeringPath: string): Promise<BannedList> {
  let text: string;
  try {
    text = await readFile(steeringPath, "utf8");
  } catch (cause) {
    return { ok: false, reason: `cannot read ${steeringPath}: ${(cause as Error).message}` };
  }
  const entries = extractBannedEntries(text);
  if (entries.length === 0) {
    return { ok: false, reason: `no banned-word entry found in ${steeringPath}` };
  }
  return { ok: true, entries };
}
