// @vitest-environment node
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join, relative, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { FIXED, SENTINEL_URL } from "../../src/copy/strings";
import { APP_ROOT, walkFiles } from "../support/files";

// Guard MU-G3 (G-C). Validates: Requirements 1.9, 7.4
// packages/book-map/src (and its package.json) and each app's index.html, public, and src add no font and no outside request:
// no @font-face, no font or license file, no font name outside the theme files, no url() or @import to
// another origin, and no address other than the Sentinel link and the SVG namespace inside a public icon.
// check-fonts fails on a temporary dist. Planted cases: a stylesheet with a remote @font-face; a dist with a
// remote font address and no .woff2 file.

const REPO = resolve(APP_ROOT, "..");
const SVG_NS = ["http:", "", "www.w3.org", "2000", "svg"].join("/");
const FONT_NAME = /\b(?:Barlow Condensed|IBM Plex|Arial|Helvetica|Roboto|Inter|Menlo|Consolas|Georgia|Times New Roman|Courier|Verdana)\b/;
const ADDRESS = /(?:https?:)?\/\/[a-z0-9][^\s"'`)<>]*/gi;

export function outsideProblems(files: readonly string[], root: string): string[] {
  const out: string[] = [];
  for (const f of files) {
    const rel = relative(root, f).split("\\").join("/");
    const name = basename(f);
    if (/\.(?:woff2?|ttf|otf|eot)$/i.test(name) || /^(?:LICENSE|OFL)/i.test(name)) {
      out.push(`${rel}: font or license file`);
      continue;
    }
    if (!/\.(?:ts|tsx|css|html|svg|mjs|js)$/.test(name) || /\.test\.[cm]?[jt]sx?$/.test(name)) continue;
    const text = readFileSync(f, "utf8");
    if (/@font-face/i.test(text)) out.push(`${rel}: @font-face`);
    if (!/\/styles\/theme\.css$/.test(rel) && FONT_NAME.test(text)) out.push(`${rel}: font name`);
    if (/url\(\s*["']?\s*(?:https?:)?\/\//i.test(text)) out.push(`${rel}: url() to another origin`);
    if (/@import\s+(?:url\()?["']?(?:https?:)?\/\//i.test(text)) out.push(`${rel}: @import to another origin`);
    const isIcon = /\/public\/[^/]+\.svg$/.test(rel);
    for (const m of text.matchAll(ADDRESS)) {
      // Commit 6 (Dec 2, 2026): the one plain link to the example pack is allowed, and no other address.
      if (m[0] === SENTINEL_URL || m[0] === FIXED.creakyLinkUrl) continue;
      if (isIcon && m[0] === SVG_NS) continue;
      out.push(`${rel}: address ${m[0]}`);
    }
  }
  return out;
}

function scanned(): string[] {
  const out = [...walkFiles(join(REPO, "packages", "book-map", "src")), join(REPO, "packages", "book-map", "package.json")];
  for (const app of ["midnight-code-hunt", "dead-circuit-check"]) {
    out.push(...walkFiles(join(REPO, app, "src")), ...walkFiles(join(REPO, app, "public")));
    if (existsSync(join(REPO, app, "index.html"))) out.push(join(REPO, app, "index.html"));
  }
  return out;
}

const temps: string[] = [];
afterEach(() => {
  while (temps.length) rmSync(temps.pop()!, { recursive: true, force: true });
});
const tempDir = () => {
  const d = mkdtempSync(join(tmpdir(), "mu-g3-"));
  temps.push(d);
  return d;
};

describe("MU-G3: no font and no outside request is added", () => {
  it("holds in the package and in both apps", () => {
    expect(outsideProblems(scanned(), REPO)).toEqual([]);
  });

  it("names a planted remote @font-face (planted case)", () => {
    const d = tempDir();
    writeFileSync(join(d, "a.css"), "@font-face { src: url(https://example.invalid/x.woff2) }\n");
    const problems = outsideProblems(walkFiles(d), d);
    expect(problems).toContain("a.css: @font-face");
    expect(problems).toContain("a.css: url() to another origin");
  });

  it("check-fonts fails on a planted dist with a remote font address and no .woff2 file (planted case)", async () => {
    const d = tempDir();
    mkdirSync(join(d, "dist", "assets"), { recursive: true });
    writeFileSync(join(d, "dist", "assets", "a.css"), "@font-face { src: url(https://example.invalid/x.woff2) }\n");
    const script = pathToFileURL(join(APP_ROOT, "scripts", "check-fonts.mjs")).href;
    const { checkFonts } = (await import(script)) as { checkFonts: (root: string) => { problem: string }[] };
    const problems = checkFonts(d).map((p) => p.problem);
    expect(problems).toContain("font address found in a url(...)");
    expect(problems).toContain("no .woff2 file under dist");
  });
});
