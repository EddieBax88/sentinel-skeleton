import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { FIXED, PROSE } from "../../src/copy/strings";
import { BANNED_RULES } from "../support/bannedTerms";
import { APP_ROOT, read, sourceFiles, walkFiles } from "../support/files";
import { READING_LIMITS, analyzeText } from "../support/readingLevel";

// MU-D8. Validates: Requirements 5.1, 5.2, 5.3, 5.6, 5.7, 5.9, 9.11
// The founder strings of the book-map spec, stored once and exactly; the old picker sentence is gone.

const FOUNDER = {
  prose: {
    pickerNecNote: "Guided needs no book. Timed is practice with your own book.",
    bookMapNote: "Each marker lights when you find that place in the book.",
  },
  fixed: {
    bookMapLabel: "Book map",
    tryGuidedButton: "Try a Guided drill",
  },
} as const;

const STRINGS = join(APP_ROOT, "src", "copy", "strings.ts");
const PACKAGE_SRC = resolve(APP_ROOT, "..", "packages", "book-map", "src");
const SELF = "bookMap.copy.test.ts";
/** A part of the sentence the spec removed. The whole sentence is not written here. */
const OLD_PART = ["printed or digital", "copy of the"].join(" ");

const NUMBER_WORDS = "(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|\\d+)";
const STEP_COUNT = new RegExp(`\\b${NUMBER_WORDS}[\\s-]+steps?\\b`, "i");
const SAVINGS = [/\d+\s*%/, /\b(?:save|saves|saving|saved)\b[^.]*\d/i, /\d[^.]*\b(?:saved|faster|quicker)\b/i];

const occurrences = (text: string, s: string) => text.split(JSON.stringify(s)).length - 1;

describe("MU-D8: the Book map and first-screen copy", () => {
  const source = read(STRINGS);

  it.each(Object.entries(FOUNDER.prose))("PROSE.%s equals the founder string and is stored once", (key, value) => {
    expect((PROSE as Record<string, string>)[key]).toBe(value);
    expect(occurrences(source, value)).toBe(1);
    expect(Object.values(FIXED)).not.toContain(value);
  });

  it.each(Object.entries(FOUNDER.fixed))("FIXED.%s equals the founder string and is stored once", (key, value) => {
    expect((FIXED as Record<string, unknown>)[key]).toBe(value);
    expect(occurrences(source, value)).toBe(1);
    expect(Object.values(PROSE)).not.toContain(value);
  });

  it("keeps the benefit sentence and the three Spanish Book Terms lines word for word", () => {
    expect(PROSE.pickerBenefit).toBe("Drills that help you find answers in your own code book in less time.");
    expect(PROSE.spanishWordingNote).toBe("Show the Spanish wording from the code book beside each English term.");
    expect(PROSE.spanishEditionNote).toBe("The Spanish comes from the 2023 Spanish edition. NFPA has no Spanish 2026 edition yet.");
    expect(PROSE.spanishScopeNote).toBe("Only code terms have Spanish. Buttons and instructions stay in English.");
  });

  it("holds the removed sentence in no file of the app", () => {
    const files = [...walkFiles(join(APP_ROOT, "src")), ...walkFiles(join(APP_ROOT, "test")), join(APP_ROOT, "index.html")];
    const hits = files.filter((f) => !f.endsWith(SELF) && read(f).includes(OLD_PART));
    expect(hits).toEqual([]);
  });

  it("puts none of the strings in the shared package", () => {
    const pkg = walkFiles(PACKAGE_SRC).filter((f) => statSync(f).isFile() && !/\.test\.[cm]?[jt]sx?$/.test(f)).map((f) => readFileSync(f, "utf8")).join("\n");
    for (const v of [...Object.values(FOUNDER.prose), ...Object.values(FOUNDER.fixed)]) expect(pkg).not.toContain(v);
    expect(readdirSync(PACKAGE_SRC).length).toBeGreaterThan(0);
  });

  it("passes every banned-term rule, the step-count and savings patterns, and the reading level", () => {
    const all = [...Object.values(FOUNDER.prose), ...Object.values(FOUNDER.fixed)];
    for (const s of all) {
      for (const r of BANNED_RULES) expect(s.match(r.pattern), `${r.id}: ${s}`).toBeNull();
      expect(s).not.toMatch(STEP_COUNT);
      for (const re of SAVINGS) expect(s).not.toMatch(re);
    }
    for (const s of Object.values(FOUNDER.prose)) {
      expect(analyzeText(s).averageSentenceLength).toBeLessThanOrEqual(READING_LIMITS.maxAverageSentenceLength);
    }
    expect(analyzeText(Object.values(PROSE)).grade).toBeLessThanOrEqual(READING_LIMITS.maxGrade);
    expect(sourceFiles().length).toBeGreaterThan(0);
  });
});
