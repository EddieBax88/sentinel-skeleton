// Feature: term-pack, Property 17: Unchecked entries never change the result
// Validates: Requirements 7.11, 10.17
import { describe, it, expect } from "vitest";
import * as fc from "fast-check";
import type { TermStatus } from "@sentinel/skeleton-core";
import { checkTerm } from "../../src/tools/checkTerm";
import type { PackPair } from "../../src/sources";
import { assertProperty } from "../support/settings";
import {
  indexOf,
  makeAudit,
  makeEntry,
  makePack,
  makePair,
  PLACEHOLDER_LANGUAGE,
} from "../support/termFixtures";

// Every string below is a Placeholder_String.

type Scenario = "none" | "one-found" | "agreeing-found" | "disagreeing-found" | "found-vs-negative" | "only-negative";

const SCENARIOS: readonly Scenario[] = [
  "none",
  "one-found",
  "agreeing-found",
  "disagreeing-found",
  "found-vs-negative",
  "only-negative",
];

/** The checked packs for the scenario. Each holds the term once, so no pack repeats it. */
function checkedPairs(term: string, scenario: Scenario): PackPair[] {
  const pack = (name: string, status: TermStatus, wording?: string, extra: { label?: string; language?: string } = {}) =>
    makePair(
      name,
      makePack([makeEntry(term, { status, checked: true, ...(wording === undefined ? {} : { wording }) })], {
        ...(extra.label === undefined ? {} : { editionLabel: extra.label }),
        ...(extra.language === undefined ? {} : { language: extra.language }),
      }),
    );
  switch (scenario) {
    case "none":
      return [];
    case "one-found":
      return [pack("c1", "found")];
    case "agreeing-found":
      return [pack("c1", "found"), pack("c2", "found")];
    case "disagreeing-found":
      return [pack("c1", "found"), pack("c2", "found", "placeholder wording two")];
    case "found-vs-negative":
      return [pack("c1", "found"), pack("c2", "not_in_book")];
    case "only-negative":
      return [pack("c1", "hold"), pack("c2", "not_in_book")];
  }
}

const arbStatus = fc.constantFrom<TermStatus>("found", "hold", "not_in_book");
const arbWording = fc.constantFrom("placeholder wording one", "placeholder wording two", "placeholder wording three");

type Extra = {
  readonly status: TermStatus;
  readonly wording: string;
  readonly note: string | undefined;
  readonly sameTerm: boolean;
  readonly alongsideChecked: boolean;
  readonly language: string;
  readonly tag: string;
  readonly position: number;
};

const arbExtra: fc.Arbitrary<Extra> = fc.record({
  status: arbStatus,
  wording: arbWording,
  note: fc.option(fc.constantFrom("placeholder note a", "placeholder note b"), { nil: undefined }),
  sameTerm: fc.boolean(),
  alongsideChecked: fc.boolean(),
  language: fc.constantFrom(PLACEHOLDER_LANGUAGE, "placeholder-lang-b"),
  tag: fc.constantFrom("t1", "t2", "t3"),
  position: fc.nat(20),
});

/** A pack holding an unchecked entry for the term (or another term), with its own audit. */
function uncheckedPair(term: string, extra: Extra, index: number): PackPair {
  const english = extra.sameTerm ? term : `${term} other`;
  const entries = [
    makeEntry(english, {
      status: extra.status,
      checked: false,
      wording: extra.status === "found" ? extra.wording : undefined,
      ...(extra.note === undefined ? {} : { note: extra.note }),
    }),
  ];
  // A checked entry for another term may sit beside the unchecked one.
  if (extra.alongsideChecked) entries.push(makeEntry(`${term} neighbor`, { status: "found", checked: true }));
  const pack = makePack(entries, { language: extra.language });
  return makePair(`u${String(index).padStart(2, "0")}`, pack, makeAudit(pack, extra.tag));
}

function outcome(pairs: readonly PackPair[], term: string): string {
  try {
    return JSON.stringify({ ok: checkTerm(indexOf(pairs), { term }) });
  } catch (cause) {
    const e = cause as Error;
    return JSON.stringify({ error: [e.constructor.name, e.message] });
  }
}

/** Puts each extra pair at its own position in the list. */
function insertAll(base: readonly PackPair[], extras: readonly { pair: PackPair; position: number }[]): PackPair[] {
  const out = [...base];
  for (const { pair, position } of extras) out.splice(position % (out.length + 1), 0, pair);
  return out;
}

describe("Property 17: Unchecked entries never change the result", () => {
  it("adding, removing, or changing unchecked entries and their audit records leaves check_term unchanged", async () => {
    await assertProperty(
      fc.property(
        fc.constantFrom("placeholder term alpha", "placeholder term beta"),
        fc.constantFrom(...SCENARIOS),
        fc.array(arbExtra, { maxLength: 5 }),
        fc.array(arbExtra, { maxLength: 5 }),
        (term, scenario, extrasA, extrasB) => {
          const base = checkedPairs(term, scenario);
          const baseline = outcome(base, term);

          const withA = insertAll(
            base,
            extrasA.map((e, i) => ({ pair: uncheckedPair(term, e, i), position: e.position })),
          );
          // Added.
          expect(outcome(withA, term)).toBe(baseline);

          // Changed: a different set of unchecked entries (other status, wording, audit) in their place.
          const withB = insertAll(
            base,
            extrasB.map((e, i) => ({ pair: uncheckedPair(term, e, i), position: e.position })),
          );
          expect(outcome(withB, term)).toBe(outcome(withA, term));

          // Removed: back to the base again.
          expect(outcome(base, term)).toBe(baseline);
        },
      ),
    );
  });

  it("an unchecked entry cannot create a conflict or a match for a term with no checked entry", () => {
    const unchecked = makePair("u00", makePack([makeEntry("placeholder term alpha", { checked: false })]));
    const result = JSON.parse(outcome([unchecked], "placeholder term alpha")) as Record<string, unknown>;
    expect(result).toEqual(JSON.parse(outcome([], "placeholder term alpha")));
    expect(result).toHaveProperty("ok");
  });
});
