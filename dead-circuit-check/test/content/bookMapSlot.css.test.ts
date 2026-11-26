// @vitest-environment node
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { APP_ROOT } from "../support/files";
import { RUNG_CSS, WIDTHS, layoutAt, rungThresholds } from "../support/placement";
import { shippedTrailCases } from "../support/bookMapLists";

// DU-D6. Validates: Requirements 3.4, 3.5, 3.7, 4.11, 9.8
// The slot under the rung takes exactly the rung's width rule, and an 8 px gap above it.
// Counts are read at run time from the shipped Data_Sets.

const INDEX_CSS = readFileSync(join(APP_ROOT, "src", "styles", "index.css"), "utf8");

interface Block {
  rem: number;
  counts: number[];
  width: string | undefined;
  margin: string | undefined;
}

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
    const rule = [...css.slice(start, i - 1).matchAll(/([^{}]+)\{([^{}]*)\}/g)].find((r) => r[1]!.trim().startsWith(selector));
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

describe("DU-D6: the slot follows the rung", () => {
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

  it("has the rung's layout for every contact count of the shipped Data_Sets, at each width", () => {
    const thresholds = rungThresholds();
    const slotThresholds = new Map(slot.flatMap((b) => b.counts.map((c) => [c, b.rem] as const)));
    for (const c of shippedTrailCases()) {
      for (const w of WIDTHS) expect(layoutAt(c.contacts, w, slotThresholds), `${c.contacts} at ${w}`).toBe(layoutAt(c.contacts, w, thresholds));
    }
  });

  it("puts 0.5rem above the slot and sets no other width", () => {
    const base = /\.book-map-slot\s*\{([^}]*)\}/.exec(INDEX_CSS)![1]!;
    expect(base).toMatch(/margin-top:\s*0\.5rem;/);
    expect(base).not.toMatch(/(?:^|[;\s])(?:min-|max-)?width:\s*[1-9]/);
  });
});
