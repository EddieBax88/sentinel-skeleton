// @vitest-environment node
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { APP_ROOT, read, sourceFiles, walkFiles } from "../support/files";

// Guard G01. Validates: Requirement 4.12
// The word "Energized" is in no source, data, copy, or doc file of the app.
// Planted case: a temporary source file that holds the word.

const WORD = /energized/i;

/** Files of the app that carry source, data, copy, or docs (test files are not scanned). */
function appFiles(): string[] {
  const steering = join(APP_ROOT, "..", ".kiro", "steering");
  return [
    ...sourceFiles(),
    join(APP_ROOT, "index.html"),
    ...walkFiles(steering).filter((p) => p.endsWith(".md")),
  ];
}

function offenders(files: readonly string[]): string[] {
  return files.filter((f) => WORD.test(read(f)));
}

const temps: string[] = [];
afterEach(() => {
  while (temps.length) rmSync(temps.pop() as string, { recursive: true, force: true });
});

describe("G01 the word Energized", () => {
  it("is in no source, data, copy, or doc file of the app", () => {
    const files = appFiles();
    expect(files.length).toBeGreaterThan(10);
    const found = offenders(files);
    expect(found, found.join("; ")).toEqual([]);
  });

  it("is found in a planted temporary source file (planted case)", () => {
    const dir = mkdtempSync(join(tmpdir(), "g01-"));
    temps.push(dir);
    mkdirSync(join(dir, "src"));
    const planted = join(dir, "src", "planted.ts");
    writeFileSync(planted, 'export const word = "Energized";\n');
    expect(offenders([...appFiles(), planted])).toEqual([planted]);
  });
});
