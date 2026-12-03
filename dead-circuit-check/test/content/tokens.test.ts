/**
 * Token test (task 14.7).
 * Color values live only in src/styles/theme.css; every other file refers to
 * tokens by name. The Red_Token (--color-fault) is defined once per theme.
 *
 * Validates: Requirements 11.16, 16.4
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = process.cwd();
const THEME = join(ROOT, "src", "styles", "theme.css");

const SCANNED_EXT = /\.(ts|tsx|css|html|svg)$/;
const TEST_FILE = /\.test\.(ts|tsx)$/;

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

/** Non-test source files that must not hold color values. */
function sourceFiles(): string[] {
  const files = walk(join(ROOT, "src"))
    .filter((f) => SCANNED_EXT.test(f) && !TEST_FILE.test(f))
    .filter((f) => f !== THEME);
  files.push(join(ROOT, "index.html"));
  return files;
}

const COLOR_PATTERNS: Array<[string, RegExp]> = [
  ["hex color", /#[0-9a-fA-F]{3,8}\b/],
  ["color function", /\b(?:oklch|oklab|lab|lch|rgba?|hsla?|hwb|color)\(/i],
  [
    "named color",
    /\b(?:white|black|red|green|blue|yellow|orange|purple|gray|grey|pink|cyan|magenta|teal|navy|maroon|crimson|gold)\b(?=\s*[;,)}"'`])/i,
  ],
  [
    "tailwind palette class",
    /\b(?:bg|text|border|fill|stroke|ring|from|to|via|outline|divide|accent|caret|shadow)-(?:white|black|red|green|blue|yellow|orange|purple|gray|grey|pink|cyan|teal|slate|zinc|neutral|stone|amber|lime|emerald|sky|indigo|violet|fuchsia|rose)(?:-\d{2,3})?\b/,
  ],
];

/** Strip comments so prose such as "#1 pick" or "red" in docs does not trip. */
function stripComments(src: string): string {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/(^|[^:])\/\/.*$/gm, "$1");
}

describe("color tokens", () => {
  it("scans a non-empty set of files", () => {
    expect(sourceFiles().length).toBeGreaterThan(5);
  });

  it("holds color values only in src/styles/theme.css", () => {
    const violations: string[] = [];
    for (const file of sourceFiles()) {
      const lines = stripComments(readFileSync(file, "utf8")).split("\n");
      lines.forEach((line, i) => {
        for (const [label, re] of COLOR_PATTERNS) {
          const m = re.exec(line);
          if (m) {
            violations.push(
              `${relative(ROOT, file).split(sep).join("/")}:${i + 1} ${label}: ${m[0]}`,
            );
          }
        }
      });
    }
    expect(violations).toEqual([]);
  });

  it("theme.css defines color values", () => {
    const css = readFileSync(THEME, "utf8");
    expect(css).toMatch(/oklch\(/);
  });

  it("defines the Red_Token exactly once in each theme", () => {
    const css = stripComments(readFileSync(THEME, "utf8"));
    const light = css.indexOf('[data-theme="light"]');
    expect(light).toBeGreaterThan(-1);
    // The high-contrast block (added Dec 2026) is the third theme and holds its own Red_Token once.
    const high = css.indexOf('[data-theme="high-contrast"]');
    expect(high).toBeGreaterThan(light);
    const dark = css.slice(0, light);
    const lightBlock = css.slice(light, high);
    const highBlock = css.slice(high);
    const decl = /--color-fault\s*:/g;
    expect(dark.match(decl) ?? []).toHaveLength(1);
    expect(lightBlock.match(decl) ?? []).toHaveLength(1);
    expect(highBlock.match(decl) ?? []).toHaveLength(1);
    expect(stripComments(readFileSync(THEME, "utf8")).match(/--color-over\s*:/g) ?? []).toHaveLength(1);
  });

  it("does not define the Red_Token outside theme.css", () => {
    for (const file of sourceFiles()) {
      const src = stripComments(readFileSync(file, "utf8"));
      expect(src, relative(ROOT, file)).not.toMatch(/--color-(?:over|fault)\s*:/);
    }
  });
});
