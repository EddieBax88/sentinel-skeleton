import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { lookupTerm } from './lookupTerm.js';
import type { TermEntry, TermPack, TermStatus } from './types.js';

// Placeholder strings only. No wording in any other language.
const termArb = fc.stringMatching(/^[a-z0-9]{1,12}$/).map((s) => `term-${s}`);
const wordingArb = fc.stringMatching(/^[a-z0-9]{1,12}$/).map((s) => `wording-${s}`);
const statusArb: fc.Arbitrary<TermStatus> = fc.constantFrom('found', 'not_in_book', 'hold');

type Scenario = { pack: TermPack; term: string };

const packFrom = (
  entries: readonly TermEntry[],
  language: string,
  editionLabel: string,
): TermPack => ({
  language,
  sourceTitle: 'title-placeholder',
  sourceEdition: 2000,
  editionLabel,
  entries,
});

// Entries for other terms, which never match the queried term.
const noiseArb = (term: string): fc.Arbitrary<TermEntry[]> =>
  fc.array(
    fc.record({
      english: termArb.filter((t) => t !== term),
      status: statusArb,
      wording: wordingArb,
      checked: fc.boolean(),
    }),
    { maxLength: 4 },
  );

// Entries for the queried term that can never qualify on their own.
const unchecked = (term: string): fc.Arbitrary<TermEntry> =>
  fc.record(
    {
      english: fc.constant(term),
      status: statusArb,
      wording: wordingArb,
      checked: fc.constant(false),
    },
    { requiredKeys: ['english', 'status', 'checked'] },
  );

const negativeChecked = (term: string): fc.Arbitrary<TermEntry> =>
  fc.record({
    english: fc.constant(term),
    status: fc.constantFrom<TermStatus>('hold', 'not_in_book'),
    wording: wordingArb,
    checked: fc.constant(true),
  });

const foundChecked = (term: string): fc.Arbitrary<TermEntry> =>
  fc.record({
    english: fc.constant(term),
    status: fc.constant<TermStatus>('found'),
    wording: wordingArb,
    checked: fc.constant(true),
  });

const scenarioArb: fc.Arbitrary<Scenario> = termArb.chain((term) =>
  fc
    .tuple(
      fc.oneof(
        fc.array(unchecked(term), { minLength: 1, maxLength: 3 }),
        fc.array(negativeChecked(term), { minLength: 1, maxLength: 3 }),
        fc.array(foundChecked(term), { minLength: 2, maxLength: 4 }),
        // Mixed: every kind together, still no single qualifying entry.
        fc
          .tuple(
            fc.array(unchecked(term), { maxLength: 2 }),
            fc.array(negativeChecked(term), { maxLength: 2 }),
            fc.array(foundChecked(term), { minLength: 2, maxLength: 3 }),
          )
          .map(([a, b, c]) => [...a, ...b, ...c]),
      ),
      noiseArb(term),
      fc.string({ maxLength: 8 }),
      fc.string({ maxLength: 8 }),
    )
    .map(([own, noise, language, label]) => ({
      term,
      pack: packFrom([...noise, ...own], language, label),
    })),
);

describe('lookupTerm: non-qualifying entries', () => {
  // Feature: term-pack, Property 3: Non-qualifying entries never yield wording
  // **Validates: Requirements 3.4, 3.5, 3.6, 3.7, 10.2, 10.3**
  it('returns the No_Wording_Result for unchecked, hold, not_in_book, and duplicate checked entries', () => {
    fc.assert(
      fc.property(scenarioArb, ({ pack, term }) => {
        const result = lookupTerm(pack, term);
        expect(result).toEqual({ found: false });
        expect('english' in result).toBe(false);
        expect('wording' in result).toBe(false);
        expect('editionLabel' in result).toBe(false);
      }),
      { numRuns: 100 },
    );
  });

  it('yields no wording for a hold entry that has wording and a true flag', () => {
    const pack = packFrom(
      [{ english: 'term-a', status: 'hold', wording: 'wording-a', checked: true }],
      'xx',
      'label-a',
    );
    expect(lookupTerm(pack, 'term-a')).toEqual({ found: false });
  });

  it('yields no wording when two checked found entries share a term', () => {
    const entry: TermEntry = {
      english: 'term-a',
      status: 'found',
      wording: 'wording-a',
      checked: true,
    };
    expect(lookupTerm(packFrom([entry, { ...entry }], 'xx', 'label-a'), 'term-a')).toEqual({
      found: false,
    });
  });
});
