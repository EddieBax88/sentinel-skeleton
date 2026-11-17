import { describe, expect, it } from "vitest";
import { PROSE } from "../../src/copy/strings";
import { READING_LIMITS, analyzeText } from "../support/readingLevel";

// Validates: Requirements 16.9
// FIXED strings (footer, method labels, chapter labels, short labels) are exempt.
const entries = Object.entries(PROSE) as [string, string][];
const all = entries.map(([, v]) => v);

describe("PROSE reading level", () => {
  it("has prose strings to check", () => {
    expect(all.length).toBeGreaterThan(0);
  });

  it.each(entries)(`%s has average sentence length of ${READING_LIMITS.maxAverageSentenceLength} words or fewer`, (_key, text) => {
    expect(analyzeText(text).averageSentenceLength).toBeLessThanOrEqual(READING_LIMITS.maxAverageSentenceLength);
  });

  it(`whole PROSE set has average sentence length of ${READING_LIMITS.maxAverageSentenceLength} words or fewer`, () => {
    expect(analyzeText(all).averageSentenceLength).toBeLessThanOrEqual(READING_LIMITS.maxAverageSentenceLength);
  });

  it(`whole PROSE set is Flesch-Kincaid grade ${READING_LIMITS.maxGrade.toFixed(1)} or lower`, () => {
    expect(analyzeText(all).grade).toBeLessThanOrEqual(READING_LIMITS.maxGrade);
  });
});
