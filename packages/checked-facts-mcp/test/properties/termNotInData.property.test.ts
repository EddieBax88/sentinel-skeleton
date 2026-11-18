// Feature: term-pack, Property 15: Absent, unchecked, and negative-only terms give the same not-in-data result
// Validates: Requirements 7.7, 7.8, 10.15
import { describe, expect, it } from "vitest";
import * as fc from "fast-check";
import { notInData } from "../../src/contracts/outputs";
import { checkTerm } from "../../src/tools/checkTerm";
import { arbPadding } from "../support/arbitraries";
import { assertProperty } from "../support/settings";
import { indexOf, makeEntry, makePack, makePair } from "../support/termFixtures";

// Placeholder_Strings only. Core terms are lower-case letters and digits with a fixed prefix.
const arbCore = fc.stringMatching(/^[a-z0-9]{1,12}$/).map((s) => `placeholder-term-${s}`);

type Scenario = "absent" | "unchecked-found" | "unchecked-negative" | "checked-negative";

const arbScenario = fc.constantFrom<Scenario>("absent", "unchecked-found", "unchecked-negative", "checked-negative");
const arbNegative = fc.constantFrom("not_in_book" as const, "hold" as const);

function entryFor(scenario: Scenario, core: string, negative: "not_in_book" | "hold") {
  switch (scenario) {
    case "absent":
      return makeEntry(`${core}-other`);
    case "unchecked-found":
      return makeEntry(core, { status: "found", checked: false });
    case "unchecked-negative":
      return makeEntry(core, { status: negative, checked: false });
    case "checked-negative":
      return makeEntry(core, { status: negative, checked: true });
  }
}

describe("Property 15: Absent, unchecked, and negative-only terms give the same not-in-data result", () => {
  it("returns the fixed result with the untrimmed term echoed and no stored field", async () => {
    await assertProperty(
      fc.property(arbCore, arbPadding(), arbPadding(), arbScenario, arbNegative, (core, left, right, scenario, neg) => {
        const supplied = `${left}${core}${right}`;
        const index = indexOf([makePair("a", makePack([entryFor(scenario, core, neg)]))]);
        const result = checkTerm(index, { term: supplied });

        expect(result).toStrictEqual(notInData({ term: supplied }));
        expect(Object.keys(result).sort()).toEqual(["input", "status"]);
        if (result.status !== "not_in_checked_data") throw new Error("expected the not-in-data result");
        expect(Object.keys(result.input)).toEqual(["term"]);

        // Differs from the absent-term result only in the echoed term.
        const absent = checkTerm(indexOf([]), { term: supplied });
        expect(result).toStrictEqual(absent);
        const other = checkTerm(indexOf([]), { term: `${supplied}x` });
        expect({ ...result, input: null }).toStrictEqual({ ...other, input: null });
      }),
    );
  });

  it("gives not-in-data for an unchecked found entry with a padded term", () => {
    const index = indexOf([makePair("a", makePack([makeEntry("placeholder term alpha", { checked: false })]))]);
    expect(checkTerm(index, { term: "  placeholder term alpha " })).toStrictEqual(
      notInData({ term: "  placeholder term alpha " }),
    );
  });
});
