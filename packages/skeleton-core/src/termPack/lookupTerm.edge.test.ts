import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { lookupTerm } from './lookupTerm.js';
import type { TermPack } from './types.js';

// Placeholder strings only. No wording in any other language.
const WHITE_SPACE_CHARS = [
  '\u0009', '\u000A', '\u000B', '\u000C', '\u000D', '\u0020', '\u0085', '\u00A0',
  '\u1680', '\u2000', '\u2001', '\u2002', '\u2003', '\u2004', '\u2005', '\u2006',
  '\u2007', '\u2008', '\u2009', '\u200A', '\u2028', '\u2029', '\u202F', '\u205F',
  '\u3000',
];

const spaceArb = fc
  .array(fc.constantFrom(...WHITE_SPACE_CHARS), { minLength: 0, maxLength: 6 })
  .map((a) => a.join(''));

// Term with no White_Space at either end (inner spaces allowed).
const termArb = fc
  .tuple(
    fc.stringMatching(/^[a-z0-9]$/),
    fc.stringMatching(/^[a-z0-9 ]{0,10}$/),
    fc.stringMatching(/^[a-z0-9]$/),
  )
  .map(([a, b, c]) => a + b + c);

describe('lookupTerm edge cases', () => {
  // Feature: term-pack, Property 5: White space at the ends of the term is ignored
  // **Validates: Requirements 3.8, 10.5**
  it('returns the same Wording_Result when White_Space surrounds the term', () => {
    fc.assert(
      fc.property(
        termArb,
        fc.string({ minLength: 1, maxLength: 20 }),
        fc.string({ minLength: 1, maxLength: 10 }),
        spaceArb,
        spaceArb,
        (term, wording, editionLabel, lead, trail) => {
          const pack: TermPack = {
            language: 'xx',
            sourceTitle: 'placeholder',
            sourceEdition: 2000,
            editionLabel,
            entries: [{ english: term, status: 'found', wording, checked: true }],
          };
          const expected = lookupTerm(pack, term);
          expect(expected).toEqual({ english: term, wording, editionLabel });
          expect(lookupTerm(pack, lead + term + trail)).toEqual(expected);
        },
      ),
      { numRuns: 100 },
    );
  });
});
