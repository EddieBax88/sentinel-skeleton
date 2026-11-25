// @vitest-environment node
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { APP_ROOT } from "../support/files";
import { guidedCounts, longestGuidedList } from "../support/bookMapLists";

// MU-D5. Validates: Requirements 3.4, 3.5, 3.7, 4.11, 4.12, 9.8
// The slot under the rung takes exactly the rung's width rule: the same thresholds, the same contact
// counts in each block, the same width and margin expressions. Counts are read at run time.

const RUNG_CSS = readFileSync(join(APP_ROOT, "..", "packages", "trail-rung", "src", "rung.css"), "utf8");
const INDEX_CSS = readFileSync(join(APP_ROOT, "src", "styles", "index.css"), "utf8");
const BOOK_CSS = readFileSync(join(APP_ROOT, "..", "packages", "book-map", "src", "book-map.css"), "utf8");
const WIDTHS = [320, 390, 1000, 1104, 1180, 1280, 1920];

interface Block {
  rem: number;
  counts: number[];
  width: string | undefined;
  margin: string | undefined;
}

/** The media blocks of a stylesheet that hold rules for `selector`, with their counts and declarations. */
function blocks(css: string, selector: string): Block[] {
  const out: Block[] = [];
  for (const m of css.matchAll(/@media \(min-width: (\d+(?:\.\d+)?)rem\) \{/g)) {
    let depth = 1;
    let i = m.index! + m[0].length;
    const start = i;
    while (depth > 0 && i < css.length) {
      if (css[i] === "{") depth += 1;
      else if (css[i] === "}") depth -= 1;
      i += 1;
    }
    const body = css.slice(start, i - 1);
    const rule = [...body.matchAll(/([^{}]+)\{([^{}]*)\}/g)].find((r) => r[1]!.trim().startsWith(selector));
    if (!rule) continue;
    out.push({
      rem: Number(m[1]),
      counts: [...rule[1]!.matchAll(/data-steps="(\d+)"/g)].map((c) => Number(c[1])),
      width: /(?:^|[;\s])width:\s*([^;]+);/.exec(rule[2]!)?.[1]?.trim(),
      margin: /margin-inline:\s*([^;]+);/.exec(rule[2]!)?.[1]?.trim(),
    });
  }
  return out;
}

const layoutAt = (bs: Block[], count: number, width: number) =>
  bs.some((b) => b.counts.includes(count) && width >= b.rem * 16) ? "row" : "column";

describe("MU-D5: the slot follows the rung", () => {
  const rung = blocks(RUNG_CSS, ".tr-rung");
  const slot = blocks(INDEX_CSS, ".book-map-slot");

  it("has the rung's thresholds, counts, width, and margin in each block", () => {
    expect(rung.length).toBeGreaterThan(0);
    expect(slot.map((b) => [b.rem, b.counts])).toEqual(rung.map((b) => [b.rem, b.counts]));
    slot.forEach((b, i) => {
      expect(b.width).toBe(rung[i]!.width);
      expect(b.margin).toBe(rung[i]!.margin);
    });
  });

  it("has the rung's layout for every count the shipped drills produce, at each width", () => {
    const counts = guidedCounts();
    expect(counts).toContain(longestGuidedList());
    for (const count of counts) for (const w of WIDTHS) expect(layoutAt(slot, count, w), `${count} at ${w}`).toBe(layoutAt(rung, count, w));
  });

  it("sets no other width on the slot, and the package sets none on the strip, book, or markers", () => {
    const base = /\.book-map-slot\s*\{([^}]*)\}/.exec(INDEX_CSS)![1]!;
    expect(base).not.toMatch(/(?:^|[;\s])(?:min-|max-)?width:\s*[1-9]/);
    for (const m of BOOK_CSS.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      if (m[1]!.trim() === ".bm-ribbon") continue;
      expect(m[2], m[1]!.trim()).not.toMatch(/(?:^|[;\s])(?:max-)?width:/);
    }
  });
});
