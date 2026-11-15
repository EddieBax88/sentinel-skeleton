// App-owned invariant runner. Calls each plugin.invariants[i].check on plugin.calculate output.
// The Core keeps its own runner in a test-utils entry point; this one stays in the app.

import * as fc from "fast-check";
import type { CalcPluginDef, Invariant, InvariantReport } from "@sentinel/skeleton-core";

export type RunOptions = { numRuns?: number; seed?: number };

/**
 * Runs every invariant against the input arbitrary. `arbitraries` is one arbitrary for all
 * invariants, or a record keyed by invariant id. Never throws: a failing check, a throwing check,
 * or a throwing `calculate` is reported as `fail` with a non-empty counterexample.
 */
export function runInvariants<I, O>(
  plugin: CalcPluginDef<I, O>,
  arbitraries: fc.Arbitrary<I> | Readonly<Record<string, fc.Arbitrary<I>>>,
  options: RunOptions = {},
): InvariantReport[] {
  const numRuns = options.numRuns ?? 100;
  const isArbitrary = (a: unknown): a is fc.Arbitrary<I> =>
    typeof (a as { generate?: unknown }).generate === "function";

  return plugin.invariants.map((inv: Invariant<I, O>): InvariantReport => {
    const arb = isArbitrary(arbitraries) ? arbitraries : arbitraries[inv.id];
    if (!arb) {
      return {
        invariantId: inv.id,
        status: "fail",
        counterexample: `No arbitrary supplied for invariant "${inv.id}"`,
      };
    }
    try {
      const result = fc.check(
        fc.property(arb, (input: I) => inv.check(input, plugin.calculate(input))),
        { numRuns, ...(options.seed !== undefined ? { seed: options.seed } : {}) },
      );
      if (!result.failed) return { invariantId: inv.id, status: "pass", counterexample: null };
      const shown = fc.stringify(result.counterexample?.[0]);
      const reason = result.errorInstance ? ` (${String(result.errorInstance)})` : "";
      return { invariantId: inv.id, status: "fail", counterexample: `${shown}${reason}` };
    } catch (err) {
      return { invariantId: inv.id, status: "fail", counterexample: String(err) };
    }
  });
}
