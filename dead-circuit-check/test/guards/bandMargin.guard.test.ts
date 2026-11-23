import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { APP_ROOT } from "../support/files";

// Guard G20. Validates: Requirements 6.8, 12.14
// index.css holds one rule whose selectors are [data-band="rung"] and #trail-panel-heading and whose
// declaration is scroll-margin-top: var(--readout-offset), and :root sets --readout-offset to at least
// the tallest Readout (66 px).
// Planted cases: a stylesheet with --readout-offset set and the rule left out, and one that sets
// scroll-margin-top: 0 on the band.

const TALLEST_READOUT_PX = 66;
const REM = 16;
const SELECTORS = ['[data-band="rung"]', "#trail-panel-heading"];

/** The offences of a stylesheet text against the band margin contract. */
export function bandMarginProblems(css: string): string[] {
  const problems: string[] = [];
  const offset = /--readout-offset:\s*([\d.]+)rem/.exec(css);
  if (!offset) problems.push("--readout-offset is not set in rem");
  else if (Number(offset[1]) * REM < TALLEST_READOUT_PX) problems.push(`--readout-offset is ${Number(offset[1]) * REM} px, under ${TALLEST_READOUT_PX} px`);
  const rules = Array.from(css.matchAll(/([^{}]+)\{([^{}]*)\}/g)).map((m) => ({
    selectors: (m[1] ?? "").split(",").map((x) => x.trim()),
    body: m[2] ?? "",
  }));
  const rule = rules.find((r) => SELECTORS.every((sel) => r.selectors.includes(sel)));
  if (!rule) {
    problems.push(`no one rule lists ${SELECTORS.join(" and ")}`);
    for (const sel of SELECTORS) {
      const own = rules.find((r) => r.selectors.includes(sel));
      if (own && !/scroll-margin-top:\s*var\(--readout-offset\)/.test(own.body)) problems.push(`${sel} does not set scroll-margin-top: var(--readout-offset)`);
    }
  } else if (!/scroll-margin-top:\s*var\(--readout-offset\)/.test(rule.body)) {
    problems.push("the rule does not set scroll-margin-top: var(--readout-offset)");
  }
  return problems;
}

const css = readFileSync(join(APP_ROOT, "src/styles/index.css"), "utf8");

describe("G20 band scroll margin guard", () => {
  it("holds in the real index.css", () => {
    expect(bandMarginProblems(css)).toEqual([]);
  });

  it("names a stylesheet that leaves the rule out (planted case)", () => {
    const planted = ":root { --readout-offset: 4.5rem; }\n.live :is(a[href], button) { scroll-margin-top: var(--readout-offset); }\n";
    const problems = bandMarginProblems(planted);
    expect(problems.join("; ")).toContain('no one rule lists [data-band="rung"] and #trail-panel-heading');
  });

  it("names a band whose margin is 0 (planted case)", () => {
    const planted = ':root { --readout-offset: 4.5rem; }\n[data-band="rung"] { scroll-margin-top: 0; }\n#trail-panel-heading { scroll-margin-top: var(--readout-offset); }\n';
    const problems = bandMarginProblems(planted);
    expect(problems.join("; ")).toContain('[data-band="rung"] does not set scroll-margin-top: var(--readout-offset)');
  });

  it("names a --readout-offset under the tallest Readout", () => {
    const planted = ':root { --readout-offset: 3rem; }\n[data-band="rung"], #trail-panel-heading { scroll-margin-top: var(--readout-offset); }\n';
    expect(bandMarginProblems(planted).join("; ")).toContain("under 66 px");
  });
});
