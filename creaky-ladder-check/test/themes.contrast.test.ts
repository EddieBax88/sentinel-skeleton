// @vitest-environment node
// The light and high-contrast themes of the pack: text and focus contrast for each token pair in use, like
// midnight-code-hunt/test/content/themes.contrast.test.ts. Light reaches 4.5:1 for text and 3:1 for outlines
// and state shapes. High-contrast reaches 7:1 for every text pair. Every value is also checked against the
// theme file of Midnight Code Hunt (or Dead Circuit Check where that file has none), so no value is new.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { contrastRatio } from "./support/contrast";

const root = join(__dirname, "..", "..");
const read = (...p: string[]) => readFileSync(join(root, ...p), "utf8");
const css = read("creaky-ladder-check", "src", "styles", "theme.css");

function block(source: string, selector: string): string {
  const start = source.indexOf(`${selector} {`);
  if (start < 0) throw new Error(`Missing block ${selector}`);
  return source.slice(start, source.indexOf("}", start));
}

function tokenIn(source: string, selector: string | null, name: string): string {
  const scope = selector === null ? source.slice(0, source.indexOf('[data-theme="light"] {')) : block(source, selector);
  const m = new RegExp(`--color-${name}:\\s*([^;]+);`).exec(scope);
  if (m === null) {
    if (selector === null) throw new Error(`Missing token ${name}`);
    return tokenIn(source, null, name);
  }
  const value = m[1]!.trim();
  const ref = /^var\(--color-([a-z-]+)\)$/.exec(value);
  return ref ? tokenIn(source, selector, ref[1]!) : value;
}

const themes = [
  { name: "light", selector: '[data-theme="light"]', text: 4.5 },
  { name: "high-contrast", selector: '[data-theme="high-contrast"]', text: 7 },
] as const;
const grounds = ["deep", "glass", "panel", "plate"];
const inks = ["ink", "muted", "live", "fault", "dead-text", "primary"];

describe.each(themes)("$name theme", ({ selector, text }) => {
  const t = (n: string) => tokenIn(css, selector, n);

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

  it("gives the page background and the edge a visible split", () => {
    expect(contrastRatio(t("edge"), t("deep"))).toBeGreaterThanOrEqual(selector.includes("high") ? 7 : 1.1);
  });
});

describe("no value is new", () => {
  const midnight = read("midnight-code-hunt", "src", "styles", "theme.css");
  const dead = read("dead-circuit-check", "src", "styles", "theme.css");
  const names = [
    "night", "panel", "plate", "hairline", "ink", "muted", "live", "fault", "dead", "dead-text", "primary", "deep", "glass", "edge", "grid",
  ];

  it.each(["dark", "light", "high-contrast"])("every %s token equals the value in Midnight Code Hunt's file, or Dead Circuit Check's where that has none", (theme) => {
    const selector = theme === "dark" ? null : `[data-theme="${theme}"]`;
    const own = (n: string): string | undefined => {
      const scope = selector === null ? css.slice(0, css.indexOf('[data-theme="light"] {')) : block(css, selector);
      return new RegExp(`--color-${n}:\\s*([^;]+);`).exec(scope)?.[1]?.trim();
    };
    const theirs = (src: string, n: string): string | undefined => {
      const scope = selector === null ? src.slice(0, src.indexOf('[data-theme="light"] {')) : block(src, selector);
      return new RegExp(`--color-${n}:\\s*([^;]+);`).exec(scope)?.[1]?.trim();
    };
    for (const n of names) {
      const mine = own(n);
      if (mine === undefined) continue;
      const wanted = theirs(midnight, n) ?? theirs(dead, n);
      expect(mine, `--color-${n} in ${theme}`).toBe(wanted);
    }
  });

  it("has the three themes", () => {
    expect(css).toContain('[data-theme="light"] {');
    expect(css).toContain('[data-theme="high-contrast"] {');
  });
});

// Commit 5 (Dec 2, 2026): Ghost Voltage's bubble reads ink on glass, with an edge border, in all three themes.
describe("Ghost Voltage's bubble", () => {
  const sheet = readFileSync(join(root, "creaky-ladder-check", "src", "styles", "index.css"), "utf8");
  const rule = (selector: string) => {
    const at = sheet.indexOf(`${selector} {`);
    if (at < 0) throw new Error(`Missing rule ${selector}`);
    return sheet.slice(at, sheet.indexOf("}", at));
  };

  it("takes ink on glass and an edge border from the pack's own tokens", () => {
    const b = rule(".clc-bubble");
    expect(b).toContain("background: var(--color-glass)");
    expect(b).toContain("color: var(--color-ink)");
    expect(b).toContain("border: 1px solid var(--color-edge)");
    expect(b).toMatch(/max-width:\s*19rem/);
    expect(b).toMatch(/font-size:\s*17px/);
  });

  it("sets the seven --ghost-* tokens from the pack's tokens", () => {
    const rootBlock = sheet.slice(sheet.indexOf(":root {"), sheet.indexOf("}", sheet.indexOf(":root {")));
    for (const name of ["ink", "night", "live", "glow", "muted", "edge"]) {
      expect(rootBlock).toMatch(new RegExp(`--ghost-${name}:\\s*var\\(--color-`));
    }
    expect(rootBlock).toContain("--ghost-font-name: var(--font-label)");
  });

  const all = [
    { name: "dark", selector: null, text: 4.5 },
    { name: "light", selector: '[data-theme="light"]', text: 4.5 },
    { name: "high-contrast", selector: '[data-theme="high-contrast"]', text: 7 },
  ] as const;
  it.each(all)("reads ink on glass at $text:1 or better, and the border and the name are seen, in $name", ({ selector, text }) => {
    const t = (n: string) => tokenIn(css, selector, n);
    expect(contrastRatio(t("ink"), t("glass"))).toBeGreaterThanOrEqual(text);
    expect(contrastRatio(t("live"), t("deep"))).toBeGreaterThanOrEqual(text);
    expect(contrastRatio(t("night"), t("primary"))).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(t("edge"), t("deep"))).toBeGreaterThanOrEqual(1.1);
  });
});
