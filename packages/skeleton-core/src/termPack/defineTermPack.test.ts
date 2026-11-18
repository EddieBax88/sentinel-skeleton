import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { defineTermPack } from './defineTermPack.js';
import * as core from '../index.js';
import type { TermEntry, TermPack } from './types.js';

// Placeholder strings only. No wording in any other language.
const textArb = fc.string({ minLength: 0, maxLength: 20 });

const entryArb: fc.Arbitrary<TermEntry> = fc.record(
  {
    english: textArb,
    status: fc.constantFrom('found', 'not_in_book', 'hold'),
    wording: textArb,
    checked: fc.boolean(),
    note: textArb,
  },
  { requiredKeys: ['english', 'status', 'checked'] },
);

const packArb: fc.Arbitrary<TermPack> = fc.record({
  language: textArb,
  sourceTitle: textArb,
  sourceEdition: fc.integer({ min: 0, max: 99999 }),
  editionLabel: textArb,
  entries: fc.array(entryArb, { maxLength: 5 }),
});

describe('defineTermPack', () => {
  // Feature: term-pack, Property 1: defineTermPack is the identity
  // **Validates: Requirements 1.2, 10.11**
  it('returns the same object it received and leaves it unchanged', () => {
    fc.assert(
      fc.property(packArb, (pack) => {
        const before = structuredClone(pack);
        const result = defineTermPack(pack);
        expect(result).toBe(pack);
        expect(result).toEqual(before);
        expect(Object.keys(result)).toEqual(Object.keys(before));
      }),
      { numRuns: 100 },
    );
  });

  it('is exported from the Core index', () => {
    expect(typeof core.defineTermPack).toBe('function');
    expect(core.defineTermPack).toBe(defineTermPack);
  });
});
