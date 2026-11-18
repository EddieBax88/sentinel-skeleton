// Feature: term-pack, Property 16: check_term is deterministic
// Validates: Requirements 7.15
import { describe, it } from "vitest";
import * as fc from "fast-check";
import { checkTerm } from "../../src/tools/checkTerm";
import { assertProperty } from "../support/settings";
import { indexOf, makeEntry, makePack, makePair } from "../support/termFixtures";

// Placeholder_Strings only.
const arbWord = fc.stringMatching(/^placeholder term [a-z]{1,6}$/);
const arbStatus = fc.constantFrom("found", "not_in_book", "hold") as fc.Arbitrary<
  "found" | "not_in_book" | "hold"
>;
const arbEntry = fc.record({ english: arbWord, status: arbStatus, checked: fc.boolean() });
const arbEntries = (maxLength: number) =>
  fc.uniqueArray(arbEntry, { maxLength, selector: (e) => e.english });
const arbPadding = fc.constantFrom("", " ", "\t", "  \n");

function run(index: ReturnType<typeof indexOf>, term: string): string {
  try {
    return `ok:${JSON.stringify(checkTerm(index, { term }))}`;
  } catch (error) {
    return `error:${error instanceof Error ? error.constructor.name : "unknown"}:${String(
      error instanceof Error ? error.message : error,
    )}`;
  }
}

describe("Property 16: check_term is deterministic", () => {
  it("returns byte-identical output on repeated calls with the same term and unchanged data", async () => {
    await assertProperty(
      fc.property(
        arbEntries(6),
        arbEntries(4),
        arbWord,
        arbPadding,
        arbPadding,
        fc.nat(),
        (entriesA, entriesB, absent, left, right, pick) => {
          const all = [...entriesA, ...entriesB];
          const packA = makePack(entriesA.map((e) => makeEntry(e.english, { status: e.status, checked: e.checked })));
          const packB = makePack(entriesB.map((e) => makeEntry(e.english, { status: e.status, checked: e.checked })));
          const index = indexOf([makePair("a", packA), makePair("b", packB)]);
          const base = all.length > 0 && pick % 3 !== 0 ? all[pick % all.length]!.english : absent;
          const term = `${left}${base}${right}`;

          const first = run(index, term);
          const second = run(index, term);
          const third = run(index, term);
          return first === second && second === third;
        },
      ),
    );
  });
});
