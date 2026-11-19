// D9 and D15: import, field-read, literal, fixture, and run-count gates for Spanish Book Terms.
//
// This file reads source text only. It renders nothing, it holds no shipped-state test, and it
// does not import the reading-level measure. It reads the shipped pack at run time, so it holds
// no wording, no tag, and no label as a literal. It never changes the pack.
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";
import { termPackEs2023 } from "../../src/data/termPack.es2023";
import { APP_ROOT, read, sourceFiles, walkFiles } from "../support/files";

const CODE = /\.(?:[cm]?[jt]sx?)$/;
const TEST_FILE = /\.test\.[cm]?[jt]sx?$/;

const SPECIFIER_PATTERNS: RegExp[] = [
  /\bfrom\s*['"]([^'"]+)['"]/g,
  /\bimport\s*['"]([^'"]+)['"]/g,
  /\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g,
  /\brequire\s*\(\s*['"]([^'"]+)['"]\s*\)/g,
];

const specifiers = (text: string): string[] =>
  SPECIFIER_PATTERNS.flatMap((p) => [...text.matchAll(p)].map((m) => m[1]!));

/** Last path segment of a specifier, without a script extension. */
const lastSegment = (spec: string): string =>
  (spec.split("/").pop() ?? "").replace(/\.(?:[cm]?[jt]sx?)$/, "");

const rel = (file: string): string => relative(APP_ROOT, file).split("\\").join("/");

const codeFiles = (): string[] => walkFiles(APP_ROOT).filter((f) => CODE.test(f));
const nonTestSource = (): string[] => sourceFiles().filter((f) => CODE.test(f));
const isData = (file: string): boolean => rel(file).startsWith("src/data/");

const importsPack = (spec: string): boolean => /^termPack\.[^.]+$/.test(lastSegment(spec));
const importsAudit = (spec: string): boolean => /^termPack\.[^.]+\.audit$/.test(lastSegment(spec));
const importsMeasure = (spec: string): boolean =>
  ["readingLevel", "checkReadingLevel"].includes(lastSegment(spec));

describe("D9: import and field-read gates", () => {
  it("lets only spanishTerms.ts import a term pack, and only the one pack file", () => {
    const importers = nonTestSource()
      .filter((f) => specifiers(read(f)).some((s) => importsPack(s) || importsAudit(s)))
      .map(rel);
    expect(importers).toEqual(["src/logic/spanishTerms.ts"]);
    const packSpecs = specifiers(read(join(APP_ROOT, "src/logic/spanishTerms.ts"))).filter(
      (s) => importsPack(s) || importsAudit(s),
    );
    expect(packSpecs.map(lastSegment)).toEqual(["termPack.es2023"]);
  });

  it("lets no app file import an audit file", () => {
    const offenders = codeFiles()
      .filter((f) => !/\.audit\.ts$/.test(f))
      .filter((f) => specifiers(read(f)).some(importsAudit))
      .map(rel);
    expect(offenders).toEqual([]);
  });

  it("detects an audit import by relative path, by alias, and by dynamic import (negative case)", () => {
    const audit = ["termPack", "es2023", "audit"].join(".");
    const stmt = (spec: string) => `import * as x from "${spec}";`;
    for (const spec of [`./${audit}`, `../data/${audit}`, `@/data/${audit}`, `${audit}.ts`]) {
      expect(specifiers(stmt(spec)).some(importsAudit), spec).toBe(true);
    }
    expect(specifiers(`const m = await import("../data/${audit}");`).some(importsAudit)).toBe(true);
    const pack = ["termPack", "es2023"].join(".");
    expect(specifiers(stmt(`../data/${pack}`)).some(importsAudit)).toBe(false);
    expect(specifiers(stmt(`../data/${pack}`)).some(importsPack)).toBe(true);
  });

  it("keeps spanishTerms.ts from reading the pack's entries, wording, source title, or read-at", () => {
    const text = read(join(APP_ROOT, "src/logic/spanishTerms.ts"));
    for (const field of [/\.sourceTitle/, /\.entries/, /\.wording/, /readAt/]) {
      expect(text).not.toMatch(field);
    }
    // The one pack field it reads is the language tag.
    expect(text).toMatch(/termPackEs2023\.language/);
  });

  it("keeps the source title and the read-at location out of every non-data source file", () => {
    for (const file of nonTestSource().filter((f) => !isData(f))) {
      expect(read(file), rel(file)).not.toMatch(/sourceTitle|readAt/);
    }
  });

  it("types neither the pack's language tag nor its edition label as a literal outside the data files", () => {
    const { language, editionLabel } = termPackEs2023;
    const quoted = (text: string, value: string) =>
      ["'", '"', "`"].some((q) => text.includes(`${q}${value}${q}`));
    for (const file of nonTestSource().filter((f) => !isData(f))) {
      const text = read(file);
      expect(quoted(text, language), `${rel(file)} holds the language tag`).toBe(false);
      expect(quoted(text, editionLabel), `${rel(file)} holds the edition label`).toBe(false);
    }
  });

  it("keeps the reading-level measure and the term pack apart in every file", () => {
    for (const file of codeFiles()) {
      const specs = specifiers(read(file));
      expect(specs.some(importsMeasure) && specs.some((s) => importsPack(s) || importsAudit(s)), rel(file)).toBe(
        false,
      );
    }
  });

  it("keeps the reading-level measure out of the new Spanish Book Terms test files", () => {
    for (const file of [
      "test/content/spanishTerms.gates.test.ts",
      "src/ui/SpanishTerms.shipped.test.tsx",
      "src/ui/SpanishTerms.test.tsx",
      "src/ui/SpanishTerms.property.test.tsx",
      "src/logic/spanishTerms.property.test.ts",
      "test/fixtures/spanishPacks.ts",
    ]) {
      expect(specifiers(read(join(APP_ROOT, file))).some(importsMeasure), file).toBe(false);
    }
  });
});

describe("D15: fixtures, shipped pack, and run counts", () => {
  it("keeps the fixture packs in test/fixtures and out of every production file", () => {
    expect(walkFiles(join(APP_ROOT, "test", "fixtures")).map(rel)).toContain(
      "test/fixtures/spanishPacks.ts",
    );
    for (const file of nonTestSource()) {
      const bad = specifiers(read(file)).filter((s) => /fixtures|spanishPacks|(^|\/)test(\/|$)/.test(s));
      expect(bad, rel(file)).toEqual([]);
    }
  });

  it("builds the fixture packs from the contract function, with placeholder strings only", () => {
    const text = read(join(APP_ROOT, "test/fixtures/spanishPacks.ts"));
    expect(specifiers(text).some(importsPack)).toBe(false);
    expect(text).toMatch(/defineTermPack/);
    expect(text).not.toMatch(/[^\x00-\x7F]/);
  });

  it("lets no test mark a shipped entry as checked", () => {
    const setsChecked = /checked\s*:\s*true|\.checked\s*=\s*true|checked\s*=\s*true/;
    const testsOfThePack = codeFiles().filter(
      (f) => TEST_FILE.test(f) && specifiers(read(f)).some((s) => importsPack(s)),
    );
    expect(testsOfThePack.length).toBeGreaterThan(0);
    for (const file of testsOfThePack) expect(read(file), rel(file)).not.toMatch(setsChecked);
    // The pack file itself is never imported for its entries by a production file.
    expect(
      nonTestSource()
        .filter((f) => !isData(f))
        .filter((f) => setsChecked.test(read(f)))
        .map(rel),
    ).toEqual([]);
  });

  it("runs every new property at least 100 times", () => {
    for (const file of ["src/ui/SpanishTerms.property.test.tsx", "src/logic/spanishTerms.property.test.ts"]) {
      const text = read(join(APP_ROOT, file));
      const runs = [...text.matchAll(/numRuns:\s*(\d+)/g)].map((m) => Number(m[1]));
      expect(runs.length, file).toBeGreaterThan(0);
      for (const n of runs) expect(n, file).toBeGreaterThanOrEqual(100);
      const asserts = (text.match(/fc\.assert\(/g) ?? []).length;
      const withRuns = (text.match(/\bRUNS\s*,?\s*\);/g) ?? []).length;
      expect(asserts, file).toBeGreaterThan(0);
      expect(withRuns, file).toBe(asserts);
    }
  });
});
