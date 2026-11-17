import { describe, expect, it } from "vitest";
import { PROSE } from "../../src/copy/strings";
import { boxFillData } from "../../src/data/boxFill.data";
import { conduitFillData } from "../../src/data/conduitFill.data";
import { motorData } from "../../src/data/motor.data";
import { READING_LIMITS, analyzeText } from "../support/readingLevel";

// Validates: Requirements 4.16, 20.9
// Measured as App 1 measures it. FIXED strings (footer, labels, buttons) are exempt.
// Data_Set sentences: hint, Preset "why" lines, Stage prompts, and founder notes.

const SENTENCE_KEYS = new Set(["hint", "prompt", "note", "text"]);

/** Collect sentence-bearing string fields (and every value under a "why" object). */
function collectText(node: unknown, path: string, inWhy: boolean, out: [string, string][]): void {
  if (typeof node === "string") {
    const key = path.split(".").pop() ?? "";
    if (inWhy || SENTENCE_KEYS.has(key)) {
      if (node.trim().length > 0) out.push([path, node]);
    }
    return;
  }
  if (Array.isArray(node)) {
    node.forEach((v, i) => collectText(v, `${path}[${i}]`, inWhy, out));
    return;
  }
  if (node && typeof node === "object") {
    for (const [k, v] of Object.entries(node)) {
      collectText(v, `${path}.${k}`, inWhy || k === "why", out);
    }
  }
}

const dataEntries: [string, string][] = [];
collectText(boxFillData, "boxFill", false, dataEntries);
collectText(conduitFillData, "conduitFill", false, dataEntries);
collectText(motorData, "motor", false, dataEntries);

const proseEntries = Object.entries(PROSE) as [string, string][];
const all = [...proseEntries, ...dataEntries].map(([, v]) => v);

describe("UI copy reading level", () => {
  it("has prose strings to check", () => {
    expect(proseEntries.length).toBeGreaterThan(0);
  });

  it.each(proseEntries)(`PROSE.%s averages ${READING_LIMITS.maxAverageSentenceLength} words or fewer per sentence`, (_key, text) => {
    expect(analyzeText(text).averageSentenceLength).toBeLessThanOrEqual(READING_LIMITS.maxAverageSentenceLength);
  });

  it(`PROSE is Flesch-Kincaid grade ${READING_LIMITS.maxGrade.toFixed(1)} or lower`, () => {
    expect(analyzeText(proseEntries.map(([, v]) => v)).grade).toBeLessThanOrEqual(READING_LIMITS.maxGrade);
  });
});

describe("Data_Set text reading level", () => {
  it.each(dataEntries)(`%s averages ${READING_LIMITS.maxAverageSentenceLength} words or fewer per sentence`, (_path, text) => {
    expect(analyzeText(text).averageSentenceLength).toBeLessThanOrEqual(READING_LIMITS.maxAverageSentenceLength);
  });

  it(`all Data_Set text is Flesch-Kincaid grade ${READING_LIMITS.maxGrade.toFixed(1)} or lower`, () => {
    if (dataEntries.length === 0) return;
    expect(analyzeText(dataEntries.map(([, v]) => v)).grade).toBeLessThanOrEqual(READING_LIMITS.maxGrade);
  });
});

describe("combined copy", () => {
  it(`averages ${READING_LIMITS.maxAverageSentenceLength} words or fewer per sentence at grade ${READING_LIMITS.maxGrade.toFixed(1)} or lower`, () => {
    const stats = analyzeText(all);
    expect(stats.averageSentenceLength).toBeLessThanOrEqual(READING_LIMITS.maxAverageSentenceLength);
    expect(stats.grade).toBeLessThanOrEqual(READING_LIMITS.maxGrade);
  });
});
