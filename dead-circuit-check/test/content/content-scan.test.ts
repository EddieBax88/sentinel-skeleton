// Content scan. Covers Requirements 20.1, 20.3, 20.4, 20.5, 20.6, 20.7, 20.10.
// Scans app source (including local COPY constants in components and the stage engine),
// Data_Set files, test fixtures, and docs for banned terms, gendered pronouns,
// pass-guarantee phrases, step-count phrases, and network calls.
import { existsSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { describe, expect, it } from "vitest";
import { BANNED_RULES } from "../support/bannedTerms";
import { APP_ROOT, read, walkFiles } from "../support/files";

const TEXT_EXT = /\.(?:ts|tsx|css|html|md|json|mjs|svg|txt)$|\.env\.example$/;
const TEST_FILE = /\.test\.[cm]?[jt]sx?$/;
const LIST_FILE = join(APP_ROOT, "test", "support", "bannedTerms.ts");

function filesToScan(): string[] {
  const out: string[] = [];
  for (const dir of ["src", join("test", "fixtures"), "public", "docs"]) {
    out.push(...walkFiles(join(APP_ROOT, dir)));
  }
  for (const f of ["index.html", "README.md", ".env.example"]) {
    const p = join(APP_ROOT, f);
    if (existsSync(p)) out.push(p);
  }
  return out.filter((p) => {
    const name = p.split(sep).pop() ?? "";
    return TEXT_EXT.test(name) && !TEST_FILE.test(name) && p !== LIST_FILE;
  });
}

describe("content scan", () => {
  const files = filesToScan();
  const rel = (f: string): string => relative(APP_ROOT, f).split(sep).join("/");

  it("covers src/, the Data_Set files, and the UI files with local copy constants", () => {
    expect(files.length).toBeGreaterThan(10);
    expect(files).not.toContain(LIST_FILE);
    expect(files.some((f) => TEST_FILE.test(f))).toBe(false);
    const names = files.map(rel);
    for (const must of [
      "src/copy/strings.ts",
      "src/data/boxFill.data.ts",
      "src/data/conduitFill.data.ts",
      "src/data/motor.data.ts",
      "src/logic/stageEngine.ts",
    ]) {
      expect(names, must).toContain(must);
    }
    expect(names.some((n) => n.startsWith("test/fixtures/"))).toBe(true);
  });

  it("finds no banned term, gendered term, pass guarantee, step count, or network call", () => {
    const hits: string[] = [];
    for (const file of files) {
      const text = read(file);
      for (const r of BANNED_RULES) {
        for (const m of text.matchAll(r.pattern)) {
          const line = text.slice(0, m.index).split("\n").length;
          hits.push(`${rel(file)}:${line} [${r.id}] "${m[0]}"`);
        }
      }
    }
    expect(hits, `Banned terms found:\n${hits.join("\n")}`).toEqual([]);
  });
});
