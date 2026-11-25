// @vitest-environment node
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { APP_ROOT, read } from "../support/files";

// Guard G04. Validates: Requirement 4.4
// Every --rung-* name that rung.css reads (found at run time) is set in index.css as a
// var(--color-...) or var(--font-...) reference and holds no color literal. Every referenced
// --color-* exists in the dark block of theme.css (and the light block holds only overrides).
// Planted case: a stylesheet that leaves out --rung-dead-text.

const COLOR_LITERAL = /#[0-9a-fA-F]{3,8}\b|\b(?:oklch|oklab|rgba?|hsla?|hwb|lab|lch|color)\(/i;

function block(css: string, opener: string): string {
  const start = css.indexOf(opener);
  if (start < 0) return "";
  const open = css.indexOf("{", start);
  return css.slice(open + 1, css.indexOf("}", open));
}

/** Names read by the shared stylesheet. */
export function rungNamesRead(rungCss: string): string[] {
  return [...new Set([...rungCss.matchAll(/var\((--rung-[a-z-]+)/g)].map((m) => m[1]))];
}

/** Returns one message per problem; each names the offending token. */
export function rungTokenProblems(rungCss: string, indexCss: string, themeCss: string): string[] {
  const problems: string[] = [];
  const names = rungNamesRead(rungCss);
  if (names.length === 0) problems.push("rung.css reads no --rung-* name");
  const root = block(indexCss, ":root");
  const dark = block(themeCss, "@theme");
  for (const name of names) {
    const m = new RegExp(`${name}\\s*:\\s*([^;]+);`).exec(root);
    if (!m) {
      problems.push(`${name} is not set under :root in index.css`);
      continue;
    }
    const value = m[1].trim();
    if (COLOR_LITERAL.test(value)) problems.push(`${name} holds a color literal: ${value}`);
    const ref = /^var\((--(?:color|font)-[a-z-]+)\)$/.exec(value);
    if (!ref) {
      problems.push(`${name} is not a var(--color-...) or var(--font-...) reference: ${value}`);
      continue;
    }
    if (!new RegExp(`${ref[1]}\\s*:`).test(dark)) problems.push(`${name} refers to ${ref[1]}, which the dark block does not define`);
  }
  return problems;
}

const rungCss = read(join(APP_ROOT, "..", "packages", "trail-rung", "src", "rung.css"));
const indexCss = read(join(APP_ROOT, "src", "styles", "index.css"));
const themeCss = read(join(APP_ROOT, "src", "styles", "theme.css"));

describe("G04 Rung_Tokens", () => {
  it("every --rung-* name rung.css reads is set from a theme token, with no color literal", () => {
    expect(rungNamesRead(rungCss).length).toBeGreaterThanOrEqual(11);
    const problems = rungTokenProblems(rungCss, indexCss, themeCss);
    expect(problems, problems.join("; ")).toEqual([]);
  });

  it("names --rung-dead-text in a planted stylesheet that leaves it out (planted case)", () => {
    const planted = indexCss.replace(/\s*--rung-dead-text:[^;]*;/, "");
    expect(planted).not.toBe(indexCss);
    const problems = rungTokenProblems(rungCss, planted, themeCss);
    expect(problems).toEqual(["--rung-dead-text is not set under :root in index.css"]);
  });

  it("names a color literal and a missing theme token", () => {
    const literal = indexCss.replace("--rung-live: var(--color-live);", "--rung-live: #f5c400;");
    expect(rungTokenProblems(rungCss, literal, themeCss).join("\n")).toContain("--rung-live holds a color literal");
    const missing = indexCss.replace("var(--color-plate)", "var(--color-nothing)");
    expect(rungTokenProblems(rungCss, missing, themeCss).join("\n")).toContain("--color-nothing");
  });
});

describe("G04 Rung_Tokens, Book map (book-map Gated Edit 5 (c))", () => {
  const bookCss = read(join(APP_ROOT, "..", "packages", "book-map", "src", "book-map.css"));

  it("reads only names that rung.css reads, and every one of them is set from a theme token", () => {
    const rungNames = new Set(rungNamesRead(rungCss));
    const bookNames = rungNamesRead(bookCss);
    expect(bookNames.length).toBeGreaterThan(0);
    for (const name of bookNames) expect(rungNames.has(name), name).toBe(true);
    expect(rungTokenProblems(bookCss, indexCss, themeCss)).toEqual([]);
  });

  it("names a planted Book map stylesheet that reads a name rung.css does not read (planted case)", () => {
    const planted = `${bookCss}\n.bm-x { fill: var(--rung-planted); }\n`;
    const rungNames = new Set(rungNamesRead(rungCss));
    expect(rungNamesRead(planted).filter((n) => !rungNames.has(n))).toEqual(["--rung-planted"]);
  });
});
