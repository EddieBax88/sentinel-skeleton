import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { lookupTerm } from "./lookupTerm.js";
import type { TermEntry, TermPack } from "./types.js";

const WHITE_SPACE_ENDS = /^\p{White_Space}+|\p{White_Space}+$/gu;

// Placeholder strings only: "placeholder" followed by up to three short words.
const termArb = fc
  .array(fc.stringMatching(/^[a-z]{1,6}$/), { minLength: 0, maxLength: 3 })
  .map((words) => ["placeholder", ...words].join(" "));

// Characters used for insert and substitute: letters, inner space, tab, non-ASCII placeholder letters.
const charArb = fc.constantFrom("a", "z", "q", " ", "\t", "\u00a0", "\u00e9", "\u00f1", "0", "-");

type Edit =
  | { kind: "insert"; index: number; ch: string }
  | { kind: "delete"; index: number }
  | { kind: "substitute"; index: number; ch: string };

const editArb: fc.Arbitrary<Edit> = fc.oneof(
  fc.record({ kind: fc.constant("insert" as const), index: fc.nat(), ch: charArb }),
  fc.record({ kind: fc.constant("delete" as const), index: fc.nat() }),
  fc.record({ kind: fc.constant("substitute" as const), index: fc.nat(), ch: charArb }),
);

/** Apply one edit at an Inner_Character position of the term (never before the first or after the last character for inserts). */
function applyEdit(term: string, edit: Edit): string {
  const chars = Array.from(term);
  const n = chars.length;
  if (edit.kind === "insert") {
    const at = 1 + (edit.index % (n - 1)); // 1..n-1, strictly inside
    chars.splice(at, 0, edit.ch);
  } else if (edit.kind === "delete") {
    chars.splice(edit.index % n, 1);
  } else {
    chars[edit.index % n] = edit.ch;
  }
  return chars.join("");
}

function checkedEntry(english: string, wording: string): TermEntry {
  return { english, status: "found", wording, checked: true };
}

describe("lookupTerm inner changes", () => {
  // Feature: term-pack, Property 4: Inner changes to the term never match
  // **Validates: Requirements 3.4, 3.8, 3.9, 10.4**
  it("returns the No_Wording_Result when one Inner_Character of a Checked_Entry term is inserted, deleted, or substituted", () => {
    fc.assert(
      fc.property(
        termArb,
        fc.array(termArb, { maxLength: 3 }),
        fc.string({ minLength: 1, maxLength: 12 }),
        editArb,
        (target, others, wording, edit) => {
          const english = [...new Set([target, ...others])];
          const pack: TermPack = {
            language: "placeholder lang",
            sourceTitle: "placeholder title",
            sourceEdition: 1111,
            editionLabel: "placeholder 1111 label",
            entries: english.map((e) => checkedEntry(e, wording)),
          };
          const changed = applyEdit(target, edit);
          // The changed term must differ from every term in the pack once the ends are trimmed.
          const trimmed = changed.replace(WHITE_SPACE_ENDS, "");
          fc.pre(!english.includes(trimmed));

          expect(lookupTerm(pack, changed)).toEqual({ found: false });
        },
      ),
      { numRuns: 200 },
    );
  });

  it("matches the unchanged term and rejects a fixed inner edit (example)", () => {
    const pack: TermPack = {
      language: "placeholder lang",
      sourceTitle: "placeholder title",
      sourceEdition: 1111,
      editionLabel: "placeholder 1111 label",
      entries: [checkedEntry("placeholder term alpha", "placeholder wording")],
    };
    expect("wording" in lookupTerm(pack, "placeholder term alpha")).toBe(true);
    expect(lookupTerm(pack, "placeholder  term alpha")).toEqual({ found: false });
    expect(lookupTerm(pack, "placeholder\tterm alpha")).toEqual({ found: false });
    expect(lookupTerm(pack, "placeholder term alphb")).toEqual({ found: false });
  });
});
