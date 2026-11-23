// @vitest-environment node
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { APP_ROOT, read, walkFiles } from "../support/files";

// Guard G16. Validates: Requirement 9.8
// No source file reads the viewport width: innerWidth, ResizeObserver, clientWidth, or matchMedia with a
// width query. (matchMedia for a user setting such as reduced motion is not a width read.)
// Planted case: a temporary source file with window.innerWidth.

const WIDTH_READS: Array<[string, RegExp]> = [
  ["innerWidth", /\binnerWidth\b/],
  ["outerWidth", /\bouterWidth\b/],
  ["ResizeObserver", /\bResizeObserver\b/],
  ["clientWidth", /\bclientWidth\b/],
  ["offsetWidth", /\boffsetWidth\b/],
  ["getBoundingClientRect", /\bgetBoundingClientRect\b/],
  ["matchMedia with a width query", /matchMedia\(\s*[^)]*(?:min-|max-)?(?:device-)?width\b/],
];

/** Returns "<file>:<line> <what>" for each width read in the source files under `dir`. */
export function widthReadHits(dir: string): string[] {
  const hits: string[] = [];
  const files = walkFiles(dir).filter((p) => /\.(?:tsx?|jsx?|mjs)$/.test(p) && !/\.test\.[cm]?[jt]sx?$/.test(p));
  for (const file of files) {
    read(file)
      .split("\n")
      .forEach((line, i) => {
        for (const [what, re] of WIDTH_READS) if (re.test(line)) hits.push(`${relative(dir, file)}:${i + 1} ${what}`);
      });
  }
  return hits;
}

const temps: string[] = [];
afterEach(() => {
  while (temps.length) rmSync(temps.pop() as string, { recursive: true, force: true });
});

describe("G16 no width script", () => {
  it("no source file under src reads the viewport width", () => {
    const hits = widthReadHits(join(APP_ROOT, "src"));
    expect(hits, hits.join("; ")).toEqual([]);
  });

  it("names a planted temporary source file with window.innerWidth (planted case)", () => {
    const dir = mkdtempSync(join(tmpdir(), "g16-"));
    temps.push(dir);
    mkdirSync(join(dir, "ui"));
    writeFileSync(join(dir, "ui", "Planted.ts"), "export const w = window.innerWidth;\n");
    expect(widthReadHits(dir)).toEqual(["ui/Planted.ts:1 innerWidth"]);
  });

  it("names the other reads, and lets a reduced-motion query through", () => {
    const dir = mkdtempSync(join(tmpdir(), "g16-"));
    temps.push(dir);
    writeFileSync(
      join(dir, "a.ts"),
      [
        "new ResizeObserver(() => {});",
        "const a = el.clientWidth;",
        'const m = window.matchMedia("(min-width: 64rem)");',
        'const r = window.matchMedia("(prefers-reduced-motion: reduce)");',
      ].join("\n"),
    );
    expect(widthReadHits(dir)).toEqual(["a.ts:1 ResizeObserver", "a.ts:2 clientWidth", "a.ts:3 matchMedia with a width query"]);
  });
});
