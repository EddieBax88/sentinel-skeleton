// @vitest-environment node
// Feature: term-pack, wiring of the source table, Source_Scan, and App_Bundle_Check
// Validates: Requirements 8.4, 8.7, 8.8, 10.22, 10.23
// Every fixture string is a Placeholder_String built here. No real wording is used.
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { checkBundles, loadAuditValues } from "../src/bundle/checkBundles";
import { TOOL_NAME_LIST } from "../src/contracts/names";
import { scanPackage } from "../src/scan/sourceScan";
import { SOURCE_FILES } from "../src/sources";
import { DATA_MODULES, REAL_PACKAGE_ROOT, RULES_FILE_PATH, STEERING_PATH } from "./support/violations";

const PACK_PLACEHOLDER = "placeholder-pack-string-alpha";
const AUDIT_PLACEHOLDER = "placeholder-audit-string-beta";
const READ_AT_PLACEHOLDER = "placeholder-read-at-2000-01-01T00:00:00Z";

let temp: string;

beforeEach(() => {
  temp = mkdtempSync(path.join(tmpdir(), "cfm-wiring-"));
});

afterEach(() => {
  rmSync(temp, { recursive: true, force: true });
});

function writeIn(relative: string, text: string): string {
  const target = path.join(temp, relative);
  mkdirSync(path.dirname(target), { recursive: true });
  writeFileSync(target, text);
  return target;
}

describe("source table and README", () => {
  it("SOURCE_FILES holds ten files, four of them term pack files", () => {
    expect(SOURCE_FILES).toHaveLength(10);
    expect(SOURCE_FILES.filter((f) => /termPack\.es2023(?:\.audit)?\.ts$/.test(f.path))).toHaveLength(4);
  });

  it("the package README shows all eight tool names", () => {
    const readme = readFileSync(path.join(REAL_PACKAGE_ROOT, "README.md"), "utf8");
    expect(TOOL_NAME_LIST).toHaveLength(8);
    for (const name of TOOL_NAME_LIST) expect(readme).toContain(`\`${name}\``);
  });
});

describe("Source_Scan with the four term pack files", () => {
  it("passes on the real package with the four files in the table", async () => {
    const violations = await scanPackage({
      packageRoot: REAL_PACKAGE_ROOT,
      dataModules: DATA_MODULES,
      steeringPath: STEERING_PATH,
      rulesFilePath: RULES_FILE_PATH,
    });
    expect(violations.map((v) => `${v.path}:${v.line}: ${v.rule}`)).toEqual([]);
  }, 60_000);

  it("reports a package file holding a string from a fixture term pack and from a fixture audit file", async () => {
    const packFile = writeIn(
      "fixtures/pack.mjs",
      `export const fixturePack = { entries: [{ term: ${JSON.stringify(PACK_PLACEHOLDER)} }] };\n`,
    );
    const auditFile = writeIn(
      "fixtures/audit.mjs",
      `export const fixtureAudit = [{ readAt: ${JSON.stringify(AUDIT_PLACEHOLDER)} }];\n`,
    );
    const packageRoot = path.join(temp, "pkg");
    const target = writeIn("pkg/src/leak.ts", `const a = "${PACK_PLACEHOLDER}";\nconst b = "${AUDIT_PLACEHOLDER}";\n`);
    const violations = await scanPackage({
      packageRoot,
      dataModules: [
        { path: packFile, exportName: "fixturePack" },
        { path: auditFile, exportName: "fixtureAudit" },
      ],
      steeringPath: STEERING_PATH,
      rulesFilePath: path.join(temp, "no-exempt-file-here"),
    });
    const hits = violations.filter((v) => v.rule === "data-string");
    expect(hits.map((v) => [path.resolve(v.path), v.line, v.token])).toEqual([
      [target, 1, PACK_PLACEHOLDER],
      [target, 2, AUDIT_PLACEHOLDER],
    ]);
  });

  it("reports a fixture file that cannot be read, naming the file", async () => {
    const missing = path.join(temp, "fixtures", "missing.mjs");
    writeIn("pkg/src/ok.ts", "export {};\n");
    const violations = await scanPackage({
      packageRoot: path.join(temp, "pkg"),
      dataModules: [{ path: missing, exportName: "nothing" }],
      steeringPath: STEERING_PATH,
      rulesFilePath: path.join(temp, "no-exempt-file-here"),
    });
    expect(violations.some((v) => v.rule === "data-file-unreadable" && v.path === missing)).toBe(true);
  });
});

describe("App_Bundle_Check with the four term pack files", () => {
  const rootUrl = (): URL => new URL(`${pathToFileURL(temp).href}/`);

  it("the real audit files load with no failure and every Read_At value is text", async () => {
    const audit = await loadAuditValues();
    expect(audit.auditFailures).toEqual([]);
    expect(audit.readAtValues.every((v) => typeof v === "string" && v.trim() !== "")).toBe(true);
  });

  it("reports a dist/ fixture file holding a fixture Read_At, naming the app and file, without the value", async () => {
    const auditFile = writeIn(
      "audit.mjs",
      `export const fixtureAudit = [{ readAt: ${JSON.stringify(READ_AT_PLACEHOLDER)} }];\n`,
    );
    const audit = await loadAuditValues(
      [{ path: path.basename(auditFile), exportName: "fixtureAudit" }],
      (relative) => pathToFileURL(path.join(temp, relative)),
    );
    expect(audit.auditFailures).toEqual([]);
    expect(audit.readAtValues).toEqual([READ_AT_PLACEHOLDER]);

    writeIn("fake-app/dist/index.js", `var x = "${READ_AT_PLACEHOLDER}";\n`);
    writeIn("fake-app/dist/clean.js", "var y = 1;\n");
    const findings = checkBundles({ repoRootUrl: rootUrl(), apps: ["fake-app"], markers: [], ...audit });
    expect(findings).toEqual([{ app: "fake-app", kind: "read-at value", file: "dist/index.js" }]);
    expect(JSON.stringify(findings)).not.toContain(READ_AT_PLACEHOLDER);
  });

  it("reports nothing for an empty audit list", () => {
    writeIn("fake-app/dist/index.js", `var x = "${READ_AT_PLACEHOLDER}";\n`);
    expect(checkBundles({ repoRootUrl: rootUrl(), apps: ["fake-app"], markers: [], readAtValues: [] })).toEqual([]);
    expect(checkBundles({ repoRootUrl: rootUrl(), apps: ["fake-app"], markers: [] })).toEqual([]);
  });

  it("reports an audit file that cannot be read, naming the file", async () => {
    const audit = await loadAuditValues([{ path: "absent.mjs", exportName: "fixtureAudit" }], (relative) =>
      pathToFileURL(path.join(temp, relative)),
    );
    expect(audit.auditFailures.map((f) => f.file)).toEqual(["absent.mjs"]);
    writeIn("fake-app/dist/index.js", "var y = 1;\n");
    const findings = checkBundles({ repoRootUrl: rootUrl(), apps: ["fake-app"], markers: [], ...audit });
    expect(findings.map((f) => [f.kind, f.file])).toEqual([["audit file unreadable", "absent.mjs"]]);
  });
});
