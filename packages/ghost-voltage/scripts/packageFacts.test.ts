import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

// Fictional strings and names only.
const HERE = path.dirname(fileURLToPath(import.meta.url));
const read = (file: string) => JSON.parse(readFileSync(file, "utf8"));
const pkg = read(path.join(HERE, "..", "package.json"));
const rung = read(path.join(HERE, "..", "..", "trail-rung", "package.json"));

describe("GV-8: package facts", () => {
  it("names the package and its entry", () => {
    expect(pkg.name).toBe("@sentinel/ghost-voltage");
    expect(pkg.version).toBe("0.1.0");
    expect(pkg.private).toBe(true);
    expect(pkg.type).toBe("module");
    expect(pkg.exports).toEqual({ ".": "./src/index.ts" });
  });

  it("asks only for the same react as the rung, and has no dependencies field", () => {
    expect(pkg.peerDependencies).toEqual({ react: "19.3.1" });
    expect(pkg.peerDependencies).toEqual(rung.peerDependencies);
    expect(pkg.dependencies).toBeUndefined();
  });

  it("pins each dev package at the rung's version", () => {
    expect(Object.keys(pkg.devDependencies)).toHaveLength(13);
    for (const [name, version] of Object.entries(pkg.devDependencies)) {
      expect(version).toBe(rung.devDependencies[name]);
    }
  });

  it("has the four scripts", () => {
    expect(pkg.scripts).toEqual({
      typecheck: "tsc -p tsconfig.json --noEmit",
      "check:boundary": "node scripts/check-boundary.mjs",
      test: "vitest --run",
      verify: "npm run typecheck && npm run check:boundary && npm run test",
    });
  });
});
