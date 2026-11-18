import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { countWords } from './words.js';
import { validateTermPack } from './validateTermPack.js';

// Placeholder strings only. Letters are accented Latin letters, no real wording.
const ASCII_LETTERS = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const;
const ACCENTED_LETTERS = ['á', 'é', 'í', 'ó', 'ú', 'ñ', 'ü', 'ç'] as const;

// Mixed Unicode White_Space separators.
const SEPARATORS = [
  ' ', '\t', '\n', '\v', '\f', '\r', '\u0085', '\u00A0', '\u1680', '\u2000',
  '\u2003', '\u2009', '\u200A', '\u2028', '\u2029', '\u202F', '\u205F', '\u3000',
];

const separatorArb = fc
  .array(fc.constantFrom(...SEPARATORS), { minLength: 1, maxLength: 3 })
  .map((a) => a.join(''));

const wordArb = fc.array(fc.integer({ min: 0, max: 7 }), { minLength: 1, maxLength: 5 });

function build(
  words: number[][],
  seps: string[],
  letters: readonly string[],
): string {
  let out = '';
  words.forEach((w, i) => {
    if (i > 0) out += seps[(i - 1) % seps.length];
    out += w.map((k) => letters[k]).join('');
  });
  return out;
}

const textPartsArb = (min: number, max: number) =>
  fc.record({
    words: fc.array(wordArb, { minLength: min, maxLength: max }),
    seps: fc.array(separatorArb, { minLength: 1, maxLength: 20 }),
  });

function packWith(wording: string, note: string, label = 'Edition 2000') {
  return {
    language: 'xx',
    sourceTitle: 'Title',
    sourceEdition: 2000,
    editionLabel: label,
    entries: [{ english: 'term', status: 'found', wording, checked: true, note }],
  };
}

function failedFields(input: unknown): string[] {
  const r = validateTermPack(input);
  return r.ok ? [] : r.failures.map((f) => f.field);
}

describe('word counts and letter script', () => {
  // Feature: term-pack, Property 12: Word counts do not depend on letter script
  // **Validates: Requirements 5.21, 10.12, 11.14**
  it('countWords gives the same count for accented and ASCII letters', () => {
    fc.assert(
      fc.property(textPartsArb(1, 30), ({ words, seps }) => {
        const accented = build(words, seps, ACCENTED_LETTERS);
        const ascii = build(words, seps, ASCII_LETTERS);
        expect(countWords(accented)).toBe(words.length);
        expect(countWords(accented)).toBe(countWords(ascii));
      }),
      { numRuns: 100 },
    );
  });

  // Feature: term-pack, Property 12: Word counts do not depend on letter script
  // **Validates: Requirements 5.21, 10.12, 11.14**
  it('validateTermPack applies the 15/16-Word limit the same for both scripts', () => {
    fc.assert(
      fc.property(textPartsArb(14, 17), ({ words, seps }) => {
        const accented = build(words, seps, ACCENTED_LETTERS);
        const ascii = build(words, seps, ASCII_LETTERS);
        const tooLong = words.length > 15;
        for (const text of [accented, ascii]) {
          const fields = failedFields(packWith(text, text));
          expect(fields.includes('entries[0].wording')).toBe(tooLong);
          expect(fields.includes('entries[0].note')).toBe(tooLong);
        }
        expect(failedFields(packWith(accented, accented))).toEqual(
          failedFields(packWith(ascii, ascii)),
        );
      }),
      { numRuns: 100 },
    );
  });
});
