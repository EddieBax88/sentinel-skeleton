// @vitest-environment node
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join, relative } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { BANNED_RULES } from "../support/bannedTerms";
import { BOOK_MAP_TEST_FILES } from "../support/bookMapSpecFiles";
import { APP_ROOT, walkFiles } from "../support/files";

// Guard DU-G2 (G-B). Validates: Requirements 5.8, 7.6
// The word that the banned-term rule of Requirement 16.5 bans is in no text file of this app (the folders of the content
// scan) or of the spec's new test files of this app, and in no file name there. The word is taken from the
// rule at test time. Planted cases: a temporary file whose text holds the word, and one whose name holds it.

const RULE = BANNED_RULES.find((r) => r.id.endsWith("(16.5)"))!;
const LIST_FILE = join(APP_ROOT, "test", "support", "bannedTerms.ts");
const TEXT = /\.(?:ts|tsx|css|html|md|json|mjs|svg|txt)$/;
const found = (s: string) => new RegExp(RULE.pattern.source, "i").test(s);

export function wordProblems(files: readonly string[], root: string): string[] {
  const out: string[] = [];
  for (const f of files) {
    const rel = relative(root, f);
    if (found(basename(f).replace(/[._-]+/g, " "))) out.push(`${rel}: file name`);
    if (TEXT.test(f) && found(readFileSync(f, "utf8"))) out.push(`${rel}: text`);
  }
  return out;
}

function appFiles(): string[] {
  const out: string[] = [];
  for (const d of ["src", join("test", "fixtures"), "public", "docs"]) out.push(...walkFiles(join(APP_ROOT, d)));
  for (const f of ["index.html", "README.md", ".env.example"]) if (existsSync(join(APP_ROOT, f))) out.push(join(APP_ROOT, f));
  const spec = BOOK_MAP_TEST_FILES.map((f) => join(APP_ROOT, f)).filter((f) => existsSync(f));
  return [...new Set([...out.filter((f) => !/\.test\.[cm]?[jt]sx?$/.test(f)), ...spec])].filter((f) => f !== LIST_FILE);
}

const temps: string[] = [];
afterEach(() => {
  while (temps.length) rmSync(temps.pop()!, { recursive: true, force: true });
});

describe("DU-G2: the banned word of D1 is nowhere", () => {
  it("finds it in no text and no file name", () => {
    expect(found(RULE.positive)).toBe(true);
    const files = appFiles();
    expect(files.length).toBeGreaterThan(10);
    expect(wordProblems(files, APP_ROOT)).toEqual([]);
  });

  it("names a planted text and a planted file name (planted cases)", () => {
    const word = RULE.positive.match(new RegExp(RULE.pattern.source, "i"))![0]!;
    const dir = mkdtempSync(join(tmpdir(), "du-g2-"));
    temps.push(dir);
    mkdirSync(join(dir, "src"));
    writeFileSync(join(dir, "src", "a.ts"), `// a ${word} here\n`);
    writeFileSync(join(dir, "src", `${word}.css`), ".x { color: inherit; }\n");
    expect(wordProblems(walkFiles(dir), dir).sort()).toEqual([`src/${word}.css: file name`, "src/a.ts: text"].sort());
  });
});
