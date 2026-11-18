import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { validateTermPack } from './validateTermPack.js';

// Placeholder strings only. No wording in any other language.
const wordArb = fc.stringMatching(/^[a-z]{1,8}$/);
const phraseArb = (maxWords: number) =>
  fc.array(wordArb, { minLength: 1, maxLength: maxWords }).map((w) => w.join(' '));

type Rec = Record<string, unknown>;

const entryArb = (english: string): fc.Arbitrary<Rec> =>
  fc
    .record({
      status: fc.constantFrom('found', 'not_in_book', 'hold'),
      wording: phraseArb(15),
      checked: fc.boolean(),
      note: fc.option(phraseArb(15), { nil: undefined }),
    })
    .map(({ status, wording, checked, note }) => {
      const e: Rec = { english, status, checked };
      if (status === 'found') e.wording = wording;
      if (note !== undefined) e.note = note;
      return e;
    });

const validPackArb: fc.Arbitrary<Rec> = fc
  .record({
    language: wordArb,
    sourceTitle: phraseArb(5),
    sourceEdition: fc.integer({ min: 1000, max: 9999 }),
    extraLabel: fc.array(wordArb, { maxLength: 5 }),
    terms: fc.uniqueArray(phraseArb(3), { maxLength: 6 }),
  })
  .chain(({ language, sourceTitle, sourceEdition, extraLabel, terms }) =>
    fc.tuple(...terms.map(entryArb)).map((entries) => ({
      language,
      sourceTitle,
      sourceEdition,
      editionLabel: [...extraLabel, String(sourceEdition)].join(' '),
      entries,
    })),
  );

// A fault changes exactly one path of a valid pack. The path it must report is `path`.
type Fault = { path: string; apply: (pack: Rec) => void };

const topFaults: Fault[] = [
  { path: 'language', apply: (p) => { p.language = ''; } },
  { path: 'sourceTitle', apply: (p) => { p.sourceTitle = 42; } },
  { path: 'sourceEdition', apply: (p) => { p.sourceEdition = 12; } },
  { path: 'editionLabel', apply: (p) => { p.editionLabel = ' padded '; } },
];

function entryFaults(i: number): Fault[] {
  const at = (p: Rec) => (p.entries as Rec[])[i];
  return [
    { path: `entries[${i}].english`, apply: (p) => { at(p).english = ''; } },
    { path: `entries[${i}].status`, apply: (p) => { at(p).status = 'bogus'; } },
    { path: `entries[${i}].checked`, apply: (p) => { at(p).checked = 'yes'; } },
  ];
}

const faultedArb = validPackArb.chain((pack) => {
  const count = (pack.entries as Rec[]).length;
  const all: Fault[] = [
    ...topFaults,
    ...Array.from({ length: count }, (_, i) => entryFaults(i)).flat(),
  ];
  return fc
    .uniqueArray(fc.nat({ max: all.length - 1 }), { minLength: 1, maxLength: all.length })
    .map((idx) => ({ pack, faults: idx.map((n) => all[n]) }));
});

describe('validateTermPack', () => {
  // Feature: term-pack, Property 8: A valid pack is accepted and an invalid one reports every fault
  // **Validates: Requirements 5.1, 5.3, 10.8**
  it('accepts every valid pack and leaves it unchanged', () => {
    fc.assert(
      fc.property(validPackArb, (pack) => {
        const before = structuredClone(pack);
        const result = validateTermPack(pack);
        expect(result).toEqual({ ok: true });
        expect(pack).toEqual(before);
      }),
      { numRuns: 200 },
    );
  });

  // Feature: term-pack, Property 8: A valid pack is accepted and an invalid one reports every fault
  // **Validates: Requirements 5.1, 5.3, 10.8**
  it('reports every injected fault path and leaves the input unchanged', () => {
    fc.assert(
      fc.property(faultedArb, ({ pack, faults }) => {
        const bad = structuredClone(pack);
        for (const f of faults) f.apply(bad);
        const before = structuredClone(bad);

        const result = validateTermPack(bad);

        expect(bad).toEqual(before);
        expect(result.ok).toBe(false);
        if (result.ok) return;
        const fields = new Set(result.failures.map((f) => f.field));
        for (const f of faults) expect(fields.has(f.path)).toBe(true);
      }),
      { numRuns: 200 },
    );
  });
});
