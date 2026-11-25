import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { contrastRatio } from "../support/contrast";

// DU-D14. Validates: Requirement 9.14
// The pairs the Strip uses, in both themes: text on plate at 4.5, state shapes on plate at 3.0.

const css = readFileSync(resolve(process.cwd(), "src/styles/theme.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");

function block(opener: string): Record<string, string> {
  const start = css.indexOf(opener);
  const body = css.slice(css.indexOf("{", start) + 1, css.indexOf("}", start));
  return Object.fromEntries([...body.matchAll(/--color-([a-z-]+):\s*([^;]+);/g)].map((m) => [m[1]!, m[2]!.trim()]));
}

function theme(name: "dark" | "light"): Record<string, string> {
  const dark = block("@theme");
  const merged = name === "dark" ? dark : { ...dark, ...block('[data-theme="light"]') };
  for (const k of Object.keys(merged)) {
    const ref = /^var\(--color-([a-z-]+)\)$/.exec(merged[k]!);
    if (ref && merged[ref[1]!] !== undefined) merged[k] = merged[ref[1]!]!;
  }
  return merged;
}

describe.each(["dark", "light"] as const)("DU-D14: Book map contrast, %s theme", (name) => {
  const t = theme(name);
  it.each(["ink", "muted", "live"])("%s text on plate is at least 4.5:1", (fg) => {
    expect(contrastRatio(t[fg]!, t.plate!)).toBeGreaterThanOrEqual(4.5);
  });
  it.each(["dead", "live"])("%s shapes on plate are at least 3:1", (fg) => {
    expect(contrastRatio(t[fg]!, t.plate!)).toBeGreaterThanOrEqual(3);
  });
});
