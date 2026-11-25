import { describe, expect, it } from "vitest";
import { longestTrail, shippedTrailCases } from "../support/bookMapLists";

// DL-D2. Validates: Requirements 1.8, 3.7
// The trails of every shipped Data_Set and Method, read at run time: none is longer than 8 markers.

const LIMIT = 8;

describe("DL-D2: shipped lookup lists", () => {
  it("reads every shipped Data_Set and Method", () => {
    expect(shippedTrailCases().length).toBeGreaterThan(0);
  });

  it("finds no trail longer than the limit of the Book map", () => {
    expect(longestTrail()).toBeGreaterThan(0);
    expect(longestTrail()).toBeLessThanOrEqual(LIMIT);
  });
});
