import { beforeEach, describe, expect, it } from "vitest";
import { WRONG_PICK_LINES, resetWrongPickLines, wrongPickLine } from "./wrongPickLine";

const L1 = "Still dead. The meter did not twitch.";
const L2 = "No continuity. Check the book, not the breaker.";
const L3 = "Open circuit. The night shift goes on.";

beforeEach(() => resetWrongPickLines());

describe("wrongPickLine", () => {
  it("lists the three lines in order", () => {
    expect(WRONG_PICK_LINES).toEqual([L1, L2, L3]);
  });

  it("gives lines 1, 2, 3, 1, 2 for five different picks", () => {
    const got = [{}, {}, {}, {}, {}].map((p) => wrongPickLine(p));
    expect(got).toEqual([L1, L2, L3, L1, L2]);
  });

  it("gives the same pick the same line, and the next new pick the next line", () => {
    const first = {};
    expect(wrongPickLine(first)).toBe(L1);
    expect(wrongPickLine(first)).toBe(L1);
    expect(wrongPickLine({})).toBe(L2);
    expect(wrongPickLine(first)).toBe(L1);
  });

  it("starts again at line 1 after a reset", () => {
    wrongPickLine({});
    wrongPickLine({});
    resetWrongPickLines();
    expect(wrongPickLine({})).toBe(L1);
  });
});
