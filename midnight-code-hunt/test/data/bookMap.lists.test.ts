import { describe, expect, it } from "vitest";
import { guidedCounts, longestGuidedList, shippedGuidedSteps } from "../support/bookMapLists";

// ML-D2. Validates: Requirements 1.8, 3.7
// The lookup lists of the shipped drills, read at run time: none is longer than 8 markers.

const LIMIT = 8;

describe("ML-D2: shipped lookup lists", () => {
  it("walks every Guided path of the shipped drills", () => {
    expect(shippedGuidedSteps().length).toBeGreaterThan(0);
  });

  it("finds no lookup list longer than the limit of the Book map", () => {
    const longest = longestGuidedList();
    expect(longest).toBeGreaterThan(0);
    expect(longest).toBeLessThanOrEqual(LIMIT);
    expect(Math.max(...guidedCounts())).toBe(longest);
  });
});
