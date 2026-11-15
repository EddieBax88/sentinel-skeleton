import { describe, expect, it } from "vitest";
import fc from "fast-check";
import { gradeTrail } from "@sentinel/skeleton-core";
import type { CodeTrail, TrailLevel, UserPick } from "@sentinel/skeleton-core";
import { gradeKeyword, gradingInput } from "./trailSets";

// Placeholder fixtures only. No NEC values.
const LEVELS: readonly TrailLevel[] = ["chapter", "article", "section"];
const VALUES = ["Fixture A", "Fixture B", "Fixture C", "fixture a", "  Fixture B  "] as const;
const WORDS = ["fixture keyword", "Alpha Word", "beta", "GAMMA delta", "x"] as const;

const wordArb = fc.constantFrom(...WORDS);
const spaceArb = fc.constantFrom("", " ", "  ", "\t", "\n");
const caseArb = fc.constantFrom<(s: string) => string>(
  (s) => s,
  (s) => s.toUpperCase(),
  (s) => s.toLowerCase(),
);
const textArb = fc.oneof(
  wordArb,
  fc.constantFrom("", "   ", "other", "fixture", "keyword fixture"),
  fc.string({ maxLength: 12 }),
);

const stepArb = fc.record({
  level: fc.constantFrom(...LEVELS),
  value: fc.constantFrom(...VALUES),
});
const trailArb: fc.Arbitrary<CodeTrail> = fc
  .record({
    keyword: wordArb,
    steps: fc.array(stepArb, { minLength: 1, maxLength: 4 }),
  })
  .map(({ keyword, steps }) => ({
    keyword,
    legs: [[steps[0]!, ...steps.slice(1)]] as CodeTrail["legs"],
  }));
const picksArb: fc.Arbitrary<readonly UserPick[]> = fc.array(stepArb, { maxLength: 5 });

const norm = (s: string): string => s.trim().toLowerCase();

describe("gradeKeyword", () => {
  // Feature: dead-circuit-check, Property 12: Keyword grading is the app's own
  // **Validates: Requirements 9.12, 13.3**
  it("accepts text if and only if it equals the keyword after trim and lower casing", () => {
    fc.assert(
      fc.property(trailArb, textArb, (trail, text) => {
        expect(gradeKeyword(text, trail)).toBe(norm(text) === norm(trail.keyword));
      }),
      { numRuns: 100 },
    );
  });

  it("accepts any padded or re-cased form of the keyword", () => {
    fc.assert(
      fc.property(trailArb, spaceArb, spaceArb, caseArb, (trail, pre, post, recase) => {
        expect(gradeKeyword(pre + recase(trail.keyword) + post, trail)).toBe(true);
      }),
      { numRuns: 100 },
    );
  });

  it("never changes the gradeTrail result for the other picks", () => {
    fc.assert(
      fc.property(trailArb, picksArb, textArb, wordArb, (trail, picks, text, otherKeyword) => {
        const before = gradeTrail(gradingInput(trail, picks).drill, gradingInput(trail, picks).picks);
        gradeKeyword(text, trail);
        const after = gradeTrail(gradingInput(trail, picks).drill, gradingInput(trail, picks).picks);
        const swapped: CodeTrail = { ...trail, keyword: otherKeyword };
        const other = gradeTrail(gradingInput(swapped, picks).drill, gradingInput(swapped, picks).picks);
        expect(after).toEqual(before);
        expect(other).toEqual(before);
      }),
      { numRuns: 100 },
    );
  });
});
