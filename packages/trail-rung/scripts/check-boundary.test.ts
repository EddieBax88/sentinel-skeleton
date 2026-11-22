import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { render } from "@testing-library/react";
import { createElement } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { propsFor } from "../test/support";
import { RungView } from "../src/RungView";
import { badName, exportedNames, readPackageFacts, scanPackage } from "./check-boundary.mjs";

const PACKAGE_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const made: string[] = [];

function temp(files: Record<string, string>): string {
  const dir = mkdtempSync(path.join(os.tmpdir(), "rung-boundary-"));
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

function rulesOf(dir: string): string[] {
  return scanPackage(dir).map((f) => f.rule);
}

describe("TR-D4: colors and fonts come only through --rung tokens", () => {
  it("passes on the real package", () => {
    expect(scanPackage(PACKAGE_DIR)).toEqual([]);
  });

  it("fails on a color literal and names the file", () => {
    const hex = scanPackage(temp({ "src/a.css": ".x { color: #fff; }" }));
    expect(hex).toEqual([{ file: path.join("src", "a.css"), rule: "color literal", detail: "hex color" }]);
    for (const text of ["x { color: rgb(1 2 3); }", "x { color: hsl(1 2% 3%); }", "x { color: oklch(0.5 0.1 90); }"]) {
      expect(rulesOf(temp({ "src/b.css": text }))).toContain("color literal");
    }
    expect(rulesOf(temp({ "src/c.ts": 'export const c = "#abcdef";' }))).toContain("color literal");
  });

  it("fails on a font name literal and on a font-family that is not a token", () => {
    expect(rulesOf(temp({ "src/a.css": "x { font-family: Arial, sans-serif; }" }))).toContain("font name");
    expect(rulesOf(temp({ "src/a.css": "x { font-family: serif; }" }))).toContain("font name");
    expect(rulesOf(temp({ "src/a.css": "x { font-family: var(--rung-font-label); }" }))).toEqual([]);
    expect(rulesOf(temp({ "src/a.ts": 'export const f = "Barlow";' }))).toContain("font name");
  });

  it("fails on a token with a fallback", () => {
    expect(rulesOf(temp({ "src/a.css": "x { color: var(--rung-live, red); }" }))).toContain("token fallback");
    expect(rulesOf(temp({ "src/a.css": "x { color: var(--rung-live); }" }))).toEqual([]);
  });

  it("changes no markup when the token values change on the root", () => {
    const root = document.documentElement;
    const view = () => render(createElement(RungView, propsFor(["closed", "fault"], false))).container.innerHTML;
    root.style.setProperty("--rung-live", "one");
    root.style.setProperty("--rung-fault", "two");
    const before = view();
    root.style.setProperty("--rung-live", "three");
    root.style.setProperty("--rung-fault", "four");
    const after = view();
    root.style.removeProperty("--rung-live");
    root.style.removeProperty("--rung-fault");
    expect(after).toBe(before);
  });
});

describe("TR-D5: the package stays generic and apart", () => {
  it("has the folder name, the package name, and the exports entry", () => {
    const facts = readPackageFacts(PACKAGE_DIR);
    expect(path.basename(PACKAGE_DIR)).toBe("trail-rung");
    expect(facts.name).toBe("@sentinel/trail-rung");
    expect(JSON.stringify(facts.exports)).toContain("./src/index.ts");
    expect(readFileSync(path.join(PACKAGE_DIR, "src", "index.ts"), "utf8")).toContain("RungView");
  });

  it("fails on an import from either app folder or the Core, and names the file", () => {
    for (const spec of ["../../midnight-code-hunt/src/x", "dead-circuit-check/src/y", "@sentinel/skeleton-core"]) {
      const found = scanPackage(temp({ "src/a.ts": `import { x } from "${spec}";\nexport const y = x;` }));
      expect(found.map((f) => f.rule)).toContain("import");
      expect(found[0]!.file).toBe(path.join("src", "a.ts"));
    }
    expect(rulesOf(temp({ "src/a.ts": 'import { useState } from "react";\nimport "./rung.css";\nexport const y = useState;' }))).toEqual([]);
  });

  it("fails on a network word and on browser storage", () => {
    for (const word of ["fetch", "XMLHttpRequest", "WebSocket", "sendBeacon"]) {
      expect(rulesOf(temp({ "src/a.ts": `export const y = () => ${word};` }))).toContain("network word");
    }
    expect(rulesOf(temp({ "src/a.ts": "export const y = () => localStorage;" }))).toContain("storage");
    expect(rulesOf(temp({ "src/a.ts": "export const y = () => sessionStorage;" }))).toContain("storage");
  });

  it("fails on an exported name that holds an electrical-code or app term", () => {
    for (const name of ["ChapterList", "articleNumber", "DrillRow", "NecTable", "MidnightRung", "spanishLabel", "DeadCircuitView"]) {
      expect(rulesOf(temp({ "src/a.ts": `export const ${name} = 1;` }))).toContain("exported name");
    }
    expect(rulesOf(temp({ "src/a.ts": "export const RungView = 1;\nexport type StepState = string;" }))).toEqual([]);
    expect(badName("Connection")).toBe(false);
    expect(exportedNames("export { a, type B, c as D }")).toEqual(["a", "B", "D"]);
  });

  it("holds no test-only or app-specific word in the public export list", () => {
    const index = readFileSync(path.join(PACKAGE_DIR, "src", "index.ts"), "utf8");
    for (const name of exportedNames(index)) expect(badName(name)).toBe(false);
  });
});
