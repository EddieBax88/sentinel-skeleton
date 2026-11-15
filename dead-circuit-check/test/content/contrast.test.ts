import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

// Validates: Requirements 11.11, 16.8, 16.10, 22.8

type Rgb = [number, number, number];
type Oklch = { l: number; c: number; h: number };

const css = readFileSync(
  resolve(process.cwd(), "src/styles/theme.css"),
  "utf8",
);

function blockBody(source: string, opener: string): string {
  const start = source.indexOf(opener);
  if (start < 0) throw new Error(`Block not found: ${opener}`);
  const open = source.indexOf("{", start);
  const close = source.indexOf("}", open);
  return source.slice(open + 1, close);
}

function parseTokens(body: string): Record<string, string> {
  const tokens: Record<string, string> = {};
  for (const m of body.matchAll(/--color-([a-z-]+):\s*([^;]+);/g)) {
    tokens[m[1]] = m[2].trim();
  }
  return tokens;
}

function parseOklch(value: string): Oklch | null {
  const m = /^oklch\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*\)$/.exec(value);
  return m ? { l: Number(m[1]), c: Number(m[2]), h: Number(m[3]) } : null;
}

function oklchToRgb({ l, c, h }: Oklch): Rgb {
  const hr = (h * Math.PI) / 180;
  const a = c * Math.cos(hr);
  const b = c * Math.sin(hr);
  const l_ = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m_ = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s_ = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const lin: Rgb = [
    4.0767416621 * l_ - 3.3077115913 * m_ + 0.2309699292 * s_,
    -1.2684380046 * l_ + 2.6097574011 * m_ - 0.3413193965 * s_,
    -0.0041960863 * l_ - 0.7034186147 * m_ + 1.707614701 * s_,
  ];
  return lin.map((v) => Math.min(1, Math.max(0, v))) as Rgb;
}

function hexToRgb(hex: string): Rgb {
  const n = parseInt(hex.slice(1), 16);
  const toLin = (v: number) => {
    const s = v / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return [toLin((n >> 16) & 255), toLin((n >> 8) & 255), toLin(n & 255)];
}

// Returns linear-light sRGB (clamped to gamut).
function toLinear(value: string): Rgb {
  if (value.startsWith("#")) return hexToRgb(value);
  const ok = parseOklch(value);
  if (!ok) throw new Error(`Unsupported color: ${value}`);
  return oklchToRgb(ok);
}

function luminance([r, g, b]: Rgb): number {
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(fg: string, bg: string): number {
  const a = luminance(toLinear(fg));
  const b = luminance(toLinear(bg));
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

const dark = parseTokens(blockBody(css, "@theme"));
const light = { ...dark, ...parseTokens(blockBody(css, '[data-theme="light"]')) };
const themes = { dark, light };

describe("theme tokens parse", () => {
  it("finds the expected tokens in both themes", () => {
    for (const t of Object.values(themes)) {
      for (const k of [
        "bg", "surface", "ink", "muted", "primary", "primary-text",
        "on-primary", "over", "over-tint", "ok", "motif",
      ]) {
        expect(t[k], k).toBeTruthy();
      }
    }
  });
});

describe.each(Object.entries(themes))("%s theme contrast", (_name, t) => {
  const surfaces = ["bg", "surface"] as const;

  for (const s of surfaces) {
    for (const text of ["ink", "muted", "primary-text", "over", "ok"]) {
      it(`${text} on ${s} is at least 4.5:1`, () => {
        expect(contrast(t[text], t[s])).toBeGreaterThanOrEqual(4.5);
      });
    }
    for (const shape of ["primary", "over", "ok", "motif"]) {
      it(`${shape} shape on ${s} is at least 3:1`, () => {
        expect(contrast(t[shape], t[s])).toBeGreaterThanOrEqual(3);
      });
    }
  }

  it("on-primary on primary is at least 4.5:1", () => {
    expect(contrast(t["on-primary"], t.primary)).toBeGreaterThanOrEqual(4.5);
  });

  it("over text on over-tint is at least 4.5:1", () => {
    expect(contrast(t.over, t["over-tint"])).toBeGreaterThanOrEqual(4.5);
  });
});

describe("dark red versus dark primary", () => {
  it("differ by at least 30 degrees of hue", () => {
    const red = parseOklch(dark.over);
    const gold = parseOklch(dark.primary);
    expect(red).not.toBeNull();
    expect(gold).not.toBeNull();
    const diff = Math.abs(red!.h - gold!.h) % 360;
    expect(Math.min(diff, 360 - diff)).toBeGreaterThanOrEqual(30);
  });
});
