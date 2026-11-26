import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const here = path.dirname(fileURLToPath(import.meta.url));
const readJson = (p: string) => JSON.parse(readFileSync(p, "utf8"));
const pkg = readJson(path.join(here, "..", "package.json"));
const rung = readJson(path.join(here, "..", "..", "trail-rung", "package.json"));

describe("BM-D2: package facts", () => {
  it("is the private module @sentinel/book-map 0.1.0, exported from its source", () => {
    expect(pkg.name).toBe("@sentinel/book-map");
    expect(pkg.version).toBe("0.1.0");
    expect(pkg.private).toBe(true);
    expect(pkg.type).toBe("module");
    expect(pkg.exports).toEqual({ ".": "./src/index.ts" });
  });

  it("has React as a peer at the rung package's version and no runtime dependency", () => {
    expect(pkg.peerDependencies).toEqual({ react: "19.3.1" });
    expect(pkg.peerDependencies.react).toBe(rung.peerDependencies.react);
    expect(pkg.dependencies).toBeUndefined();
  });

  it("uses only dev packages the rung package already pins, at the same versions", () => {
    for (const [name, version] of Object.entries(pkg.devDependencies as Record<string, string>)) {
      expect(rung.devDependencies[name], name).toBe(version);
    }
  });

  it("has the same kind of checks, and verify runs the other three", () => {
    expect(pkg.scripts).toEqual({
      typecheck: "tsc -p tsconfig.json --noEmit",
      "check:boundary": "node scripts/check-boundary.mjs",
      test: "vitest --run",
      verify: "npm run typecheck && npm run check:boundary && npm run test",
    });
  });
});
