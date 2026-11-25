// @vitest-environment node
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { FIXED } from "../../src/copy/strings";
import { APP_ROOT } from "../support/files";

// MU-D9. Validates: Requirements 6.1, 6.2, 6.5, 9.12
// The meter readings of this app fit on one line of the meter in the row layout, by the arithmetic of
// design section 7.2 with the numbers read from rung.css (the number font advances 0.6 em per glyph).

const css = readFileSync(resolve(APP_ROOT, "..", "packages", "trail-rung", "src", "rung.css"), "utf8");
const media = css.search(/@media/);
const rule = (sel: string, inMedia: boolean) => {
  const part = inMedia ? css.slice(media) : css.slice(0, media);
  return [...part.matchAll(/([^{}]+)\{([^{}]*)\}/g)].find((m) => m[1]!.trim().endsWith(sel))![2]!;
};
const px = (v: string) => (v.endsWith("rem") ? Number(v.slice(0, -3)) * 16 : Number(v.replace("px", "")));

describe("MU-D9: the meter readings of Midnight Code Hunt fit", () => {
  it("fits each reading in the text room of the meter", () => {
    const end = rule(".tr-end", true);
    const meter = rule(".tr-meter", false);
    const first = rule(".tr-meter::first-line", false);
    const room =
      px(/flex:\s*0 0 ([\d.]+rem)/.exec(end)![1]!) -
      2 * px(/padding:\s*[\d.]+rem\s+([\d.]+rem)/.exec(end)![1]!) -
      2 * px(/padding:\s*[\d.]+rem\s+([\d.]+rem)/.exec(meter)![1]!) -
      2 * px(/border:\s*(\d+px)/.exec(meter)![1]!);
    const size = px(/font-size:\s*([\d.]+rem)/.exec(first)![1]!);
    const spacing = /letter-spacing:\s*0;/.test(first) ? 0 : 0.05 * 16;
    expect(size).toBeGreaterThanOrEqual(16);
    for (const reading of [FIXED.meterLitReading, FIXED.meterOpenReading]) {
      expect(reading.length * (0.6 * size + spacing), reading).toBeLessThanOrEqual(room);
    }
  });
});
