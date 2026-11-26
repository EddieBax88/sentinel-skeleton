// @vitest-environment node
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";
import { BOOK_MAP_TEST_FILES } from "../support/bookMapSpecFiles";
import { APP_ROOT } from "../support/files";

// Guard DU-G9 (G-O). Validates: Requirements 8.1, 8.9, 9.15, 10.3
// The new test files of the book-map spec in this app (test/support/bookMapSpecFiles.ts): every
// fc.assert sets numRuns of at least 100 (a number, or a const declared in the file); none holds a count
// literal against a collection derived from a Data_Set (the words of noCounts.guard.test.ts plus markers);
// each sits next to its file or in a test folder. The rules restate numRuns.guard.test.ts and
// noCounts.guard.test.ts for this list, without importing those test files.
// Planted cases: a temporary test text with numRuns: 10; one with a count literal against markers.

const SELF = "test/guards/bookMapGates.guard.test.ts";
const NUMERIC = /(?:\.toHaveLength\(\s*[1-9]\d*\s*\)|\.length\)\s*\.toBe\(\s*[1-9]\d*\s*\)|\.toEqual\(\s*\[\s*\d)/;
const COLLECTION = /\b(?:markers?|rows?|contacts?|sizes|presets?|checks|steps|trail\w*|conductors?|columns|cells|options|candidates|boxes|breakers)\b/i;

export function gateProblems(files: ReadonlyArray<{ name: string; text: string }>): string[] {
  const out: string[] = [];
  for (const { name, text } of files) {
    const declared = new Map<string, number>();
    for (const m of text.matchAll(/\bconst\s+([A-Za-z_]\w*)\s*=\s*\{[^}]*numRuns\s*:\s*(\d+)/g)) declared.set(m[1]!, Number(m[2]));
    const asserts = (text.match(/\bfc\.assert\(/g) ?? []).length;
    const values = [...text.matchAll(/\bnumRuns\s*:\s*(\d+)/g)].map((m) => Number(m[1]));
    const named = [...text.matchAll(/\bfc\.assert\([\s\S]*?\n\s*\),?\s*([A-Za-z_]\w*)\s*,?\s*\n?\s*\);/g)].map((m) => declared.get(m[1]!));
    if (asserts > 0 && values.length === 0) out.push(`${name}: sets no numRuns`);
    for (const v of [...values, ...named.filter((n): n is number => n !== undefined)]) if (v < 100) out.push(`${name}: numRuns ${v} is below 100`);
    text.split("\n").forEach((line, i) => {
      const at = line.search(NUMERIC);
      if (at >= 0 && COLLECTION.test(line.slice(0, at))) out.push(`${name}:${i + 1}: count literal`);
    });
  }
  return out;
}

const present = BOOK_MAP_TEST_FILES.filter((f) => existsSync(join(APP_ROOT, f)));

describe("DU-G9: the new test files of the book-map spec in this app", () => {
  it("lists unique test files", () => {
    for (const f of BOOK_MAP_TEST_FILES) expect(f).toMatch(/\.test\.tsx?$/);
    expect(new Set(BOOK_MAP_TEST_FILES).size).toBe(BOOK_MAP_TEST_FILES.length);
    expect(present.length).toBeGreaterThan(0);
  });

  it("set numRuns of at least 100 and hold no count literal", () => {
    const files = present.filter((f) => f !== SELF).map((f) => ({ name: f, text: readFileSync(join(APP_ROOT, f), "utf8") }));
    expect(gateProblems(files)).toEqual([]);
  });

  it.each(present.map((f) => [f]))("%s sits next to its file or in a test folder", (rel) => {
    if (rel.startsWith("test/") || rel.startsWith("scripts/")) return;
    const dir = dirname(join(APP_ROOT, rel));
    expect(readdirSync(dir).some((n) => /\.(?:ts|tsx)$/.test(n) && !/\.test\./.test(n))).toBe(true);
  });

  it("names planted test texts (planted cases)", () => {
    const runs = ["fc.assert(fc.property(fc.nat(), () => true), { numRuns: ", "10 });"].join("");
    const count = ["expect(markers).toHaveLength(", "7);"].join("");
    expect(gateProblems([{ name: "a.test.ts", text: runs }])).toEqual(["a.test.ts: numRuns 10 is below 100"]);
    expect(gateProblems([{ name: "b.test.ts", text: count }])).toEqual(["b.test.ts:1: count literal"]);
  });
});
