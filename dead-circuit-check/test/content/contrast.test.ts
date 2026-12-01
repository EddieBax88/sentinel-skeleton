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

function resolveAliases(tokens: Record<string, string>): Record<string, string> {
  const out = { ...tokens };
  for (const k of Object.keys(out)) {
    const ref = /^var\(--color-([a-z-]+)\)$/.exec(out[k]);
    if (ref && out[ref[1]] !== undefined) out[k] = out[ref[1]];
  }
  return out;
}

function hueOf(value: string): number {
  const [r, g, b] = toLinear(value);
  return ((Math.atan2(Math.sqrt(3) * (g - b), 2 * r - g - b) * 180) / Math.PI + 360) % 360;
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

const darkBlock = parseTokens(blockBody(css, "@theme"));
const dark = resolveAliases(darkBlock);
const light = resolveAliases({ ...darkBlock, ...parseTokens(blockBody(css, '[data-theme="light"]')) });
const themes = { dark, light };

describe("theme tokens parse", () => {
  it("finds the expected tokens in both themes", () => {
    for (const t of Object.values(themes)) {
      for (const k of [
        "bg", "panel", "plate", "ink", "muted", "primary", "primary-text", "on-primary",
        "over", "over-tint", "live", "fault", "dead", "dead-text", "hairline",
        "deep", "glass", "edge", "grid",
      ]) {
        expect(t[k], k).toBeTruthy();
      }
    }
  });
});

describe.each(Object.entries(themes))("%s theme contrast", (_name, t) => {
  const surfaces = ["bg", "panel", "plate"] as const;

  for (const s of surfaces) {
    for (const text of ["ink", "muted", "primary-text", "over", "live", "fault", "dead-text"]) {
      it(`${text} on ${s} is at least 4.5:1`, () => {
        expect(contrast(t[text], t[s])).toBeGreaterThanOrEqual(4.5);
      });
    }
    for (const shape of ["primary", "over", "live", "fault", "dead"]) {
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

// The blueprint surfaces: the page (deep) and the speech bubble and header pill (glass). Each text color
// of the app must read on both, in both themes.
describe.each(Object.entries(themes))("%s theme, the blueprint surfaces", (_name, t) => {
  for (const s of ["deep", "glass"] as const) {
    for (const text of ["ink", "muted", "primary-text", "live", "fault", "dead-text"]) {
      it(`${text} on ${s} is at least 4.5:1`, () => {
        expect(contrast(t[text], t[s])).toBeGreaterThanOrEqual(4.5);
      });
    }
  }

  it("the page color on live is at least 4.5:1 (the current app's name on the pill)", () => {
    expect(contrast(t.bg, t.live)).toBeGreaterThanOrEqual(4.5);
  });
});

describe("dark red versus dark primary", () => {
  it("differ by at least 30 degrees of hue", () => {
    const red = hueOf(dark.over);
    const gold = hueOf(dark.primary);
    const diff = Math.abs(red - gold) % 360;
    expect(Math.min(diff, 360 - diff)).toBeGreaterThanOrEqual(30);
  });
});

describe("D13 instrument panel pairs", () => {
  const hexOf = (v: string) => v.toLowerCase();

  it("dark values are the founder's values", () => {
    expect(hexOf(dark.live)).toBe("#f5c400");
    expect(hexOf(dark.fault)).toBe("#ff4558");
    expect(hexOf(dark.dead)).toBe("#5f6a7b");
    expect(hexOf(dark["dead-text"])).toBe("#8d97a6");
    expect(hexOf(dark.panel)).toBe("#11141a");
    expect(hexOf(dark.plate)).toBe("#171b22");
    expect(hexOf(dark.hairline)).toBe("#272d38");
    expect(hexOf(dark.ink)).toBe("#eef0f2");
    expect(hexOf(dark.muted)).toBe("#a6afbb");
    expect(hexOf(dark.bg)).toBe("#050607");
    // The four blueprint colors, the same as Midnight Code Hunt (item 6, Nov 30, 2026).
    expect(hexOf(dark.deep)).toBe("#060b16");
    expect(hexOf(dark.glass)).toBe("#0e1626");
    expect(hexOf(dark.edge)).toBe("#22324f");
    expect(hexOf(dark.grid)).toBe("#4d8fff");
  });

  it("over is an alias of fault in both themes", () => {
    expect(darkBlock.over).toBe("var(--color-fault)");
    expect(dark.over).toBe(dark.fault);
    expect(light.over).toBe(light.fault);
  });

  describe.each(Object.entries(themes))("%s theme", (_name, t) => {
    for (const s of ["bg", "panel", "plate"] as const) {
      it(`the focus ring (primary) on ${s} is at least 3:1`, () => {
        expect(contrast(t.primary, t[s])).toBeGreaterThanOrEqual(3);
      });
      it(`dead metal on ${s} is at least 3:1 and dead text is at least 4.5:1`, () => {
        expect(contrast(t.dead, t[s])).toBeGreaterThanOrEqual(3);
        expect(contrast(t["dead-text"], t[s])).toBeGreaterThanOrEqual(4.5);
      });
    }

    it("fault text on over-tint is at least 4.5:1", () => {
      expect(contrast(t.fault, t["over-tint"])).toBeGreaterThanOrEqual(4.5);
    });
  });

  it("dark fault and dark primary differ by at least 30 degrees of hue", () => {
    const diff = Math.abs(hueOf(dark.fault) - hueOf(dark.primary)) % 360;
    expect(Math.min(diff, 360 - diff)).toBeGreaterThanOrEqual(30);
  });
});
