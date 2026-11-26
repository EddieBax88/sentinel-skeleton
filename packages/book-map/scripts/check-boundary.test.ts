import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { readPackageFacts, scanPackage } from "./check-boundary.mjs";

// Guard BM-G5 (G-E and G-K). Validates: Requirements 1.4, 1.5, 1.9, 1.10, 1.13, 1.15, 1.16
// Planted cases: one temporary package folder for each rule.

const PACKAGE_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const made: string[] = [];

function temp(files: Record<string, string>): string {
  const dir = mkdtempSync(path.join(os.tmpdir(), "book-map-boundary-"));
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

describe("BM-G5: the package boundary", () => {
  it("passes on the real package and names the package", () => {
    expect(scanPackage(PACKAGE_DIR)).toEqual([]);
    const facts = readPackageFacts(PACKAGE_DIR);
    expect(facts.name).toBe("@sentinel/book-map");
    expect(JSON.stringify(facts.exports)).toContain("./src/index.ts");
  });

  it("accepts a clean temporary package", () => {
    expect(rulesOf({ "src/a.css": ".x { fill: var(--rung-live); }", "src/a.ts": 'import { useState } from "react";\nexport const y = useState;' })).toEqual([]);
  });

  it.each([
    ["color literal", { "src/a.css": ".x { fill: #f5c400; }" }],
    ["font name", { "src/a.css": ".x { font-family: Barlow; }" }],
    ["token fallback", { "src/a.css": ".x { fill: var(--rung-live, red); }" }],
    ["import", { "src/a.ts": 'import { x } from "@sentinel/trail-rung";\nexport const y = x;' }],
    ["import", { "src/a.ts": 'import { x } from "../../midnight-code-hunt/src/x";\nexport const y = x;' }],
    ["import", { "src/a.ts": 'import { x } from "@sentinel/skeleton-core";\nexport const y = x;' }],
    ["network word", { "src/a.ts": "export const y = () => fetch('/x');" }],
    ["storage", { "src/a.ts": "export const y = () => localStorage;" }],
    ["exported name", { "src/a.ts": "export const drillMarker = 1;" }],
    ["3d effect", { "src/a.css": ".x { transform: perspective(40px) rotateX(10deg); }" }],
    ["3d effect", { "src/a.css": ".x { box-shadow: none; }" }],
    ["motion", { "src/a.css": ".x { transition: fill 1s; }" }],
    ["image", { "src/a.tsx": "export const y = <img />;" }],
    ["image", { "src/a.css": "@font-face { font-family: var(--rung-font-label); }" }],
    ["outside address", { "src/a.ts": 'export const y = "https://example.invalid";' }],
    ["rung selector", { "src/a.css": ".tr-step { padding: 0; }" }],
    ["width read", { "src/a.ts": "export const y = () => window.innerWidth;" }],
    ["role or focus", { "src/a.tsx": 'export const y = <span aria-live="polite" />;' }],
  ])("names a planted %s", (rule, files) => {
    expect(rulesOf(files)).toContain(rule);
  });
});
