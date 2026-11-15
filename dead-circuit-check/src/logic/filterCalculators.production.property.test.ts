// Feature: dead-circuit-check, Property 14: Production filter
// **Validates: Requirements 5.1, 5.3, 5.6, 5.9**

import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { arbCalculatorEntries } from "../../test/support/arbitraries";
import { filterCalculators, isDraft } from "./filterCalculators";

describe("filterCalculators production (Property 14)", () => {
  it("returns an ordered subsequence with no Draft, keeps every non-Draft, leaves input unchanged, and is idempotent", () => {
    fc.assert(
      fc.property(arbCalculatorEntries, (entries) => {
        const before = entries.slice();
        const snapshot = JSON.stringify(entries.map((e) => e.dataSet));

        const result = filterCalculators(entries, "production");

        // No Draft entry, and every flag agrees with the predicate.
        expect(result.every((r) => r.draft === false && !isDraft(r.entry.dataSet))).toBe(true);

        // Contains every non-Draft entry, in input order (subsequence).
        const expected = entries.filter((e) => !isDraft(e.dataSet));
        expect(result.map((r) => r.entry)).toEqual(expected);
        result.forEach((r, i) => expect(r.entry).toBe(expected[i]));

        // Input unchanged.
        expect(entries.length).toBe(before.length);
        entries.forEach((e, i) => expect(e).toBe(before[i]));
        expect(JSON.stringify(entries.map((e) => e.dataSet))).toBe(snapshot);

        // Idempotent: filtering its own result returns the same result.
        const again = filterCalculators(
          result.map((r) => r.entry),
          "production",
        );
        expect(again).toEqual(result);
      }),
      { numRuns: 100 },
    );
  });
});
