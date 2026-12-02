// @vitest-environment node
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { APP_ROOT } from "../support/files";

// Master polish, Commit 4 (Dec 2, 2026): the stylesheet rules a browser measures, and the pack README.
const css = readFileSync(join(APP_ROOT, "src", "styles", "index.css"), "utf8");

function block(selector: string, from = 0): string {
  const at = css.indexOf(selector, from);
  expect(at, selector).toBeGreaterThanOrEqual(0);
  const open = css.indexOf("{", at);
  return css.slice(open + 1, css.indexOf("}", open));
}

describe("Ghost Voltage in the title row (item C)", () => {
  it("is hidden by default and shown only from 75rem wide", () => {
    expect(block(".dcc-intro .dcc-title-ghost {")).toMatch(/display:\s*none/);
    const at = css.indexOf("@media (min-width: 75rem)");
    expect(at).toBeGreaterThan(0);
    expect(block(".dcc-intro .dcc-title-ghost {", at)).toMatch(/display:\s*flex/);
  });

  it("keeps to the size budget: about 56 by 64 px, bubble at most 260 px", () => {
    const at = css.indexOf("@media (min-width: 75rem)");
    expect(block(".dcc-title-ghost .gv-ghost {", at)).toMatch(/width:\s*3\.5rem;[\s\S]*height:\s*4rem/);
    expect(block(".dcc-title-ghost .dcc-bubble {", at)).toMatch(/max-width:\s*16\.25rem/);
  });
});

describe("the Stage chips (item D3)", () => {
  it("sit in one row from 64rem, with text of 14 px or more", () => {
    const at = css.indexOf("@media (min-width: 64rem)");
    expect(at).toBeGreaterThan(0);
    expect(block(".dcc-chips {", at)).toMatch(/flex-wrap:\s*nowrap/);
    const chip = block(".dcc-chips > li {", at);
    const size = /font-size:\s*([\d.]+)rem/.exec(chip);
    expect(size).not.toBeNull();
    expect(Number(size![1]) * 16).toBeGreaterThanOrEqual(14);
  });
});

describe("the example pack README (item D2)", () => {
  it("says the pack holds one image file, its icon, and saves one thing, the theme", () => {
    const readme = readFileSync(join(APP_ROOT, "..", "creaky-ladder-check", "README.md"), "utf8");
    expect(readme).toContain("The pack holds one image file, its icon, and makes no network call.");
    expect(readme).toContain("It saves one thing on the device, the theme.");
    expect(readme).not.toContain("holds no image file");
    expect(readme).not.toContain("saves nothing");
  });
});
