// @vitest-environment node
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative, resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { APP_ROOT, read, walkFiles } from "../support/files";

// Guard MU-G7 (G-I). Validates: Requirements 1.16, 3.4
// No stylesheet or class string of the app src or of packages/book-map/src selects a .tr- class.
// Planted case: a temporary stylesheet with .tr-step { padding: 0; }.

const SELECTS = /\.tr-[a-z][\w-]*|\[class[~^$*|]?=["']?tr-|querySelector(?:All)?\(\s*["'`][^"'`]*\btr-/;

export function rungSelectorHits(dir: string): string[] {
  const hits: string[] = [];
  for (const file of walkFiles(dir).filter((p) => /\.(?:css|tsx?|html)$/.test(p) && !/\.test\.[cm]?[jt]sx?$/.test(p))) {
    read(file)
      .split("\n")
      .forEach((line, i) => {
        if (SELECTS.test(line)) hits.push(`${relative(dir, file)}:${i + 1} ${line.trim()}`);
      });
  }
  return hits;
}

const temps: string[] = [];
afterEach(() => {
  while (temps.length) rmSync(temps.pop()!, { recursive: true, force: true });
});

describe("MU-G7: no selector on the rung's classes", () => {
  it("none in the app src or the Book map package", () => {
    expect(rungSelectorHits(join(APP_ROOT, "src"))).toEqual([]);
    expect(rungSelectorHits(resolve(APP_ROOT, "..", "packages", "book-map", "src"))).toEqual([]);
  });

  it("names a planted stylesheet (planted case)", () => {
    const dir = mkdtempSync(join(tmpdir(), "mu-g7-"));
    temps.push(dir);
    writeFileSync(join(dir, "planted.css"), ".tr-step { padding: 0; }\n");
    expect(rungSelectorHits(dir)).toEqual(["planted.css:1 .tr-step { padding: 0; }"]);
  });
});
