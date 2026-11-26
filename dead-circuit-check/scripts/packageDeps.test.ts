// @vitest-environment node
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

// Validates: Requirement 4.13 (D27)
const read = (rel: string): string =>
  readFileSync(fileURLToPath(new URL(rel, import.meta.url)), "utf8");

const pkg = JSON.parse(read("../package.json")) as {
  dependencies: Record<string, string>;
  scripts: Record<string, string>;
};

describe("dead-circuit-check dependencies and wiring", () => {
  it("lists the rung package and the two fonts at exact versions", () => {
    expect(pkg.dependencies["@sentinel/trail-rung"]).toBe("0.1.0");
    expect(pkg.dependencies["@sentinel/book-map"]).toBe("0.1.0");
    expect(pkg.dependencies["@fontsource/barlow-condensed"]).toBe("5.3.0");
    expect(pkg.dependencies["@fontsource/ibm-plex-mono"]).toBe("5.3.0");
  });

  it("runs the font check in verify", () => {
    expect(pkg.scripts["check:fonts"]).toBe("node scripts/check-fonts.mjs");
    expect(pkg.scripts.verify).toContain("npm run check:fonts");
  });

  it("names the alias in vite.config.ts and tsconfig.json", () => {
    const vite = read("../vite.config.ts");
    expect(vite).toContain('"@sentinel/trail-rung"');
    expect(vite).toContain("../packages/trail-rung/src/index.ts");
    expect(vite).toMatch(/dedupe:\s*\[\s*"react",\s*"react-dom"\s*\]/);
    const ts = read("../tsconfig.json");
    expect(ts).toContain('"@sentinel/trail-rung": ["../packages/trail-rung/src/index.ts"]');
    expect(vite).toContain("../packages/book-map/src/index.ts");
    expect(ts).toContain('"@sentinel/book-map": ["../packages/book-map/src/index.ts"]');
  });
});
