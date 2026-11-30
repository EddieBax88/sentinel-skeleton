import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { readPackageFacts, scanPackage } from "./check-boundary.mjs";

// Planted cases: one temporary package folder for each rule. Fictional strings only.

const PACKAGE_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const made: string[] = [];

function temp(files: Record<string, string>): string {
  const dir = mkdtempSync(path.join(os.tmpdir(), "ghost-voltage-boundary-"));
  made.push(dir);
  for (const [name, text] of Object.entries(files)) {
    const full = path.join(dir, name);
    mkdirSync(path.dirname(full), { recursive: true });
    writeFileSync(full, text);
  }
  return dir;
}

afterEach(() => {
  while (made.length > 0) rmSync(made.pop()!, { recursive: true, force: true });
});

const rulesOf = (files: Record<string, string>) => scanPackage(temp(files)).map((f: { rule: string }) => f.rule);

describe("GV-7: the package boundary", () => {
  it("passes on the real package and names the package", () => {
    expect(scanPackage(PACKAGE_DIR)).toEqual([]);
    const facts = readPackageFacts(PACKAGE_DIR);
    expect(facts.name).toBe("@sentinel/ghost-voltage");
    expect(JSON.stringify(facts.exports)).toContain("./src/index.ts");
  });

  it("accepts a clean temporary package", () => {
    expect(
      rulesOf({
        "src/a.css": ".x {\n  fill: var(--ghost-live);\n  animation: gv-bob 0.9s ease-out 1;\n}",
        "src/a.ts": 'import { useState } from "react";\nexport const y = useState;',
      }),
    ).toEqual([]);
  });

  it.each([
    ["color literal", { "src/a.css": ".x { fill: #f5c400; }" }],
    ["color literal", { "src/a.css": ".x { fill: white; }" }],
    ["font name", { "src/a.css": ".x { font-family: Barlow; }" }],
    ["token fallback", { "src/a.css": ".x { fill: var(--ghost-live, red); }" }],
    ["foreign token", { "src/a.css": ".x { fill: var(--color-live); }" }],
    ["import", { "src/a.ts": 'import { x } from "@sentinel/trail-rung";\nexport const y = x;' }],
    ["import", { "src/a.ts": 'import { x } from "../../outside/x";\nexport const y = x;' }],
    ["network word", { "src/a.ts": "export const y = () => fetch('/x');" }],
    ["storage", { "src/a.ts": "export const y = () => localStorage;" }],
    ["exported name", { "src/a.ts": "export const drillMarker = 1;" }],
    ["exported name", { "src/a.ts": "export const deadCircuitLine = 1;" }],
    ["motion", { "src/a.css": ".x { transition: fill 1s; }" }],
    ["motion", { "src/a.css": "@keyframes spin {\n  0% { opacity: 0; }\n}" }],
    ["motion", { "src/a.css": ".x {\n  animation: gv-bob 0.9s ease-out infinite;\n}" }],
    ["motion", { "src/a.ts": "export const y = () => setTimeout(() => {}, 1);" }],
    ["image", { "src/a.tsx": "export const y = <img />;" }],
    ["outside address", { "src/a.ts": 'export const y = "https://example.invalid";' }],
    ["rung selector", { "src/a.css": ".tr-step { padding: 0; }" }],
    ["live region", { "src/a.tsx": 'export const y = <span aria-live="polite" />;' }],
  ])("names a planted %s", (rule, files) => {
    expect(rulesOf(files)).toContain(rule);
  });
});
