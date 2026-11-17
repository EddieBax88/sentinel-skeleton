// @vitest-environment node
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { listPackageFiles } from "../src/scan/packageFiles";
import { scanPackage } from "../src/scan/sourceScan";
import { DATA_MODULES, REAL_PACKAGE_ROOT, RULES_FILE_PATH, STEERING_PATH } from "./support/violations";

// T-scan-real and T-no-gate.
// Validates: the whole-package scan, name-index import, and Rules_File requirements
// of the spec (groups 4, 6, 15, 18, and 19).

function underPackage(...parts: string[]): string {
  return path.join(REAL_PACKAGE_ROOT, ...parts);
}

describe("whole-package scan (T-scan-real)", () => {
  it("the real package passes the scan", async () => {
    const violations = await scanPackage({
      packageRoot: REAL_PACKAGE_ROOT,
      dataModules: DATA_MODULES,
      steeringPath: STEERING_PATH,
      rulesFilePath: RULES_FILE_PATH,
    });
    const shown = violations.map((v) => `${v.path}:${v.line}: ${v.rule}: ${v.token}`);
    expect(shown).toEqual([]);
  }, 60_000);

  it("the scanned set holds the scan source, the Rules_File, the README, and every test file", async () => {
    const files = new Set(await listPackageFiles(REAL_PACKAGE_ROOT));
    const scanFolder = underPackage("src", "scan");
    const scanSources = [...files].filter((file) => file.startsWith(scanFolder + path.sep));
    expect(scanSources.length).toBeGreaterThan(0);
    expect(files.has(RULES_FILE_PATH)).toBe(true);
    expect(files.has(underPackage("README.md"))).toBe(true);
    expect(files.has(underPackage("test", "scanPackage.test.ts"))).toBe(true);
    const testFiles = [...files].filter((file) => file.startsWith(underPackage("test") + path.sep));
    expect(testFiles.length).toBeGreaterThan(0);
    for (const file of testFiles) expect(files.has(file)).toBe(true);
  });

  it("the Rules_File passes the scan", async () => {
    const violations = await scanPackage({
      packageRoot: REAL_PACKAGE_ROOT,
      dataModules: DATA_MODULES,
      steeringPath: STEERING_PATH,
      rulesFilePath: RULES_FILE_PATH,
    });
    expect(violations.filter((v) => path.resolve(v.path) === RULES_FILE_PATH)).toEqual([]);
  }, 60_000);
});

describe("name index imports no gate (T-no-gate)", () => {
  const text = readFileSync(underPackage("src", "nameIndex.ts"), "utf8");
  const importSpecifiers = [...text.matchAll(/(?:from\s+|import\s*\(\s*|import\s+)["']([^"']+)["']/g)].map(
    (match) => match[1] ?? "",
  );

  it("does not import the gate module", () => {
    expect(importSpecifiers.length).toBeGreaterThan(0);
    for (const specifier of importSpecifiers) {
      expect(path.basename(specifier).replace(/\.[cm]?[jt]s$/, "")).not.toBe("gate");
    }
  });

  it("does not name isDraft as code", () => {
    const code = text
      .split("\n")
      .map((line) => line.replace(/\/\/.*$/, ""))
      .join("\n");
    expect(code).not.toMatch(/\bisDraft\b/);
  });
});
