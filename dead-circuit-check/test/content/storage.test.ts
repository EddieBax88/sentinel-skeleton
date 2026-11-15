import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// Requirements 10.9, 13.13, 22.6: nothing is persisted (theme, Presets,
// inputs, Stage progress). No browser storage API is used in app source.

const SRC = join(process.cwd(), "src");

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

const files = walk(SRC).filter(
  (f) => /\.(tsx?|jsx?|mjs|html|css)$/.test(f) && !/\.test\.tsx?$/.test(f),
);

const FORBIDDEN = [
  /\blocalStorage\b/,
  /\bsessionStorage\b/,
  /\bindexedDB\b/,
  /\bdocument\s*\.\s*cookie\b/,
  /\bcookieStore\b/,
];

describe("no persistence", () => {
  it("scans at least one source file", () => {
    expect(files.length).toBeGreaterThan(0);
  });

  it("no file under src/ uses localStorage, sessionStorage, indexedDB, or document.cookie", () => {
    const offenders: string[] = [];
    for (const f of files) {
      const lines = readFileSync(f, "utf8").split("\n");
      lines.forEach((line, i) => {
        for (const re of FORBIDDEN) {
          if (re.test(line)) offenders.push(`${f}:${i + 1}: ${re}`);
        }
      });
    }
    expect(offenders).toEqual([]);
  });
});
