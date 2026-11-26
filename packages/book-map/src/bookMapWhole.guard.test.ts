// @vitest-environment node
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

// Guard BM-G6. Validates: Requirement 4 criterion 11 (N5, Decision 1)
// Only a value kept whole is held on one line: no rule whose selector does not require [data-whole="true"]
// stops wrapping, and the view writes data-whole in one place only. Keeping every value on one line was
// tried on the founder side and ran the markers past the book, so a wider rule is an error.
// Planted cases: a stylesheet text that holds every value on one line; a view text that writes data-whole twice.

const dir = path.dirname(fileURLToPath(import.meta.url));

const STOPS_WRAP = /white-space\s*:\s*(?:nowrap|pre)\b|text-wrap(?:-mode)?\s*:\s*nowrap\b|word-break\s*:\s*keep-all\b/;

/** Each rule of `css` that stops wrapping without requiring the mark of a value kept whole. */
export function wideningRules(css: string): string[] {
  const out: string[] = [];
  for (const m of css.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const selector = m[1]!.trim();
    if (!STOPS_WRAP.test(m[2]!)) continue;
    const parts = selector.split(",").map((s) => s.trim());
    for (const part of parts) if (!part.includes('[data-whole="true"]')) out.push(part);
  }
  return out;
}

/** How many times `view` writes the data-whole attribute. */
export function markWrites(view: string): number {
  return [...view.matchAll(/data-whole\s*=/g)].length;
}

describe("BM-G6: only a value kept whole is held on one line", () => {
  it("holds for book-map.css and BookMap.tsx", () => {
    const css = readFileSync(path.join(dir, "book-map.css"), "utf8");
    const view = readFileSync(path.join(dir, "BookMap.tsx"), "utf8");
    expect(wideningRules(css)).toEqual([]);
    expect(markWrites(view)).toBe(1);
  });

  it("names a rule that holds every value on one line (planted case)", () => {
    const planted = ".bm-marker-value {\n  font-size: 0.875rem;\n  white-space: nowrap;\n}\n";
    expect(wideningRules(planted)).toEqual([".bm-marker-value"]);
  });

  it("names the other ways to stop wrapping (planted case)", () => {
    expect(wideningRules(".bm-text { word-break: keep-all; }")).toEqual([".bm-text"]);
    expect(wideningRules(".bm-marker { text-wrap-mode: nowrap; }")).toEqual([".bm-marker"]);
    expect(wideningRules('.bm-marker-value[data-whole="true"], .bm-marker-label { white-space: nowrap; }')).toEqual([
      ".bm-marker-label",
    ]);
  });

  it("passes the marked rule alone", () => {
    expect(wideningRules('.bm-marker-value[data-whole="true"] { white-space: nowrap; }')).toEqual([]);
  });

  it("counts a second write of the mark (planted case)", () => {
    const planted = '<span className="bm-marker-label" data-whole="true" /><span data-whole={x} />';
    expect(markWrites(planted)).toBe(2);
  });
});
