// OKLCH to sRGB conversion and relative luminance, used by the contrast test.

/** Linear-light RGB, each channel 0..1. */
export type LinearRgb = readonly [number, number, number];

const clamp01 = (n: number): number => Math.min(1, Math.max(0, n));

/** Convert OKLCH (L 0..1, chroma, hue in degrees) to linear-light sRGB, clamped to gamut. */
export function oklchToLinearRgb(l: number, c: number, hDeg: number): LinearRgb {
  const h = (hDeg * Math.PI) / 180;
  const a = c * Math.cos(h);
  const b = c * Math.sin(h);
  const l_ = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m_ = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s_ = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    clamp01(4.0767416621 * l_ - 3.3077115913 * m_ + 0.2309699292 * s_),
    clamp01(-1.2684380046 * l_ + 2.6097574011 * m_ - 0.3413193965 * s_),
    clamp01(-0.0041960863 * l_ - 0.7034186147 * m_ + 1.707614701 * s_),
  ];
}

/** Gamma-encode one linear channel to sRGB 0..1. */
export function linearToSrgb(c: number): number {
  const v = clamp01(c);
  return v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055;
}

/** Convert OKLCH to gamma-encoded sRGB channels 0..255 (rounded). */
export function oklchToSrgb255(l: number, c: number, hDeg: number): [number, number, number] {
  const [r, g, b] = oklchToLinearRgb(l, c, hDeg);
  return [r, g, b].map((v) => Math.round(linearToSrgb(v) * 255)) as [number, number, number];
}

/** WCAG relative luminance from linear-light RGB. */
export function luminanceOfLinear(rgb: LinearRgb): number {
  return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
}

/** Relative luminance of an OKLCH color. */
export function oklchLuminance(l: number, c: number, hDeg: number): number {
  return luminanceOfLinear(oklchToLinearRgb(l, c, hDeg));
}
