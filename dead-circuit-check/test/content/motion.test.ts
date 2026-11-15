import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// Requirements 16.7: decorative animation respects reduced-motion.

const SRC = join(process.cwd(), "src");

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

const files = walk(SRC).filter(
  (f) => /\.(css|tsx|ts)$/.test(f) && !/\.test\.tsx?$/.test(f),
);

describe("reduced motion", () => {
  it("every Tailwind animate-* class is gated by motion-safe:", () => {
    const offenders: string[] = [];
    for (const f of files.filter((x) => /\.tsx?$/.test(x))) {
      const text = readFileSync(f, "utf8");
      for (const m of text.matchAll(/(?<![\w:-])((?:[\w-]+:)*)animate-[\w-]+/g)) {
        const variants = m[1] ?? "";
        if (!variants.includes("motion-safe:")) offenders.push(`${f}: ${m[0]}`);
      }
    }
    expect(offenders).toEqual([]);
  });

  it("CSS animation/transition use is inside no-preference or stopped by a reduce rule", () => {
    const cssFiles = files.filter((f) => f.endsWith(".css"));
    const all = cssFiles.map((f) => readFileSync(f, "utf8")).join("\n");
    const usesMotion = /(^|[\s;{])(animation|transition)\s*:(?!\s*none)/m.test(
      all.replace(/@media\s*\(prefers-reduced-motion:\s*reduce\)[\s\S]*?\n\}/g, ""),
    );
    if (!usesMotion) return;
    const reduce = all.match(
      /@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{[\s\S]*?\n\}/,
    );
    const noPref = /prefers-reduced-motion:\s*no-preference/.test(all);
    expect(noPref || (reduce !== null && /animation:\s*none/.test(reduce[0]) && /transition:\s*none/.test(reduce[0]))).toBe(true);
  });

  it("a global reduce rule stops animation and transition", () => {
    const css = readFileSync(join(SRC, "styles/index.css"), "utf8");
    const block = css.match(
      /@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{[\s\S]*?\n\}/,
    );
    expect(block).not.toBeNull();
    expect(block![0]).toMatch(/animation:\s*none/);
    expect(block![0]).toMatch(/transition:\s*none/);
  });
});
