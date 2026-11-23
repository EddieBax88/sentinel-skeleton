// @vitest-environment node
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { APP_ROOT, read, walkFiles } from "../support/files";

// Guard G05. Validates: Requirement 4.13
// No stylesheet or class string of the app selects a .tr- class of the Shared_Rung.
// Planted case: a temporary stylesheet with .tr-step { padding: 0; }.

const SELECTS = /\.tr-[a-z][\w-]*|\[class[~^$*|]?=["']?tr-|querySelector(?:All)?\(\s*["'`][^"'`]*\btr-/;

/** Returns "<file>:<line> <text>" for each stylesheet or source line under `dir` that selects a .tr- class. */
export function rungOverrideHits(dir: string): string[] {
  const hits: string[] = [];
  const files = walkFiles(dir).filter((p) => /\.(?:css|tsx?|html)$/.test(p) && !/\.test\.[cm]?[jt]sx?$/.test(p));
  for (const file of files) {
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
  while (temps.length) rmSync(temps.pop() as string, { recursive: true, force: true });
});

describe("G05 no override of the Shared_Rung", () => {
  it("no stylesheet or source file of the app selects a .tr- class", () => {
    const hits = rungOverrideHits(join(APP_ROOT, "src"));
    expect(hits, hits.join("\n")).toEqual([]);
    expect(read(join(APP_ROOT, "index.html"))).not.toMatch(SELECTS);
  });

  it("names a planted temporary stylesheet with .tr-step { padding: 0; } (planted case)", () => {
    const dir = mkdtempSync(join(tmpdir(), "g05-"));
    temps.push(dir);
    mkdirSync(join(dir, "styles"));
    writeFileSync(join(dir, "styles", "planted.css"), ".tr-step { padding: 0; }\n");
    expect(rungOverrideHits(dir)).toEqual(["styles/planted.css:1 .tr-step { padding: 0; }"]);
  });

  it("names a class string with an arbitrary variant and a querySelector", () => {
    const dir = mkdtempSync(join(tmpdir(), "g05-"));
    temps.push(dir);
    writeFileSync(join(dir, "A.tsx"), 'const c = "[&_.tr-step]:p-0";\ndocument.querySelector(".tr-light");\n');
    expect(rungOverrideHits(dir)).toHaveLength(2);
  });
});
