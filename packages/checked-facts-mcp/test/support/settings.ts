import * as fc from "fast-check";

// Shared property settings. Every property runs at least this many cases.
export const MIN_RUNS = 100;
export const numRuns = 100;

/** An optional replay seed, read from the environment. Not set in normal runs. */
function seedFromEnvironment(): number | undefined {
  const raw = process.env.CHECKED_FACTS_SEED;
  if (raw === undefined || raw.trim() === "") return undefined;
  const n = Number(raw);
  return Number.isInteger(n) ? n : undefined;
}

/**
 * Runs a property (sync or async) and, on failure, prints the seed and the
 * shrunk counterexample to the test output before throwing. The run count is
 * never lower than MIN_RUNS.
 */
export async function assertProperty<Ts extends unknown[]>(
  property: fc.IAsyncProperty<Ts> | fc.IProperty<Ts>,
  params: fc.Parameters<Ts> = {},
): Promise<void> {
  const seed = params.seed ?? seedFromEnvironment();
  const details = await fc.check(property as fc.IAsyncProperty<Ts>, {
    ...params,
    ...(seed === undefined ? {} : { seed }),
    numRuns: Math.max(MIN_RUNS, params.numRuns ?? numRuns),
  });
  if (!details.failed) return;

  const counterexample = details.counterexample === null ? "none" : fc.stringify(details.counterexample);
  const reason =
    details.errorInstance instanceof Error ? details.errorInstance.message : String(details.errorInstance ?? "");
  const lines = [
    `property failed after ${details.numRuns} run(s), ${details.numShrinks} shrink(s)`,
    `seed: ${details.seed}`,
    `path: ${details.counterexamplePath ?? "none"}`,
    `shrunk counterexample: ${counterexample}`,
    `reason: ${reason}`,
  ];
  const report = lines.join("\n");
  console.error(report);
  throw new Error(report);
}
