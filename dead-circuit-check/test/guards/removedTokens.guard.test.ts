// @vitest-environment node
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { APP_ROOT, read, walkFiles } from "../support/files";

// Guard G02. Validates: Requirement 4.5
// No source file names a removed color token (ok, motif, motif-warm, surface) in a class, a style, or a var().
// Planted case: a temporary source file with fill-ok.

const UTILITY =
  /(?<![\w-])(?:[a-z-]+:)*(?:bg|text|border|fill|stroke|outline|ring|from|to|via|divide|decoration|accent|caret|shadow)-(?:motif-warm|motif|surface|ok)(?![\w-])/;
const VARIABLE = /--color-(?:motif-warm|motif|surface|ok)(?![\w-])/;

/** Returns "<file>:<line> <match>" for each offence in the source files under `dir`. */
export function removedTokenHits(dir: string): string[] {
  const hits: string[] = [];
  const files = walkFiles(dir).filter((p) => /\.(?:tsx?|css|html)$/.test(p) && !/\.test\.[cm]?[jt]sx?$/.test(p));
  for (const file of files) {
    read(file)
      .split("\n")
      .forEach((line, i) => {
        const m = UTILITY.exec(line) ?? VARIABLE.exec(line);
        if (m) hits.push(`${relative(dir, file)}:${i + 1} ${m[0]}`);
      });
  }
  return hits;
}

const temps: string[] = [];
afterEach(() => {
  while (temps.length) rmSync(temps.pop() as string, { recursive: true, force: true });
});

describe("G02 removed color tokens", () => {
  it("no source file in src names a removed token", () => {
    const hits = removedTokenHits(join(APP_ROOT, "src"));
    expect(hits, hits.join("; ")).toEqual([]);
  });

  it("names the offender in a planted temporary source file (planted case)", () => {
    const dir = mkdtempSync(join(tmpdir(), "g02-"));
    temps.push(dir);
    mkdirSync(join(dir, "ui"));
    writeFileSync(join(dir, "ui", "Planted.tsx"), 'export const x = <rect className="fill-ok" />;\n');
    writeFileSync(join(dir, "ui", "Planted2.css"), ".a { color: var(--color-motif); }\n");
    const hits = removedTokenHits(dir);
    expect(hits.some((h) => h.startsWith("ui/Planted.tsx:1") && h.includes("fill-ok"))).toBe(true);
    expect(hits.some((h) => h.startsWith("ui/Planted2.css:1"))).toBe(true);
  });

  it("does not flag the kept tokens", () => {
    const dir = mkdtempSync(join(tmpdir(), "g02-"));
    temps.push(dir);
    writeFileSync(join(dir, "A.tsx"), '<g className="fill-live stroke-over bg-panel border-hairline text-ink fill-over-tint" />\n');
    expect(removedTokenHits(dir)).toEqual([]);
  });
});
