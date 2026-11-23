// Property P05: the Trail_Contacts equal the Trail_Rows in number, order, label, pick, and state.
// Validates: Requirements 1.2, 11.6
import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { NUM_RUNS, inputArb } from "../../test/support/rungArbitraries";
import { buildRungModel } from "./rungModel";

describe("P05 trail contacts", () => {
  it("match the rows: count, order, level name or Keyword, value, Closed", () => {
    fc.assert(
      fc.property(inputArb, (c) => {
        const trail = buildRungModel(c).contacts.filter((k) => k.kind === "trail");
        expect(trail).toHaveLength(c.rows.length);
        c.rows.forEach((row, i) => {
          const name = row.kind === "keyword" ? "Keyword" : row.level.charAt(0).toUpperCase() + row.level.slice(1);
          expect(trail[i]).toMatchObject({ label: name, pick: row.answer, state: "closed" });
        });
        expect(trail[0]?.label).toBe("Keyword");
      }),
      { numRuns: NUM_RUNS },
    );
  });

  it("puts the trail contacts before the check contacts", () => {
    fc.assert(
      fc.property(inputArb, (c) => {
        const kinds = buildRungModel(c).contacts.map((k) => k.kind);
        const firstCheck = kinds.indexOf("check");
        expect(kinds.slice(0, firstCheck).every((k) => k === "trail")).toBe(true);
        expect(kinds.slice(firstCheck).every((k) => k === "check")).toBe(true);
      }),
      { numRuns: NUM_RUNS },
    );
  });
});
