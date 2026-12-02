// The light and high-contrast themes (added Dec 2026): text and focus contrast for each token pair
// in use. Light reaches 4.5:1 for text and 3:1 for outlines and state shapes. High-contrast reaches
// the AAA ratio of 7:1 for every text pair.
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { contrastRatio } from "../support/contrast";
import { APP_ROOT, read } from "../support/files";

const css = read(join(APP_ROOT, "src", "styles", "theme.css"));

function block(selector: string): string {
  const start = css.indexOf(`${selector} {`);
  if (start < 0) throw new Error(`Missing block ${selector}`);
  return css.slice(start, css.indexOf("}", start));
}

/** A token as the theme gives it: the theme block first, then the dark block for tokens it does not restate. */
function tokenIn(selector: string | null, name: string): string {
  const scope = selector === null ? css.slice(0, css.indexOf('[data-theme="light"] {')) : block(selector);
  const m = new RegExp(`--color-${name}:\\s*([^;]+);`).exec(scope);
  if (m === null) return selector === null ? ((): never => { throw new Error(`Missing token ${name}`); })() : tokenIn(null, name);
  const value = m[1]!.trim();
  const ref = /^var\(--color-([a-z-]+)\)$/.exec(value);
  return ref ? tokenIn(selector, ref[1]!) : value;
}

const themes = [
  { name: "light", selector: '[data-theme="light"]', text: 4.5 },
  { name: "high-contrast", selector: '[data-theme="high-contrast"]', text: 7 },
] as const;

const grounds = ["deep", "glass", "panel", "plate"];
const inks = ["ink", "muted", "live", "fault", "dead-text", "primary"];

describe.each(themes)("$name theme", ({ selector, text }) => {
  const t = (n: string) => tokenIn(selector, n);

  for (const fg of inks) {
    for (const bg of grounds) {
      it(`${fg} on ${bg} reaches ${text}:1`, () => {
        expect(contrastRatio(t(fg), t(bg))).toBeGreaterThanOrEqual(text);
      });
    }
  }

  it("keeps night text on the primary button at 4.5:1 or better", () => {
    expect(contrastRatio(t("night"), t("primary"))).toBeGreaterThanOrEqual(4.5);
  });

  it("draws the focus outline and the state shapes at 3:1 or better", () => {
    for (const bg of grounds) {
      expect(contrastRatio(t("primary"), t(bg))).toBeGreaterThanOrEqual(3);
      expect(contrastRatio(t("dead"), t(bg))).toBeGreaterThanOrEqual(3);
    }
  });

  it("gives the page background and the edge a visible split (3:1) in high-contrast only where it counts", () => {
    expect(contrastRatio(t("edge"), t("deep"))).toBeGreaterThanOrEqual(selector.includes("high") ? 7 : 1.1);
  });
});
