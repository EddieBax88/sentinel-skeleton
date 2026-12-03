// @vitest-environment node
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// Master polish, Commit 2 (Dec 2, 2026): the drill rows, the search box, and the light theme.
const css = readFileSync(join(__dirname, "..", "..", "src", "styles", "index.css"), "utf8");

function block(selector: string): string {
  const at = css.indexOf(selector);
  expect(at, selector).toBeGreaterThanOrEqual(0);
  const open = css.indexOf("{", at);
  return css.slice(open + 1, css.indexOf("}", open));
}

describe("the drill rows", () => {
  it("are one divided list: a hairline between rows, no box around a row, no glow", () => {
    const card = block(".mch-card {");
    expect(card).toMatch(/border-bottom:\s*1px solid var\(--color-edge\)/);
    expect(card).toMatch(/border:\s*0/);
    expect(card).toMatch(/box-shadow:\s*none/);
    expect(card).toMatch(/min-height:\s*3rem/);
    expect(css).not.toMatch(/\.mch-card:hover/);
    expect(block('.mch-mode[data-mode="guided"]')).not.toContain("box-shadow");
  });

  it("keeps two columns from 48rem", () => {
    expect(css).toMatch(/@media \(min-width:48rem\) \{\s*\.mch-cards \{\s*display: grid;\s*grid-template-columns: repeat\(2, minmax\(0, 1fr\)\)/);
  });

  it("has a search box at least 44 px tall and as wide as the list", () => {
    const search = block(".mch-search {");
    expect(search).toMatch(/width:\s*100%/);
    expect(search).toMatch(/min-height:\s*2\.75rem/);
  });
});

describe("the light theme", () => {
  it("has no glow layer, no headline text shadow, and no glow around the brand dot", () => {
    expect(block('[data-theme="light"] .mch-grid')).not.toContain("radial-gradient");
    expect(block('[data-theme="light"] .mch-app[data-hero="true"] .mch-title')).toMatch(/text-shadow:\s*none/);
    expect(block('[data-theme="light"] .mch-brand::before')).toMatch(/box-shadow:\s*none/);
    expect(block(".mch-grid, .mch-beam")).toBeTruthy();
    expect(block(".mch-grid {")).toContain("radial-gradient");
  });

  it("lays six contacts out as a row from 76rem in the Book Map slot", () => {
    expect(css).toMatch(/@media \(min-width: 76rem\) \{\s*\.book-map-slot\[data-steps="6"\]/);
    expect(css).not.toContain("82rem");
  });
});
