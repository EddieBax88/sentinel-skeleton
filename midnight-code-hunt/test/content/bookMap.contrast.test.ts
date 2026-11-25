import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { contrastRatio } from "../support/contrast";
import { APP_ROOT, read } from "../support/files";

// MU-D11. Validates: Requirement 9.14
// The pairs the Strip uses: text on plate at 4.5, state shapes on plate at 3.0.

const css = read(join(APP_ROOT, "src", "styles", "theme.css"));
const token = (name: string): string => {
  const m = new RegExp(`--color-${name}:\\s*([^;]+);`).exec(css);
  if (!m) throw new Error(`Missing token ${name}`);
  const value = m[1]!.trim();
  const ref = /^var\(--color-([a-z-]+)\)$/.exec(value);
  return ref ? token(ref[1]!) : value;
};

describe("MU-D11: Book map contrast", () => {
  it.each(["ink", "muted", "live"])("%s text on plate is at least 4.5:1", (fg) => {
    expect(contrastRatio(token(fg), token("plate"))).toBeGreaterThanOrEqual(4.5);
  });

  it.each(["dead", "live"])("%s shapes on plate are at least 3:1", (fg) => {
    expect(contrastRatio(token(fg), token("plate"))).toBeGreaterThanOrEqual(3);
  });
});
