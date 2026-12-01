// Fictional strings and names only.
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const css = readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "ghost-voltage.css"), "utf8");

describe("GV-6: the stylesheet", () => {
  it("reads only --ghost tokens, and has no loop or transition", () => {
    const tokens = [...css.matchAll(/var\(\s*(--[\w-]+)/g)].map((m) => m[1]);
    expect(tokens.length).toBeGreaterThan(0);
    for (const t of tokens) expect(t.startsWith("--ghost-")).toBe(true);
    expect(css).not.toMatch(/infinite/);
    expect(css).not.toMatch(/transition/);
  });

  it("has one bob, and reduced motion stops it", () => {
    expect([...css.matchAll(/@keyframes\s+([\w-]+)/g)].map((m) => m[1])).toEqual(["gv-bob"]);
    expect(css).toContain("  animation: gv-bob 0.9s ease-out 1;");
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\)\s*\{\s*\.gv-ghost\s*\{\s*animation:\s*none;/);
  });
});
