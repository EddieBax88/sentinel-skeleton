// @vitest-environment node
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { APP_ROOT } from "../support/files";

// Master polish, Commit 2 (Dec 2, 2026). The stylesheet rules a browser measures, kept in place.
const css = readFileSync(join(APP_ROOT, "src", "styles", "index.css"), "utf8");

function block(selector: string, from = 0): string {
  const at = css.indexOf(selector, from);
  expect(at, selector).toBeGreaterThanOrEqual(0);
  const open = css.indexOf("{", at);
  return css.slice(open + 1, css.indexOf("}", open));
}

describe("the step screen in one window", () => {
  it("is one column in today's order below 64rem", () => {
    const base = block(".dcc-step {");
    expect(base).toMatch(/grid-template-areas:\s*"side"\s*"work"\s*"back"/);
  });

  it("is two columns from 64rem: the work on the left, the Preset choice, picture, and Back on the right", () => {
    const at = css.indexOf("@media (min-width: 64rem)");
    expect(at).toBeGreaterThan(0);
    const inside = block(".dcc-step {", at);
    expect(inside).toMatch(/grid-template-areas:\s*"work side"\s*"work back"/);
    expect(inside).toMatch(/grid-template-columns:\s*minmax\(0, 1\.05fr\) minmax\(0, 1fr\)/);
    expect(block(".dcc-end-cols {", at)).toMatch(/grid-template-columns:\s*minmax\(0, 1\.05fr\) minmax\(0, 1fr\)/);
  });

  it("leaves no tall gap under Ghost Voltage's bubble", () => {
    expect(block(".dcc-bubble {")).toMatch(/margin:\s*0 0 0\.5rem/);
  });
});

describe("the Book Map slot and the stacked rung", () => {
  it("lays six contacts out as a row from 76rem, like the shared rung", () => {
    expect(css).toMatch(/@media \(min-width: 76rem\) \{\s*\.book-map-slot\[data-steps="6"\]/);
    expect(css).not.toContain("82rem");
  });

  it("insets a stacked rung and its slot to the page column, and never selects a class of the shared rung", () => {
    expect(css).toMatch(/\[data-band="rung"\] > \[data-steps\] \{\s*width: min\(70rem, calc\(100% - 2rem\)\);\s*margin-inline: auto;/);
    expect(css).toMatch(/@media \(max-width: 61\.99rem\)/);
    expect(css).toMatch(/@media \(max-width: 72\.99rem\)[\s\S]*data-steps="5"/);
    expect(css).toMatch(/@media \(max-width: 75\.99rem\)[\s\S]*data-steps="6"/);
    // Seven or more contacts are always stacked.
    expect(css).toMatch(/:not\(\[data-steps="0"\][^)]*\[data-steps="6"\]\)/);
  });
});

describe("the light theme", () => {
  it("turns off the radial glow layer and keeps the grid lines", () => {
    const light = block('[data-theme="light"] .dcc-grid');
    expect(light).not.toContain("radial-gradient");
    expect((light.match(/linear-gradient/g) ?? []).length).toBe(4);
    expect(block(".dcc-grid {")).toContain("radial-gradient");
  });
});

describe("the fill meter", () => {
  it("fills the width it is given, and moves two legend entries down on a narrow screen", () => {
    expect(block(".dcc-box-meter {")).toContain("overflow: visible");
    expect(css).toMatch(/@media \(max-width: 40rem\)[\s\S]*data-legend="devices"/);
  });
});
