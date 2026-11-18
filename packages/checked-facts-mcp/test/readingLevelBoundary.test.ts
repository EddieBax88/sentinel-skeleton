// @vitest-environment node
// Feature: term-pack, Reading_Level_Measure boundary
// Validates: Requirements 13.1, 13.2, 13.3, 10.24
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

// The Reading_Level_Measure runs on no Pack_Wording and no Read_At. This test fails when any
// file that imports the measure also imports a Term_Pack_Data_File or an Audit_Data_File.
// There is no exemption: no skip list, no allow list, no condition tied to a file or a language.

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const SKIPPED_FOLDERS = new Set(["node_modules", "dist", ".git"]);
const SOURCE_EXTENSION = /\.(?:[cm]?[jt]sx?)$/;

// Specifier forms: static import/export ... from, side-effect import, dynamic import(), require().
const SPECIFIER_PATTERNS: RegExp[] = [
  /\b(?:import|export)\b[^"'`;]*?\bfrom\s*["'`]([^"'`]+)["'`]/g,
  /\bimport\s*["'`]([^"'`]+)["'`]/g,
  /\bimport\s*\(\s*["'`]([^"'`]+)["'`]\s*\)/g,
  /\brequire\s*\(\s*["'`]([^"'`]+)["'`]\s*\)/g,
];

/** Final path segment of a specifier, with a trailing script extension removed. */
function finalSegment(specifier: string): string {
  const last = specifier.split(/[\\/]/).pop() ?? "";
  return last.replace(/\.(?:[cm]?[jt]sx?)$/, "");
}

export function importedSegments(text: string): string[] {
  const found: string[] = [];
  for (const pattern of SPECIFIER_PATTERNS) {
    for (const match of text.matchAll(pattern)) found.push(finalSegment(match[1]));
  }
  return found;
}

/** The measure's module (`readingLevel`) or the `check_reading_level` tool module. */
export function importsReadingLevelMeasure(text: string): boolean {
  return importedSegments(text).some((s) => s === "readingLevel" || s === "checkReadingLevel");
}

/** A Term_Pack_Data_File (`termPack.<edition>`) or an Audit_Data_File (`termPack.<edition>.audit`). */
export function importsPackDataFile(text: string): boolean {
  return importedSegments(text).some((s) => /^termPack\.[^.]+(?:\.audit)?$/.test(s));
}

export function boundaryViolations(files: ReadonlyMap<string, string>): string[] {
  const bad: string[] = [];
  for (const [file, text] of files) {
    if (importsReadingLevelMeasure(text) && importsPackDataFile(text)) bad.push(file);
  }
  return bad.sort();
}

function walk(folder: string, into: Map<string, string>): void {
  for (const entry of readdirSync(folder, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!SKIPPED_FOLDERS.has(entry.name)) walk(path.join(folder, entry.name), into);
    } else if (entry.isFile() && SOURCE_EXTENSION.test(entry.name)) {
      const full = path.join(folder, entry.name);
      into.set(path.relative(REPO_ROOT, full), readFileSync(full, "utf8"));
    }
  }
}

function stmt(specifier: string): string {
  return `import * as x from "${specifier}";`;
}

describe("Reading_Level_Measure boundary (term-pack)", () => {
  it("no file imports the Reading_Level_Measure together with a Term_Pack_Data_File or an Audit_Data_File", () => {
    const files = new Map<string, string>();
    walk(REPO_ROOT, files);
    expect(files.size).toBeGreaterThan(0);
    expect(boundaryViolations(files)).toEqual([]);
  });

  it("reports a file that imports the measure and a Term_Pack_Data_File", () => {
    const text = [stmt("../support/readingLevel"), stmt("../../src/data/termPack.es2023")].join("\n");
    expect(boundaryViolations(new Map([["a.test.ts", text]]))).toEqual(["a.test.ts"]);
  });

  it("reports a file that imports the check_reading_level tool module and an Audit_Data_File", () => {
    const text = [stmt("../src/tools/checkReadingLevel"), stmt("../x/termPack.es2023.audit.ts")].join("\n");
    expect(boundaryViolations(new Map([["b.test.ts", text]]))).toEqual(["b.test.ts"]);
  });

  it("reports dynamic and require forms", () => {
    const text = `${stmt("./readingLevel")}\nawait import("./termPack.es2023.audit");`;
    const text2 = `${stmt("./readingLevel")}\nconst d = require("./termPack.es2023");`;
    const files = new Map([
      ["c.ts", text],
      ["d.ts", text2],
    ]);
    expect(boundaryViolations(files)).toEqual(["c.ts", "d.ts"]);
  });

  it("does not report a file that imports only one side", () => {
    const files = new Map([
      ["only-measure.ts", stmt("./readingLevel")],
      ["only-data.ts", stmt("./termPack.es2023")],
    ]);
    expect(boundaryViolations(files)).toEqual([]);
  });
});
