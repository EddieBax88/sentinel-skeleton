// Ratio math on made-up color pairs.
import { describe, expect, it } from "vitest";
import { contrastRatio, parseColor, relativeLuminance } from "./contrast";

describe("contrast support", () => {
  it("gives 21 for black on white and 1 for identical colors", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 5);
    expect(contrastRatio("#336699", "#336699")).toBeCloseTo(1, 6);
  });

  it("is symmetric", () => {
    expect(contrastRatio("#112233", "#ddeeff")).toBeCloseTo(contrastRatio("#ddeeff", "#112233"), 10);
  });

  it("parses hex and oklch to linear light", () => {
    expect(parseColor("#ffffff")).toEqual([1, 1, 1]);
    expect(relativeLuminance("#000000")).toBe(0);
    expect(relativeLuminance("oklch(1 0 0)")).toBeCloseTo(1, 3);
    expect(contrastRatio("oklch(0 0 0)", "oklch(1 0 0)")).toBeGreaterThan(20.9);
  });

  it("matches the known ratio for #777777 on white (about 4.48)", () => {
    expect(contrastRatio("#777777", "#ffffff")).toBeCloseTo(4.48, 2);
  });

  it("rejects unsupported colors", () => {
    expect(() => parseColor("red")).toThrow();
  });
});
