// Feature: dead-circuit-check, Property 15: Development and test filter
// **Validates: Requirements 5.4, 5.10**

import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { arbCalculatorEntries } from "../../test/support/arbitraries";
import { filterCalculators, isDraft } from "./filterCalculators";

describe("filterCalculators development and test (Property 15)", () => {
  it("keeps the input length and order, and each draft flag equals isDraft of its Data_Set", () => {
    fc.assert(
      fc.property(arbCalculatorEntries, fc.constantFrom("development", "test"), (entries, mode) => {
        const result = filterCalculators(entries, mode);

        expect(result.length).toBe(entries.length);
        result.forEach((r, i) => {
          expect(r.entry).toBe(entries[i]);
          expect(r.draft).toBe(isDraft(entries[i].dataSet));
        });
      }),
      { numRuns: 100 },
    );
  });
});
