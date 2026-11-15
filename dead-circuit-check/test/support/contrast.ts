// WCAG 2.x contrast helpers. Accepts #rrggbb hex and oklch(L C H) colors.
import { luminanceOfLinear, oklchToLinearRgb, type LinearRgb } from "./oklch";

export type Rgb = LinearRgb; // linear-light 0..1

function srgbToLinear(c: number): number {
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

export function parseColor(input: string): Rgb {
  const s = input.trim();
  const hex = /^#([0-9a-f]{6})$/i.exec(s);
  if (hex) {
    const n = parseInt(hex[1], 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) =>
      srgbToLinear(v / 255),
    ) as unknown as Rgb;
  }
  const ok = /^oklch\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*\)$/i.exec(s);
  if (ok) return oklchToLinearRgb(Number(ok[1]), Number(ok[2]), Number(ok[3]));
  throw new Error(`Unsupported color: ${input}`);
}

export function relativeLuminance(color: string): number {
  return luminanceOfLinear(parseColor(color));
}

export function contrastRatio(a: string, b: string): number {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}
