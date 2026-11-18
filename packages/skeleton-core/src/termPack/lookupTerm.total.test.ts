import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { lookupTerm } from './lookupTerm.js';
import type { TermEntry, TermPack } from './types.js';

// Placeholder strings only. No wording in any other language.
const textArb = fc.string({ maxLength: 12 });

const entryArb: fc.Arbitrary<TermEntry> = fc.record(
  {
    english: textArb,
    status: fc.constantFrom('found', 'not_in_book', 'hold') as fc.Arbitrary<TermEntry['status']>,
    wording: textArb,
    checked: fc.boolean(),
    note: textArb,
  },
  { requiredKeys: ['english', 'status', 'checked'] },
);

const packArb: fc.Arbitrary<TermPack> = fc.record({
  language: textArb,
  sourceTitle: textArb,
  sourceEdition: fc.integer({ min: 1000, max: 9999 }),
  editionLabel: textArb,
  entries: fc.array(entryArb, { maxLength: 6 }),
});

const nonTextArb: fc.Arbitrary<unknown> = fc.oneof(
  fc.constant(undefined),
  fc.constant(null),
  fc.integer(),
  fc.double(),
  fc.boolean(),
  fc.bigInt(),
  fc.array(fc.string(), { maxLength: 3 }),
  fc.object({ maxDepth: 2 }),
  fc.constant(Symbol('placeholder')),
  fc.constant(() => 'placeholder'),
);

const anyTermArb: fc.Arbitrary<unknown> = fc.oneof(textArb, nonTextArb);

describe('lookupTerm total, pure, non-mutating', () => {
  // Feature: term-pack, Property 6: lookupTerm is total, pure, and non-mutating
  // **Validates: Requirements 3.10, 3.12, 3.13, 3.14**
  it('never throws, repeats equal, and leaves the pack unchanged', () => {
    fc.assert(
      fc.property(packArb, anyTermArb, (pack, term) => {
        const copy = structuredClone(pack);
        const first = lookupTerm(pack, term);
        const second = lookupTerm(pack, term);
        expect(second).toEqual(first);
        expect(pack).toEqual(copy);
        if (typeof term !== 'string') {
          expect(first).toEqual({ found: false });
        }
      }),
      { numRuns: 200 },
    );
  });

  // Feature: term-pack, Property 6: lookupTerm is total, pure, and non-mutating
  // **Validates: Requirements 3.10, 3.14**
  it('returns the No_Wording_Result for every non-text term', () => {
    fc.assert(
      fc.property(packArb, nonTextArb, (pack, term) => {
        expect(() => lookupTerm(pack, term)).not.toThrow();
        expect(lookupTerm(pack, term)).toEqual({ found: false });
      }),
      { numRuns: 100 },
    );
  });
});
