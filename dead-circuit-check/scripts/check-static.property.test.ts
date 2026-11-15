// Property test for scripts/check-static.mjs against generated temporary source trees.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import * as fc from "fast-check";
import { describe, it } from "vitest";
import { checkStatic } from "./check-static.mjs";

// Feature: dead-circuit-check, Property 30: Static check flags exactly the forbidden patterns
// **Validates: Requirements 1.4, 1.9, 1.10**

const NETWORK_WORDS = ["fetch", "XMLHttpRequest", "WebSocket", "sendBeacon"];
// Names that contain a forbidden word without matching it as a whole word.
const DECOY_WORDS = ["prefetch", "fetch_data", "fetcher", "WebSocketLike", "sendBeaconLater"];
const FILLER = ["alpha", "beta", "gamma", "value", "total", "sizeLimit", "boxFill"];

// Specifiers that are safe in any file.
const SAFE_SPECS = ["react", "./local", "../logic/fill", "@sentinel/skeleton-core"];
const DEEP_SPECS = ["@sentinel/skeleton-core/internal/engine", "../../packages/skeleton-core/src/x"];
const TEST_SPECS = ["../test/helpers", "./fixtures/data"];
const FAST_SPECS = ["fast-check", "fast-check/lib/x"];

const specKind = fc.oneof(
  fc.constantFrom(...SAFE_SPECS).map((s) => ({ spec: s, deep: false, test: false, fast: false })),
  fc.constantFrom(...DEEP_SPECS).map((s) => ({ spec: s, deep: true, test: false, fast: false })),
  fc.constantFrom(...TEST_SPECS).map((s) => ({ spec: s, deep: false, test: true, fast: false })),
  fc.constantFrom(...FAST_SPECS).map((s) => ({ spec: s, deep: false, test: false, fast: true })),
);

const networkLine = fc
  .tuple(fc.constantFrom(...NETWORK_WORDS), fc.boolean())
  .map(([w, comment]) => (comment ? `// note: ${w} is here` : `const x = ${w}(1);`));
const decoyLine = fc.constantFrom(...DECOY_WORDS).map((w) => `const ${w} = 1;`);
const fillerLine = fc.constantFrom(...FILLER).map((w) => `export const ${w} = 1;`);

const sourceArb = fc.record({
  isTest: fc.boolean(),
  lines: fc.array(
    fc.oneof(
      networkLine.map((text) => ({ text, network: true, spec: null })),
      decoyLine.map((text) => ({ text, network: false, spec: null })),
      fillerLine.map((text) => ({ text, network: false, spec: null })),
      specKind.map((k) => ({ text: `import x from '${k.spec}';`, network: false, spec: k })),
    ),
    { maxLength: 8 },
  ),
});

describe("Property 30: static check flags exactly the forbidden patterns", () => {
  it("reports each rule if and only if its forbidden pattern is present", () => {
    fc.assert(
      fc.property(sourceArb, ({ isTest, lines }) => {
        const root = mkdtempSync(path.join(tmpdir(), "dcc-static-"));
        try {
          const file = path.join(root, "src", isTest ? "sample.test.ts" : "sample.ts");
          mkdirSync(path.dirname(file), { recursive: true });
          writeFileSync(file, lines.map((l) => l.text).join("\n") + "\n");

          const specs = lines.flatMap((l) => (l.spec ? [l.spec] : []));
          const expected: string[] = [];
          if (lines.some((l) => l.network)) expected.push("network-call");
          if (specs.some((s) => s.deep)) expected.push("deep-core-import");
          if (!isTest) {
            if (specs.some((s) => s.test)) expected.push("test-import");
            if (specs.some((s) => s.fast)) expected.push("fast-check-import");
          }

          const results = checkStatic(root) as { file: string; rules: string[] }[];
          if (expected.length === 0) return results.length === 0;
          return (
            results.length === 1 &&
            results[0].file === file &&
            [...results[0].rules].sort().join(",") === [...expected].sort().join(",")
          );
        } finally {
          rmSync(root, { recursive: true, force: true });
        }
      }),
      { numRuns: 100 },
    );
  });
});
