// @vitest-environment node
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join, relative } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { APP_ROOT, read, walkFiles } from "../support/files";

// Guard G03. Validates: Requirement 4.6
// No moon, bat, cobweb, or pumpkin component, file, or import remains.
// Planted case: a temporary file that imports ./motifs/Bat.

const ART_NAME = /^(?:Moon|Bat|Cobweb|Pumpkin)$/;
const IMPORT_SPEC = /(?:from\s*|import\s*\(\s*|import\s+)["']([^"']+)["']/g;
const COMPONENT = /\b(?:function|const|class)\s+(?:Moon|Bat|Cobweb|Pumpkin)\b/;

/** Returns "<file>: <problem>" for each art file, art folder, art import, or art component under `dir`. */
export function artHits(dir: string): string[] {
  const hits: string[] = [];
  for (const file of walkFiles(dir)) {
    const rel = relative(dir, file);
    const stem = basename(file).replace(/\..*$/, "");
    if (ART_NAME.test(stem)) hits.push(`${rel}: art file`);
    if (rel.split(/[\\/]/).includes("motifs")) hits.push(`${rel}: art folder`);
    if (!/\.[cm]?[jt]sx?$/.test(file)) continue;
    const text = read(file);
    for (const m of text.matchAll(IMPORT_SPEC)) {
      const spec = m[1];
      const last = spec.split("/").pop()?.replace(/\..*$/, "") ?? "";
      if (spec.split("/").includes("motifs") || ART_NAME.test(last)) hits.push(`${rel}: imports ${spec}`);
    }
    if (COMPONENT.test(text)) hits.push(`${rel}: art component`);
  }
  return hits;
}

const temps: string[] = [];
afterEach(() => {
  while (temps.length) rmSync(temps.pop() as string, { recursive: true, force: true });
});

describe("G03 the art is gone", () => {
  it("src holds no art file, folder, import, or component", () => {
    const hits = artHits(join(APP_ROOT, "src"));
    expect(hits, hits.join("; ")).toEqual([]);
  });

  it("names a planted temporary file that imports ./motifs/Bat (planted case)", () => {
    const dir = mkdtempSync(join(tmpdir(), "g03-"));
    temps.push(dir);
    mkdirSync(join(dir, "ui"));
    writeFileSync(join(dir, "ui", "Planted.tsx"), 'import { Bat } from "./motifs/Bat";\nexport const x = Bat;\n');
    const hits = artHits(dir);
    expect(hits).toContain("ui/Planted.tsx: imports ./motifs/Bat");
  });

  it("names a planted art file and art component", () => {
    const dir = mkdtempSync(join(tmpdir(), "g03-"));
    temps.push(dir);
    mkdirSync(join(dir, "motifs"));
    writeFileSync(join(dir, "motifs", "Moon.tsx"), "export function Moon() { return null; }\n");
    const hits = artHits(dir);
    expect(hits).toContain("motifs/Moon.tsx: art file");
    expect(hits).toContain("motifs/Moon.tsx: art folder");
    expect(hits).toContain("motifs/Moon.tsx: art component");
  });

  it("keeps the theme button's moon and sun icons (they live in the shared trail-rung package since Dec 2026)", () => {
    expect(read(join(APP_ROOT, "..", "packages", "trail-rung", "src", "ThemeCycler.tsx"))).toContain("MoonIcon");
    expect(read(join(APP_ROOT, "src", "ui", "ThemeChanger.tsx"))).toContain("ThemeCycler");
    expect(artHits(join(APP_ROOT, "src"))).toEqual([]);
  });
});
