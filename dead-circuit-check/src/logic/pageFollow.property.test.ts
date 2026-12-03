import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { FOLLOW_MARGIN_PX, followShift } from "./pageFollow";

const px = fc.integer({ min: 0, max: 5000 });
const view = fc.integer({ min: 200, max: 1600 });

describe("followShift", () => {
  it("is 0 when the span and its margins are already inside the window", () => {
    fc.assert(
      fc.property(px, view, fc.nat(400), fc.nat(400), (scrollY, h, a, b) => {
        const top = scrollY + FOLLOW_MARGIN_PX + (a % Math.max(1, h - 2 * FOLLOW_MARGIN_PX));
        const room = scrollY + h - FOLLOW_MARGIN_PX - top;
        const bottom = top + (b % (room + 1));
        expect(followShift(top, bottom, scrollY, h)).toBe(0);
      }),
      { numRuns: 100 },
    );
  });

  it("puts a span that fits inside the window after the scroll", () => {
    fc.assert(
      fc.property(px, view, px, fc.integer({ min: 0, max: 150 }), (scrollY, h, top, len) => {
        const bottom = top + len;
        const shift = followShift(top, bottom, scrollY, h);
        const at = scrollY + shift;
        expect(at).toBeGreaterThanOrEqual(0);
        // A span cut off by the top of the page cannot be moved further; everything else is inside.
        if (top - FOLLOW_MARGIN_PX >= 0) {
          expect(top - FOLLOW_MARGIN_PX).toBeGreaterThanOrEqual(at);
          expect(bottom + FOLLOW_MARGIN_PX).toBeLessThanOrEqual(at + h);
        }
      }),
      { numRuns: 100 },
    );
  });

  it("aligns the top of a span taller than the window, and never goes above the page", () => {
    expect(followShift(1000, 2600, 0, 800)).toBe(1000 - FOLLOW_MARGIN_PX);
    expect(followShift(5, 40, 300, 800)).toBe(-300);
  });

  it("does not move for numbers it cannot use", () => {
    expect(followShift(Number.NaN, 10, 0, 800)).toBe(0);
    expect(followShift(0, 10, 0, 0)).toBe(0);
  });
});
