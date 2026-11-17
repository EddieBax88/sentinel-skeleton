// Feature: checked-facts-mcp, T-readcopy
// Validates: Requirements 12.3, 1.9
// Reads the app files only. Never edits them.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const fromRepo = (relative: string): string =>
  fileURLToPath(new URL(`../../../${relative}`, import.meta.url));

const helperPaths = [
  fromRepo("dead-circuit-check/test/support/readingLevel.ts"),
  fromRepo("midnight-code-hunt/test/support/readingLevel.ts"),
];
const contentTestPaths = [
  fromRepo("dead-circuit-check/test/content/readingLevel.test.ts"),
  fromRepo("midnight-code-hunt/test/content/readingLevel.test.ts"),
];

describe("reading-level helper copies", () => {
  it("are byte-identical in both apps", () => {
    const [first, second] = helperPaths.map((p) => readFileSync(p));
    expect(first.equals(second)).toBe(true);
  });

  it("both export READING_LIMITS", () => {
    for (const p of helperPaths) {
      expect(readFileSync(p, "utf8")).toMatch(/export\s+const\s+READING_LIMITS\b/);
    }
  });

  it.each(contentTestPaths)("content test imports READING_LIMITS: %s", (p) => {
    const text = readFileSync(p, "utf8");
    const importLines = text.match(/import\s*\{[^}]*\}\s*from\s*["'][^"']*readingLevel["']/g) ?? [];
    expect(importLines.some((line) => /\bREADING_LIMITS\b/.test(line))).toBe(true);
  });
});
