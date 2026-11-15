import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { parseSwitcherUrl } from './switcher';

const PREFIXES = ['https://', 'http://', '/'];

const validUrl = fc
  .tuple(
    fc.constantFrom(...PREFIXES),
    fc.string({ maxLength: 40 }),
  )
  .map(([p, rest]) => p + rest);

const longValid = fc
  .tuple(fc.constantFrom(...PREFIXES), fc.integer({ min: 2049, max: 2200 }))
  .map(([p, n]) => p + 'a'.repeat(n - p.length));

const maxValid = fc
  .constantFrom(...PREFIXES)
  .map((p) => p + 'a'.repeat(2048 - p.length));

const badPrefix = fc
  .string({ maxLength: 60 })
  .filter((s) => !PREFIXES.some((p) => s.startsWith(p)));

const nonString = fc.oneof(
  fc.integer(),
  fc.double(),
  fc.boolean(),
  fc.constant(null),
  fc.constant(undefined),
  fc.array(fc.string(), { maxLength: 3 }),
  fc.dictionary(fc.string({ maxLength: 5 }), fc.string({ maxLength: 5 }), { maxKeys: 3 }),
);

// Feature: dead-circuit-check, Property 27: Switcher URL parsing
// **Validates: Requirements 18.2, 18.3**
describe('Property 27: Switcher URL parsing', () => {
  it('returns valid strings unchanged', () => {
    fc.assert(
      fc.property(fc.oneof(validUrl, maxValid), (s) => {
        expect(parseSwitcherUrl(s)).toBe(s);
      }),
      { numRuns: 100 },
    );
  });

  it('returns null for strings without an accepted prefix (including empty)', () => {
    fc.assert(
      fc.property(fc.oneof(badPrefix, fc.constant('')), (s) => {
        expect(parseSwitcherUrl(s)).toBeNull();
      }),
      { numRuns: 100 },
    );
  });

  it('returns null for strings longer than 2048 characters', () => {
    fc.assert(
      fc.property(longValid, (s) => {
        expect(parseSwitcherUrl(s)).toBeNull();
      }),
      { numRuns: 100 },
    );
  });

  it('returns null for every non-string', () => {
    fc.assert(
      fc.property(nonString, (v) => {
        expect(parseSwitcherUrl(v)).toBeNull();
      }),
      { numRuns: 100 },
    );
  });

  it('agrees with the rule for arbitrary strings', () => {
    fc.assert(
      fc.property(fc.oneof(fc.string(), validUrl, badPrefix), (s) => {
        const ok =
          s.length >= 1 && s.length <= 2048 && PREFIXES.some((p) => s.startsWith(p));
        expect(parseSwitcherUrl(s)).toBe(ok ? s : null);
      }),
      { numRuns: 100 },
    );
  });
});
