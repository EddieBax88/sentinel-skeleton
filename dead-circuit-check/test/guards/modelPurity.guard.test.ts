// @vitest-environment node
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { APP_ROOT, read } from "../support/files";

// Guard G14. Validates: Requirement 12.9 (and 1.12)
// rungModel.ts, endResult.ts, and presets.ts import no React, no module that reads a clock or a store, and use
// no Date, Math.random, localStorage, or document. The imports of each file are followed through the relative
// modules it names. Planted case: a temporary model file that calls Date.now().

const BANNED_IMPORT = /^(?:react|react-dom)(?:\/|$)|(?:^|\/)(?:ui|providers|ThemeProvider|storage|clock)(?:\/|$|\.)/;
const BANNED_USE: Array<[string, RegExp]> = [
  ["Date", /\bDate\b/],
  ["Math.random", /\bMath\s*\.\s*random\b/],
  ["localStorage", /\blocalStorage\b/],
  ["sessionStorage", /\bsessionStorage\b/],
  ["document", /\bdocument\b/],
  ["window", /\bwindow\b/],
  ["performance", /\bperformance\b/],
  ["setTimeout", /\bsetTimeout\b/],
  ["setInterval", /\bsetInterval\b/],
];

function stripComments(src: string): string {
  return src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1");
}

function importsOf(src: string): { spec: string; typeOnly: boolean }[] {
  const out: { spec: string; typeOnly: boolean }[] = [];
  for (const m of stripComments(src).matchAll(/\bimport\s+(type\s+)?(?:[^"';]*?\sfrom\s+)?["']([^"']+)["']|\bexport\s+(type\s+)?[^"';]*?\sfrom\s+["']([^"']+)["']/g)) {
    out.push({ spec: (m[2] ?? m[4]) as string, typeOnly: m[1] !== undefined || m[3] !== undefined });
  }
  return out;
}

function resolveRelative(from: string, spec: string): string | null {
  const base = resolve(dirname(from), spec);
  for (const c of [`${base}.ts`, `${base}.tsx`, join(base, "index.ts")]) if (existsSync(c)) return c;
  return null;
}

/** Offences for the given entry files and every relative module they import (type-only imports are not followed). */
export function purityProblems(entries: readonly string[], root: string): string[] {
  const problems: string[] = [];
  const seen = new Set<string>();
  const visit = (file: string, via: string): void => {
    if (seen.has(file)) return;
    seen.add(file);
    const src = read(file);
    const here = relative(root, file);
    for (const { spec, typeOnly } of importsOf(src)) {
      if (!typeOnly && BANNED_IMPORT.test(spec)) problems.push(`${here}: imports ${spec}`);
      if (!spec.startsWith(".") || typeOnly) continue;
      const target = resolveRelative(file, spec);
      if (target !== null) visit(target, here);
    }
    const body = stripComments(src);
    for (const [what, re] of BANNED_USE) if (re.test(body)) problems.push(`${here}: uses ${what}${via ? ` (reached from ${via})` : ""}`);
  };
  for (const e of entries) visit(e, "");
  return problems;
}

const LOGIC = join(APP_ROOT, "src", "logic");
const temps: string[] = [];
afterEach(() => {
  while (temps.length) rmSync(temps.pop() as string, { recursive: true, force: true });
});

describe("G14 model purity", () => {
  it("rungModel.ts, endResult.ts (once it exists), and presets.ts are pure", () => {
    const entries = ["rungModel.ts", "endResult.ts", "presets.ts"].map((f) => join(LOGIC, f));
    expect(existsSync(entries[0] as string)).toBe(true);
    expect(existsSync(entries[2] as string)).toBe(true);
    const present = entries.filter((f) => existsSync(f));
    const problems = purityProblems(present, APP_ROOT);
    expect(problems, problems.join("; ")).toEqual([]);
  });

  it("names a planted model file that calls Date.now() (planted case)", () => {
    const dir = mkdtempSync(join(tmpdir(), "g14-"));
    temps.push(dir);
    mkdirSync(join(dir, "logic"));
    const planted = join(dir, "logic", "rungModel.ts");
    writeFileSync(planted, "export const stamp = (): number => Date.now();\n");
    expect(purityProblems([planted], dir)).toEqual(["logic/rungModel.ts: uses Date"]);
  });

  it("names a React import and a store read, and follows a relative import", () => {
    const dir = mkdtempSync(join(tmpdir(), "g14-"));
    temps.push(dir);
    mkdirSync(join(dir, "logic"));
    writeFileSync(join(dir, "logic", "rungModel.ts"), 'import { useState } from "react";\nimport "./helper";\nexport const a = useState;\n');
    writeFileSync(join(dir, "logic", "helper.ts"), "export const v = localStorage.getItem('k');\n");
    const problems = purityProblems([join(dir, "logic", "rungModel.ts")], dir);
    expect(problems).toContain("logic/rungModel.ts: imports react");
    expect(problems).toContain("logic/helper.ts: uses localStorage (reached from logic/rungModel.ts)");
  });
});
