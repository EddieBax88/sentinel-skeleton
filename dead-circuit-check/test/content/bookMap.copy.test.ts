import { readFileSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { FIXED, PROSE } from "../../src/copy/strings";
import { BANNED_RULES } from "../support/bannedTerms";
import { APP_ROOT, read, walkFiles } from "../support/files";
import { READING_LIMITS, analyzeText } from "../support/readingLevel";

// DU-D10. Validates: Requirements 5.1, 5.2, 5.6, 5.7, 5.9, 9.11
// The founder strings of the book-map spec in this app, stored once and exactly; strings.ts stays ASCII.

const FOUNDER = {
  prose: {
    appLead: "Work a code calculation and see where its rule lives in the book.",
    bookMapNote: "Each marker lights when you find that place in the book.",
  },
  fixed: { bookMapLabel: "Book map" },
} as const;

const STRINGS = join(APP_ROOT, "src", "copy", "strings.ts");
const PACKAGE_SRC = resolve(APP_ROOT, "..", "packages", "book-map", "src");
const SELF = "bookMap.copy.test.ts";
const OLD_PART = ["printed or digital", "copy of the"].join(" ");
const NUMBER_WORDS = "(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|\\d+)";
const STEP_COUNT = new RegExp(`\\b${NUMBER_WORDS}[\\s-]+steps?\\b`, "i");

const occurrences = (text: string, s: string) => text.split(JSON.stringify(s)).length - 1;

describe("DU-D10: the Book map and first-screen copy", () => {
  const source = read(STRINGS);

  it.each(Object.entries(FOUNDER.prose))("PROSE.%s equals the founder string and is stored once", (key, value) => {
    expect((PROSE as Record<string, string>)[key]).toBe(value);
    expect(occurrences(source, value)).toBe(1);
  });

  it.each(Object.entries(FOUNDER.fixed))("FIXED.%s equals the founder string and is stored once", (key, value) => {
    expect((FIXED as Record<string, unknown>)[key]).toBe(value);
    expect(occurrences(source, value)).toBe(1);
    expect(Object.values(PROSE)).not.toContain(value);
  });

  it("keeps strings.ts 7-bit ASCII", () => {
    expect(/^[\x00-\x7F]*$/.test(source)).toBe(true);
  });

  it("holds the removed picker sentence in no file of the app", () => {
    const files = [...walkFiles(join(APP_ROOT, "src")), ...walkFiles(join(APP_ROOT, "test")), join(APP_ROOT, "index.html")];
    expect(files.filter((f) => !f.endsWith(SELF) && read(f).includes(OLD_PART))).toEqual([]);
  });

  it("puts none of the strings in the shared package", () => {
    const pkg = walkFiles(PACKAGE_SRC).filter((f) => statSync(f).isFile() && !/\.test\.[cm]?[jt]sx?$/.test(f)).map((f) => readFileSync(f, "utf8")).join("\n");
    for (const v of [...Object.values(FOUNDER.prose), ...Object.values(FOUNDER.fixed)]) expect(pkg).not.toContain(v);
  });

  it("passes every banned-term rule, the step-count pattern, and the reading level", () => {
    for (const s of [...Object.values(FOUNDER.prose), ...Object.values(FOUNDER.fixed)]) {
      for (const r of BANNED_RULES) expect(s.match(r.pattern), `${r.id}: ${s}`).toBeNull();
      expect(s).not.toMatch(STEP_COUNT);
      expect(s).not.toMatch(/\b(?:Guided|Timed)\b/);
    }
    for (const s of Object.values(FOUNDER.prose)) {
      expect(analyzeText(s).averageSentenceLength).toBeLessThanOrEqual(READING_LIMITS.maxAverageSentenceLength);
    }
    expect(analyzeText(Object.values(PROSE)).grade).toBeLessThanOrEqual(READING_LIMITS.maxGrade);
  });
});
