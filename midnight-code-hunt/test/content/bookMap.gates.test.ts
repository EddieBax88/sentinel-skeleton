// @vitest-environment node
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { gateProblems } from "../support/bookMapGates";
import { BOOK_MAP_TEST_FILES, MAY_READ_SHIPPED } from "../support/bookMapSpecFiles";
import { APP_ROOT } from "../support/files";

// Guard MU-G11 (G-O). Validates: Requirements 8.1, 8.9, 9.15, 10.3
// The new test files of the book-map spec (a literal list, test/support/bookMapSpecFiles.ts): every
// fc.assert sets numRuns of at least 100; none reads the shipped drills except the listed ones; none holds a
// count literal against markers, contacts, or rows; each sits next to its file or in a test folder.
// Planted cases: a temporary test text with numRuns: 10; one with a count literal against markers.

const REPO = path.resolve(APP_ROOT, "..");
const SELF = "midnight-code-hunt/test/content/bookMap.gates.test.ts";
const present = BOOK_MAP_TEST_FILES.filter((f) => existsSync(path.join(REPO, f)));

describe("MU-G11: the new test files of the book-map spec", () => {
  it("lists unique test files", () => {
    for (const f of BOOK_MAP_TEST_FILES) expect(f).toMatch(/\.test\.tsx?$/);
    expect(new Set(BOOK_MAP_TEST_FILES).size).toBe(BOOK_MAP_TEST_FILES.length);
    expect(present.length).toBeGreaterThan(0);
  });

  it("set numRuns of at least 100, read no shipped drills unless listed, and hold no count literal", () => {
    const files = present.filter((f) => f !== SELF).map((f) => ({ name: f, text: readFileSync(path.join(REPO, f), "utf8") }));
    expect(gateProblems(files, MAY_READ_SHIPPED)).toEqual([]);
  });

  it.each(present.map((f) => [f]))("%s sits next to its file or in a test folder", (rel) => {
    const parts = rel.split("/");
    if (parts.includes("test") || parts.includes("scripts")) return;
    const dir = path.dirname(path.join(REPO, rel));
    expect(readdirSync(dir).some((n) => /\.(?:ts|tsx)$/.test(n) && !/\.test\./.test(n))).toBe(true);
  });

  it("names planted test texts (planted cases)", () => {
    const runs = ["fc.assert(fc.property(fc.nat(), () => true), { numRuns: ", "10 });"].join("");
    const count = ["expect(markers).toHaveLength(", "7);"].join("");
    expect(gateProblems([{ name: "a.test.ts", text: runs }])).toEqual(["a.test.ts: numRuns 10 is below 100"]);
    expect(gateProblems([{ name: "b.test.ts", text: count }])).toEqual(["b.test.ts:1: count literal"]);
  });
});
