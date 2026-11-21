// Feature: dropped-input-key, Property P3: the three known seeds stay fixed regression cases
// Validates: bugfix items 2.1, 2.2, 2.9, 2.10, 3.2
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import * as fc from "fast-check";
import { arbCalcId, arbInvalidFields } from "../support/arbitraries";
import { realData } from "../support/oracle";
import { assertProperty } from "../support/settings";

const data = realData();
const OWN_KEY = "__proto__";
const packageRoot = fileURLToPath(new URL("../..", import.meta.url));
const vitestBin = createRequire(import.meta.url).resolve("vitest/vitest.mjs");

const CHILD_LIMIT_MS = 90_000;
const TEST_LIMIT_MS = 120_000;

type ChildRun = { code: number | null; killed: boolean; output: string };

/**
 * Runs `vitest --run <file>` as a child process with a fixed seed. The child never
 * blocks this worker: it is started with spawn, its output is collected, and a timer
 * kills it when the limit passes. The timer is cleared when the child exits.
 */
function runChild(file: string, seed: number): Promise<ChildRun> {
  return new Promise<ChildRun>((resolve, reject) => {
    const env: Record<string, string | undefined> = { ...process.env, CHECKED_FACTS_SEED: String(seed) };
    for (const key of Object.keys(env)) if (key.startsWith("VITEST")) delete env[key];
    const child = spawn(process.execPath, [vitestBin, "--run", file], {
      cwd: packageRoot,
      env,
      stdio: ["ignore", "pipe", "pipe"],
    });
    let output = "";
    let killed = false;
    child.stdout?.on("data", (chunk: Buffer) => {
      output += chunk.toString("utf8");
    });
    child.stderr?.on("data", (chunk: Buffer) => {
      output += chunk.toString("utf8");
    });
    const timer = setTimeout(() => {
      killed = true;
      child.kill("SIGKILL");
    }, CHILD_LIMIT_MS);
    child.once("error", (cause) => {
      clearTimeout(timer);
      reject(cause);
    });
    child.once("exit", (code) => {
      clearTimeout(timer);
      resolve({ code, killed, output });
    });
  });
}

async function expectChildPasses(file: string, seed: number): Promise<void> {
  const run = await runChild(file, seed);
  if (run.code !== 0 || run.killed) {
    console.error(`child run of ${file} with seed ${seed} ended with code ${run.code}${run.killed ? " (killed after the limit)" : ""}\n${run.output}`);
  }
  expect(run.killed, `the child run took longer than ${CHILD_LIMIT_MS} ms`).toBe(false);
  expect(run.code).toBe(0);
}

// The same composition as the pass-through property: a calculator id chained to invalid fields.
const arbInvalidCase = arbCalcId(data).chain((calcId) => arbInvalidFields(calcId, data).map((fields) => ({ calcId, fields })));

describe("P3: the known seeds", () => {
  it("T16 P3: seed `112279053` on the pass-through property", async () => {
    await expectChildPasses("test/properties/calculatorPassThrough.property.test.ts", 112279053);
  }, TEST_LIMIT_MS);

  it("T17 P3: seed `-1831620152` on the pass-through property", async () => {
    await expectChildPasses("test/properties/calculatorPassThrough.property.test.ts", -1831620152);
  }, TEST_LIMIT_MS);

  it("T18 P3: seed `-527119254` on the invalid-input property", async () => {
    await expectChildPasses("test/properties/invalidInput.property.test.ts", -527119254);
  }, TEST_LIMIT_MS);

  it("T19 The invalid-fields generator emits no own `__proto__` key for the two seeds", async () => {
    for (const seed of [112279053, -1831620152]) {
      const details = await fc.check(
        fc.asyncProperty(arbInvalidCase, async (args) => {
          expect(Object.hasOwn(args.fields, OWN_KEY)).toBe(false);
        }),
        { seed, numRuns: 100 },
      );
      const counterexample = details.failed && details.counterexample !== null ? fc.stringify(details.counterexample) : "none";
      expect(details.failed, `seed ${seed} produced an own __proto__ key: ${counterexample}`).toBe(false);
    }
  });

  it("T20 The invalid-fields generator emits no own `__proto__` key for random seeds", async () => {
    await assertProperty(
      fc.asyncProperty(arbInvalidCase, async (args) => {
        expect(Object.hasOwn(args.fields, OWN_KEY)).toBe(false);
      }),
      { numRuns: 200 },
    );
  });
});
