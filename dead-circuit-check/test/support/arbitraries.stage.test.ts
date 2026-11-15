// Tests for the stage arbitraries.
import { describe, expect, it } from "vitest";
import * as fc from "fast-check";
import { parseTypedNumber } from "../../src/logic/numberCompare";
import {
  arbBadNumberText,
  arbDistinctOrderCandidates,
  arbNumberForm,
  arbTiedOrderCandidates,
  hasTiedOrder,
} from "./arbitraries.stage";

describe("stage arbitraries", () => {
  it("number-text forms parse to the same number", () => {
    // Validates: Requirements 13.20
    fc.assert(
      fc.property(arbNumberForm, ({ text, value }) => {
        const parsed = parseTypedNumber(text);
        expect(parsed.ok).toBe(true);
        if (parsed.ok) expect(parsed.value).toBe(value);
      }),
      { numRuns: 100 },
    );
  });

  it("bad number text is rejected", () => {
    // Validates: Requirements 13.20
    fc.assert(
      fc.property(arbBadNumberText, (text) => {
        expect(parseTypedNumber(text).ok).toBe(false);
      }),
      { numRuns: 100 },
    );
  });

  it("tied-order lists contain a tie", () => {
    // Validates: Requirements 13.20
    fc.assert(
      fc.property(arbTiedOrderCandidates, (cands) => {
        expect(hasTiedOrder(cands)).toBe(true);
      }),
      { numRuns: 100 },
    );
  });

  it("distinct-order lists contain no tie", () => {
    // Validates: Requirements 13.20
    fc.assert(
      fc.property(arbDistinctOrderCandidates, (cands) => {
        expect(hasTiedOrder(cands)).toBe(false);
        expect(new Set(cands.map((c) => c.key)).size).toBe(cands.length);
      }),
      { numRuns: 100 },
    );
  });
});
