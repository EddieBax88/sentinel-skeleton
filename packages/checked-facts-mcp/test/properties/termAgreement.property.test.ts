// Feature: term-pack, Property 14: check_term follows the multi-pack agreement rule
// Validates: the check_term requirements on agreement across packs (group 7 and group 10)
import { describe, it, expect } from "vitest";
import * as fc from "fast-check";
import type { TermEntry, TermStatus } from "@sentinel/skeleton-core";
import { STATUS } from "../../src/contracts/names";
import { notInData } from "../../src/contracts/outputs";
import { AMBIGUOUS_TEXT, AmbiguousMatchError } from "../../src/io/errors";
import type { PackPair } from "../../src/sources";
import { checkTerm } from "../../src/tools/checkTerm";
import { isUsablePair, oracleTerm } from "../support/oracle";
import { assertProperty } from "../support/settings";
import {
  PLACEHOLDER_TERM,
  indexOf,
  makeAudit,
  makeEntry,
  makePack,
  makePair,
} from "../support/termFixtures";

// Every string below is a Placeholder_String.
const OTHER_TERM = "placeholder term beta";
const WORDINGS = ["placeholder wording one", "placeholder wording one", "placeholder wording two"];
const LABELS = ["4001 Placeholder edition", "4001 Placeholder edition", "4001 Placeholder second"];
const LANGUAGES = ["placeholder-lang-a", "placeholder-lang-a", "placeholder-lang-b"];
const TITLES = ["Placeholder source title", "Placeholder other title"];
const PADS = ["", " ", "\t", "\u00a0\u3000"];

type PairSpec = {
  status: TermStatus | "absent";
  checked: boolean;
  wording: string;
  label: string;
  language: string;
  title: string;
  usable: boolean;
  extra: boolean;
};

const arbSpec: fc.Arbitrary<PairSpec> = fc.record({
  status: fc.constantFrom<TermStatus | "absent">("found", "found", "found", "not_in_book", "hold", "absent"),
  checked: fc.constantFrom(true, true, true, false),
  wording: fc.constantFrom(...WORDINGS),
  label: fc.constantFrom(...LABELS),
  language: fc.constantFrom(...LANGUAGES),
  title: fc.constantFrom(...TITLES),
  usable: fc.constantFrom(true, true, false),
  extra: fc.boolean(),
});

/** Builds one fixture pair. An unusable pair has a found entry and an empty audit. */
function buildPair(spec: PairSpec, i: number): PackPair {
  const entries: TermEntry[] = [];
  if (spec.status !== "absent") {
    entries.push(
      makeEntry(PLACEHOLDER_TERM, {
        status: spec.status,
        checked: spec.checked,
        ...(spec.status === "found" ? { wording: spec.wording } : {}),
      }),
    );
  }
  if (spec.extra || !spec.usable) entries.push(makeEntry(OTHER_TERM, { wording: "placeholder wording extra" }));
  const pack = makePack(entries, {
    language: spec.language,
    editionLabel: spec.label,
    sourceTitle: spec.title,
  });
  return makePair(`p${i}`, pack, spec.usable ? makeAudit(pack, `p${i}`) : []);
}

const arbCase = fc.record({
  specs: fc.array(arbSpec, { minLength: 0, maxLength: 4 }),
  before: fc.constantFrom(...PADS),
  after: fc.constantFrom(...PADS),
});

type Outcome = { kind: "result"; value: unknown } | { kind: "ambiguous"; text: string };

function run(pairs: readonly PackPair[], term: string): Outcome {
  try {
    return { kind: "result", value: checkTerm(indexOf(pairs), { term }) };
  } catch (error) {
    if (error instanceof AmbiguousMatchError) return { kind: "ambiguous", text: error.message };
    throw error;
  }
}

describe("Property 14: check_term follows the multi-pack agreement rule", () => {
  it("matches the oracle, leaks nothing in the ambiguous error, and treats non-Usable_Packs as absent", async () => {
    await assertProperty(
      fc.property(arbCase, ({ specs, before, after }) => {
        const pairs = specs.map(buildPair);
        const supplied = `${before}${PLACEHOLDER_TERM}${after}`;
        const expected = oracleTerm(pairs, supplied);
        const actual = run(pairs, supplied);

        if (expected.kind === "notInData") {
          expect(actual).toEqual({ kind: "result", value: notInData({ term: supplied }) });
        } else if (expected.kind === "ambiguous") {
          expect(actual.kind).toBe("ambiguous");
          const text = (actual as { text: string }).text;
          expect(text).toBe(AMBIGUOUS_TEXT);
          // No wording and no Read_At in the error.
          for (const pair of pairs) {
            for (const entry of pair.pack.entries) {
              if (entry.wording !== undefined) expect(text).not.toContain(entry.wording);
            }
            for (const record of pair.audit) expect(text).not.toContain(record.readAt);
          }
        } else {
          expect(actual).toEqual({
            kind: "result",
            value: {
              status: STATUS.found,
              english: expected.english,
              wording: expected.wording,
              editionLabel: expected.editionLabel,
              sources: expected.sources,
            },
          });
        }

        // Non-Usable_Packs behave as absent.
        const usableOnly = pairs.filter(isUsablePair);
        expect(run(pairs, supplied)).toEqual(run(usableOnly, supplied));
      }),
    );
  });

  it("reports a positive entry beside a negative one as ambiguous (example)", () => {
    const found = makePair("a", makePack([makeEntry(PLACEHOLDER_TERM)]));
    const negative = makePair("b", makePack([makeEntry(PLACEHOLDER_TERM, { status: "not_in_book" })]));
    expect(run([found, negative], PLACEHOLDER_TERM)).toEqual({ kind: "ambiguous", text: AMBIGUOUS_TEXT });
  });
});
