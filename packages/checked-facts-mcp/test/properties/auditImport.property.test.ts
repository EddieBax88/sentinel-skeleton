// @vitest-environment node
// Feature: term-pack, Property 18: Audit import detection
// Validates: Requirements 12.2, 12.3, 12.5
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import * as fc from "fast-check";
import { findAuditImports, type ScanFile } from "../support/auditImports";
import { assertProperty } from "../support/settings";

const arbId = fc.stringMatching(/^[a-z]{1,8}$/);
const arbDir = fc.constantFrom("./", "../", "../../data/", "./nested/dir/", "@alias/", "~/", "");
const arbExt = fc.constantFrom("", ".ts", ".js", ".mjs");

/** Each form wraps a specifier in one kind of import syntax. */
const FORMS: ReadonlyArray<(s: string) => string> = [
  (s) => `import { a } from "${s}";`,
  (s) => `import * as ns from '${s}';`,
  (s) => `import "${s}";`,
  (s) => `export * from "${s}";`,
  (s) => `export { a } from '${s}';`,
  (s) => `const m = await import("${s}");`,
  (s) => `const r = require("${s}");`,
  (s) => `import {\n  a,\n} from\n  "${s}";`,
];
const arbForm = fc.constantFrom(...FORMS);

const AUDIT_PATH = (id: string): string => `app/src/data/termPack.${id}.audit.ts`;

describe("Property 18: Audit import detection", () => {
  it("reports every import form naming an audit file", async () => {
    await assertProperty(
      fc.property(arbId, arbDir, arbExt, arbForm, arbId, (id, dir, ext, form, other) => {
        const specifier = `${dir}termPack.${id}.audit${ext}`;
        const importer: ScanFile = { path: `app/src/${other}.ts`, text: `// placeholder\n${form(specifier)}\n` };
        const audit: ScanFile = { path: AUDIT_PATH(id), text: "export const placeholder = 1;" };
        const found = findAuditImports([audit, importer]);
        expect(found).toEqual([{ file: importer.path, specifier, auditFile: audit.path }]);
      }),
    );
  });

  it("reports nothing when no specifier names an audit file", async () => {
    const arbSafeTail = fc.oneof(
      arbId.map((id) => `termPack.${id}`),
      arbId.map((id) => `${id}.audit`),
      arbId.map((id) => `termPack.${id}.auditx`),
      arbId,
    );
    await assertProperty(
      fc.property(arbId, arbDir, arbSafeTail, arbExt, arbForm, (id, dir, tail, ext, form) => {
        const specifier = `${dir}${tail}${ext}`;
        const files: ScanFile[] = [
          { path: AUDIT_PATH(id), text: "export const placeholder = 1;" },
          { path: "app/src/use.ts", text: form(specifier) },
        ];
        expect(findAuditImports(files)).toEqual([]);
      }),
    );
  });
});

describe("audit import negative case (temporary folder)", () => {
  const root = mkdtempSync(join(tmpdir(), "audit-import-"));
  afterAll(() => rmSync(root, { recursive: true, force: true }));

  it("reports a fixture app file that imports a fixture audit file", () => {
    const dataDir = join(root, "fixture-app", "src", "data");
    mkdirSync(dataDir, { recursive: true });
    const auditRel = "fixture-app/src/data/termPack.zz.audit.ts";
    const appRel = "fixture-app/src/main.ts";
    writeFileSync(join(root, auditRel), "export const placeholder = 1;\n");
    writeFileSync(join(root, appRel), 'import { placeholder } from "./data/termPack.zz.audit";\nconsole.log(placeholder);\n');

    const files: ScanFile[] = [auditRel, appRel].map((p) => ({ path: p, text: readFileSync(join(root, p), "utf8") }));
    const found = findAuditImports(files);

    expect(found).toHaveLength(1);
    expect(found[0]).toEqual({ file: appRel, specifier: "./data/termPack.zz.audit", auditFile: auditRel });
  });
});
