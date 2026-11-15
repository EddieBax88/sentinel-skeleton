// Known conversions for the OKLCH helpers.
import { describe, expect, it } from "vitest";
import { linearToSrgb, luminanceOfLinear, oklchLuminance, oklchToLinearRgb, oklchToSrgb255 } from "./oklch";

describe("oklch helpers", () => {
  it("maps white and black", () => {
    expect(oklchToSrgb255(1, 0, 0)).toEqual([255, 255, 255]);
    expect(oklchToSrgb255(0, 0, 0)).toEqual([0, 0, 0]);
  });

  it("gives achromatic colors equal channels", () => {
    const [r, g, b] = oklchToLinearRgb(0.5, 0, 123);
    expect(r).toBeCloseTo(g, 4);
    expect(g).toBeCloseTo(b, 4);
  });

  it("converts mid gray (L 0.6) to about 128 sRGB", () => {
    const [r] = oklchToSrgb255(0.6, 0, 0);
    expect(r).toBeGreaterThan(124);
    expect(r).toBeLessThan(132);
  });

  it("gamma-encodes linear values", () => {
    expect(linearToSrgb(0)).toBe(0);
    expect(linearToSrgb(1)).toBeCloseTo(1, 6);
    expect(linearToSrgb(0.002)).toBeCloseTo(0.02584, 5);
    expect(linearToSrgb(5)).toBeCloseTo(1, 6);
  });

  it("computes luminance of linear white and pure channels", () => {
    expect(luminanceOfLinear([1, 1, 1])).toBeCloseTo(1, 6);
    expect(luminanceOfLinear([1, 0, 0])).toBeCloseTo(0.2126, 6);
    expect(oklchLuminance(1, 0, 0)).toBeCloseTo(1, 3);
  });

  it("clamps out-of-gamut colors into 0..1", () => {
    for (const v of oklchToLinearRgb(0.7, 0.4, 30)) {
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThanOrEqual(1);
    }
  });
});
