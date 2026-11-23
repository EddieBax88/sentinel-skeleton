// @vitest-environment node
import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { APP_ROOT, read } from "../support/files";
import { SPEC_TEST_FILES } from "../support/specFiles";

// Guard G19. Validates: Requirement 12.1
// The new test files of this spec hold no numeric literal in toHaveLength(...), .length).toBe(...), or
// .toEqual([N... against a collection derived from a Data_Set (rows, contacts, sizes, presets, and the like),
// apart from the allow-list of structural constants below. Every count is read at run time.
// Planted case: a temporary test with expect(rows).toHaveLength(5).

/** Subjects that are structural, not Data_Set-derived: the Rung_Tokens (11) and the two rail tags (2). */
export const ALLOW_SUBJECT = /\b(?:rungTokens|RUNG_TOKENS|rungNames|railTags|railTagElements)\b/;
/** Words that name a collection derived from a Data_Set. */
const COLLECTION = /\b(?:rows?|contacts?|sizes|presets?|checks|steps|trail\w*|conductors?|columns|cells|options|candidates|boxes|breakers)\b|trail-row|\bcontact\b|count-grid|size-chip/i;
/** A count of none is an absence check, not a count of data. */
const NUMERIC = /(?:\.toHaveLength\(\s*([1-9]\d*)\s*\)|\.length\)\s*\.toBe\(\s*([1-9]\d*)\s*\)|\.toEqual\(\s*\[\s*\d)/;

/** Returns "<file>:<line> <text>" for each count literal against a Data_Set collection. */
export function countProblems(files: ReadonlyArray<{ name: string; text: string }>): string[] {
  const out: string[] = [];
  for (const { name, text } of files) {
    text.split("\n").forEach((line, i) => {
      if (!NUMERIC.test(line)) return;
      const subject = line.slice(0, line.search(NUMERIC));
      if (ALLOW_SUBJECT.test(line)) return;
      if (COLLECTION.test(subject)) out.push(`${name}:${i + 1} ${line.trim()}`);
    });
  }
  return out;
}

const SELF = "test/guards/noCounts.guard.test.ts";
const newTests = () =>
  SPEC_TEST_FILES.filter((f) => f !== SELF && existsSync(join(APP_ROOT, f))).map((f) => ({ name: f, text: read(join(APP_ROOT, f)) }));

describe("G19 no count literals", () => {
  it("the new test files read every count at run time", () => {
    const files = newTests();
    expect(files.length).toBeGreaterThan(10);
    const problems = countProblems(files);
    expect(problems, problems.join("\n")).toEqual([]);
  });

  it("names a planted test with expect(rows).toHaveLength(5) (planted case)", () => {
    const planted = { name: "src/ui/planted.test.tsx", text: "expect(rows).toHaveLength(5);\n" };
    expect(countProblems([planted])).toEqual(["src/ui/planted.test.tsx:1 expect(rows).toHaveLength(5);"]);
  });

  it("names the other forms, and lets a count that is read at run time and the allow-list through", () => {
    const text = [
      "expect(contacts.length).toBe(4);",
      "expect(sizes).toEqual([1, 2]);",
      "expect(rows).toHaveLength(expected.length);",
      "expect(rows).toHaveLength(0);",
      "expect(railTags).toHaveLength(2);",
      "expect(rungTokens).toHaveLength(11);",
    ].join("\n");
    expect(countProblems([{ name: "x.test.ts", text }]).map((p) => p.split(" ")[0])).toEqual(["x.test.ts:1", "x.test.ts:2"]);
  });
});
