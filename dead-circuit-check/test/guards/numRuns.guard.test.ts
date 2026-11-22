// @vitest-environment node
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";
import { APP_ROOT, read, walkFiles } from "../support/files";

// Guard G18. Validates: Requirement 11.1
// Every *.property.test.ts and *.property.test.tsx file sets numRuns to at least 100.
// A numRuns value is a number, or a name whose number is declared in the file or in test/support.
// Planted case: a temporary property file with numRuns: 10.

export const MIN_RUNS = 100;

const SUPPORT = join(APP_ROOT, "test", "support");

/** Numbers declared as `const NAME = 123` in the given texts. */
function declaredNumbers(texts: readonly string[]): Map<string, number> {
  const out = new Map<string, number>();
  for (const text of texts) {
    for (const m of text.matchAll(/\bconst\s+([A-Za-z_]\w*)\s*=\s*(\d+)\s*;/g)) out.set(m[1] as string, Number(m[2]));
  }
  return out;
}

/** Returns "<file>: <problem>" for each property file that sets no numRuns, or sets one below the minimum. */
export function numRunsProblems(files: ReadonlyArray<{ name: string; text: string }>, shared: Map<string, number>): string[] {
  const problems: string[] = [];
  for (const { name, text } of files) {
    const local = declaredNumbers([text]);
    const values = [...text.matchAll(/\bnumRuns\s*:\s*([A-Za-z_]\w*|\d+)/g)].map((m) => m[1] as string);
    if (values.length === 0) {
      problems.push(`${name}: sets no numRuns`);
      continue;
    }
    for (const v of values) {
      const n = /^\d+$/.test(v) ? Number(v) : (local.get(v) ?? shared.get(v));
      if (n === undefined) problems.push(`${name}: numRuns ${v} has no number I can read`);
      else if (n < MIN_RUNS) problems.push(`${name}: numRuns ${n} is below ${MIN_RUNS}`);
    }
    const asserts = (text.match(/\bfc\.assert\(/g) ?? []).length;
    if (asserts > values.length && !/\b(?:RUNS|OPTIONS|opts)\b/.test(text)) {
      problems.push(`${name}: ${asserts} fc.assert calls but ${values.length} numRuns`);
    }
  }
  return problems;
}

const propertyFiles = () =>
  ["src", "test", "scripts"]
    .flatMap((d) => walkFiles(join(APP_ROOT, d)))
    .filter((p) => /\.property\.test\.tsx?$/.test(p))
    .map((p) => ({ name: relative(APP_ROOT, p).split("\\").join("/"), text: read(p) }));

const shared = () => declaredNumbers(walkFiles(SUPPORT).filter((p) => p.endsWith(".ts")).map(read));

describe("G18 numRuns", () => {
  it("every property test file sets numRuns of at least 100", () => {
    const files = propertyFiles();
    expect(files.length).toBeGreaterThan(10);
    const problems = numRunsProblems(files, shared());
    expect(problems, problems.join("; ")).toEqual([]);
  });

  it("names a planted property file with numRuns: 10 (planted case)", () => {
    const planted = { name: "src/logic/planted.property.test.ts", text: "fc.assert(fc.property(fc.nat(), () => true), { numRuns: 10 });\n" };
    expect(numRunsProblems([planted], shared())).toEqual(["src/logic/planted.property.test.ts: numRuns 10 is below 100"]);
  });

  it("names a file with no numRuns and a name it cannot read", () => {
    expect(numRunsProblems([{ name: "a.property.test.ts", text: "fc.assert(p);\n" }], new Map())).toEqual(["a.property.test.ts: sets no numRuns"]);
    expect(numRunsProblems([{ name: "b.property.test.ts", text: "fc.assert(p, { numRuns: MYSTERY });\n" }], new Map())).toEqual([
      "b.property.test.ts: numRuns MYSTERY has no number I can read",
    ]);
  });

  it("reads a name from the file and from test/support", () => {
    expect(numRunsProblems([{ name: "c.property.test.ts", text: "const MIN_RUNS = 100;\nfc.assert(p, { numRuns: MIN_RUNS });\n" }], new Map())).toEqual([]);
    expect(numRunsProblems([{ name: "d.property.test.ts", text: "fc.assert(p, { numRuns: NUM_RUNS });\n" }], shared())).toEqual([]);
  });
});
