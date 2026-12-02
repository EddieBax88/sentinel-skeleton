// ML-1: the two Method lines on the Method cards, as the founder wrote them
// in the founder change of Dec 1, 2026 (job E1). Each line is pinned word for word.
import { describe, expect, it } from "vitest";
import { PROSE } from "./strings";

const INDEX_LINE =
  "The main method. Start at the back with a keyword, even if you do not know the chapter.";
const TOC_LINE =
  "The second method. Start at the front by chapter when the Index does not list your word.";

const words = (line: string): number => line.split(/\s+/).filter(Boolean).length;

describe("ML-1", () => {
  it("shows the Index Keyword Lookup line word for word", () => {
    expect(PROSE.methodIndexDescription).toBe(INDEX_LINE);
  });

  it("shows the Table of Contents Lookup line word for word", () => {
    expect(PROSE.methodTocDescription).toBe(TOC_LINE);
  });

  it("opens each line with its place in the order", () => {
    expect(PROSE.methodIndexDescription.startsWith("The main method.")).toBe(true);
    expect(PROSE.methodTocDescription.startsWith("The second method.")).toBe(true);
  });

  it("keeps each line to 20 words or fewer", () => {
    expect(words(PROSE.methodIndexDescription)).toBeLessThanOrEqual(20);
    expect(words(PROSE.methodTocDescription)).toBeLessThanOrEqual(20);
  });
});
