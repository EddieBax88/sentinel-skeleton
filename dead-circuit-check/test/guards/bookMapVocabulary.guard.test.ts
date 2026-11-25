// @vitest-environment node
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative, resolve } from "node:path";
import { ALLOWED_LEVELS } from "@sentinel/skeleton-core";
import { afterEach, describe, expect, it } from "vitest";
import { shippedEntries } from "../../src/App";
import { FIXED } from "../../src/copy/strings";
import { METHOD_LABELS, rowLabel } from "../../src/logic/trailSets";
import { BANNED_RULES } from "../support/bannedTerms";
import { APP_ROOT, walkFiles } from "../support/files";

// Guard DU-G1 (G-A). Validates: Requirement 1.6
// The Book map package source (comments included) holds no level name, Method name, calculator name, or
// app name of this app, no banned term, and no code-book number or decimal table value of the Data_Sets.
// Every list is read at test time. Planted case: a temporary file holding the first calcLabel and the box
// fill citation number, both read here.

const PACKAGE_SRC = resolve(APP_ROOT, "..", "packages", "book-map", "src");
const CODE_NUMBER = /\b\d{2,3}\.\d+(?:\([A-Za-z0-9]+\))*/g;

function strings(node: unknown, out: string[] = []): string[] {
  if (typeof node === "string") out.push(node);
  else if (Array.isArray(node)) node.forEach((n) => strings(n, out));
  else if (node && typeof node === "object") Object.values(node).forEach((n) => strings(n, out));
  return out;
}

function tableValues(node: unknown, out: number[] = []): number[] {
  if (Array.isArray(node)) node.forEach((n) => tableValues(n, out));
  else if (node && typeof node === "object") {
    const o = node as Record<string, unknown>;
    if (typeof o.value === "number" && typeof o.source === "string") out.push(o.value);
    Object.values(o).forEach((n) => tableValues(n, out));
  }
  return out;
}

export function vocabulary() {
  const dataSets = shippedEntries().map((e) => e.dataSet);
  const levels = ["Keyword", ...ALLOWED_LEVELS.map((level) => rowLabel({ kind: "step", level, answer: "" }))];
  const names = [...levels, ...Object.values(METHOD_LABELS), ...dataSets.map((d) => d.calcLabel), FIXED.appTitle, FIXED.switcherLinkText];
  const numbers = new Set<string>();
  for (const s of strings(dataSets)) for (const m of s.matchAll(CODE_NUMBER)) numbers.add(m[0]);
  for (const v of tableValues(dataSets)) if (!Number.isInteger(v)) numbers.add(String(v));
  return { names, numbers: [...numbers], citation: dataSets[0]!.citation };
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const withoutGeometry = (text: string) => text.replace(/[\w-]+\s*:\s*[^;{}]+;/g, "").replace(/\b[\w-]+="[^"]*"/g, "");

export function vocabularyProblems(dir: string, vocab = vocabulary()): string[] {
  const out: string[] = [];
  const files = walkFiles(dir).filter((f) => /\.(?:tsx?|css|mjs|js)$/.test(f) && !/\.test\.[cm]?[jt]sx?$/.test(f));
  for (const f of files) {
    const text = readFileSync(f, "utf8");
    const rel = relative(dir, f);
    for (const n of vocab.names) if (new RegExp(`\\b${escape(n)}\\b`, "i").test(text)) out.push(`${rel}: name "${n}"`);
    for (const r of BANNED_RULES) if (new RegExp(r.pattern.source, "i").test(text)) out.push(`${rel}: ${r.id}`);
    const bare = withoutGeometry(text);
    for (const n of vocab.numbers) if (new RegExp(`(?<![\\w.])${escape(n)}(?![\\w])`).test(bare)) out.push(`${rel}: number ${n}`);
  }
  return out;
}

const temps: string[] = [];
afterEach(() => {
  while (temps.length) rmSync(temps.pop()!, { recursive: true, force: true });
});

describe("DU-G1: the package holds no code-book name or number", () => {
  it("reads non-empty lists from the app", () => {
    const v = vocabulary();
    expect(v.names.length).toBeGreaterThan(0);
    expect(v.numbers.length).toBeGreaterThan(0);
  });

  it("finds none in packages/book-map/src", () => {
    expect(walkFiles(PACKAGE_SRC).length).toBeGreaterThan(0);
    expect(vocabularyProblems(PACKAGE_SRC)).toEqual([]);
  });

  it("names a planted calculator name and citation number (planted case)", () => {
    const v = vocabulary();
    const label = shippedEntries()[0]!.dataSet.calcLabel;
    const number = v.citation.match(CODE_NUMBER)![0]!;
    const dir = mkdtempSync(join(tmpdir(), "du-g1-"));
    temps.push(dir);
    writeFileSync(join(dir, "planted.ts"), `// ${label} ${number}\nexport const x = 1;\n`);
    const problems = vocabularyProblems(dir, v);
    expect(problems).toContain(`planted.ts: name "${label}"`);
    expect(problems).toContain(`planted.ts: number ${number}`);
  });
});
