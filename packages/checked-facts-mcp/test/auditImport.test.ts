// @vitest-environment node
import { readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { describe, expect, it } from "vitest";
import { REPO_ROOT } from "../src/paths";
import { findAuditImports, isAuditPath, type ScanFile } from "./support/auditImports";

// Audit_Import_Test. Validates: Requirements 12.1, 12.2, 12.3, 12.4, 12.6, 6.10

const SKIP_DIRS = new Set(["node_modules", "dist", ".git"]);
const TEXT_FILE = /\.(?:[cm]?[jt]sx?)$/;
const OWN_PACKAGE = "packages/checked-facts-mcp/";

function walk(dir: string, out: string[]): string[] {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name)) walk(join(dir, entry.name), out);
    } else if (entry.isFile()) {
      out.push(join(dir, entry.name));
    }
  }
  return out;
}

/** Reads the SOURCE_FILES table without failing when it has no audit entries yet. */
async function auditPathsFromTable(): Promise<string[]> {
  try {
    const mod: { SOURCE_FILES?: unknown } = await import("../src/sources");
    const table = Array.isArray(mod.SOURCE_FILES) ? (mod.SOURCE_FILES as unknown[]) : [];
    return table.flatMap((entry) => {
      const path = (entry as { path?: unknown } | null)?.path;
      return typeof path === "string" && isAuditPath(path) ? [path] : [];
    });
  } catch {
    return [];
  }
}

const rel = (abs: string): string => relative(REPO_ROOT, abs).split(sep).join("/");

describe("findAuditImports (fixtures)", () => {
  const audit: ScanFile = { path: "app/src/data/termPack.xx.audit.ts", text: "export const a = 1;" };

  it("reports static, re-export, side-effect, dynamic, and require forms", () => {
    const text = [
      'import { a } from "../data/termPack.xx.audit";',
      'export * from "./termPack.xx.audit.ts";',
      "import '@alias/termPack.xx.audit.js';",
      'const m = await import("./termPack.xx.audit");',
      'const r = require("./termPack.xx.audit");',
      'import {\n  b,\n} from\n  "./termPack.xx.audit";',
    ].join("\n");
    const found = findAuditImports([audit, { path: "app/src/use.ts", text }]);
    expect(found).toHaveLength(6);
    expect(found.every((f) => f.file === "app/src/use.ts" && f.auditFile === audit.path)).toBe(true);
  });

  it("ignores other modules and does not scan audit files", () => {
    const found = findAuditImports([
      audit,
      { path: "app/src/ok.ts", text: 'import { x } from "./termPack.xx";\nimport y from "./other.audit";' },
      { path: "app/src/data/termPack.xx.audit.ts", text: 'import "./termPack.xx.audit";' },
    ]);
    expect(found).toEqual([]);
  });

  it("uses audit paths given separately", () => {
    const found = findAuditImports(
      [{ path: "app/src/use.ts", text: 'import "./termPack.yy.audit";' }],
      ["app/src/data/termPack.yy.audit.ts"],
    );
    expect(found).toHaveLength(1);
  });
});

describe("repository audit import boundary", () => {
  it("no file outside packages/checked-facts-mcp imports an audit file", async () => {
    const all = walk(REPO_ROOT, []).map(rel);
    const auditPaths = [...new Set([...all.filter(isAuditPath), ...(await auditPathsFromTable())])];
    const files: ScanFile[] = all
      .filter((p) => !p.startsWith(OWN_PACKAGE) && TEXT_FILE.test(p))
      .map((p) => ({ path: p, text: readFileSync(join(REPO_ROOT, p), "utf8") }));
    expect(findAuditImports(files, auditPaths)).toEqual([]);
  });
});
