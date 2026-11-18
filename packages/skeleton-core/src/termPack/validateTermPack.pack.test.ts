import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { validateTermPack } from './validateTermPack.js';

// Placeholder strings only. No wording in any other language.
const RUNS = { numRuns: 100 };

const wordArb = fc.stringMatching(/^[a-z]{1,6}$/);
const edgeSpaceArb = fc.constantFrom(' ', '\t', '\n', '\u00a0', '\u2003');
const blankArb = fc.array(edgeSpaceArb, { minLength: 1, maxLength: 4 }).map((a) => a.join(''));
const yearArb = fc.integer({ min: 1000, max: 9999 });

/** Label of `others.length + 1` Words with the year as one Word at `at`. */
function buildLabel(others: string[], year: number, at: number): string {
  const words = [...others];
  words.splice(at % (words.length + 1), 0, String(year));
  return words.join(' ');
}

type Base = { year: number; others: string[]; at: number; tag: string; title: string; entry: string };

const baseArb: fc.Arbitrary<Base> = fc.record({
  year: yearArb,
  others: fc.array(wordArb, { maxLength: 5 }),
  at: fc.nat(10),
  tag: wordArb,
  title: wordArb,
  entry: wordArb,
});

function makePack(b: Base): Record<string, unknown> {
  return {
    language: b.tag,
    sourceTitle: b.title,
    sourceEdition: b.year,
    editionLabel: buildLabel(b.others, b.year, b.at),
    entries: [{ english: b.entry, status: 'hold', checked: false }],
  };
}

function failedFields(pack: unknown): string[] {
  const r = validateTermPack(pack);
  return r.ok ? [] : r.failures.map((f) => f.field);
}

function expectFails(pack: unknown, field: string): void {
  expect(failedFields(pack)).toContain(field);
}

const nonTextArb: fc.Arbitrary<unknown> = fc.oneof(
  fc.constant(undefined),
  fc.constant(null),
  fc.integer(),
  fc.boolean(),
  fc.array(wordArb, { maxLength: 2 }),
  fc.constant({}),
);

// **Validates: Requirements 4.6, 5.16, 5.17, 5.18, 5.19, 5.20, 10.10**
describe('Feature: term-pack, Property 10: Pack-level rules', () => {
  it('Feature: term-pack, Property 10: unchanged valid pack passes', () => {
    fc.assert(
      fc.property(baseArb, (b) => {
        expect(validateTermPack(makePack(b))).toEqual({ ok: true });
      }),
      RUNS,
    );
  });

  it('Feature: term-pack, Property 10: bad Language_Tag fails at language', () => {
    const badArb = fc.oneof(
      nonTextArb,
      fc.constant(''),
      blankArb,
      fc.tuple(edgeSpaceArb, wordArb).map(([s, w]) => s + w),
      fc.tuple(wordArb, edgeSpaceArb).map(([w, s]) => w + s),
    );
    fc.assert(
      fc.property(baseArb, badArb, (b, bad) => {
        expectFails({ ...makePack(b), language: bad }, 'language');
      }),
      RUNS,
    );
  });

  it('Feature: term-pack, Property 10: bad Source_Edition fails at sourceEdition', () => {
    const badArb = fc.oneof(
      fc.integer({ min: -100000, max: 999 }),
      fc.integer({ min: 10000, max: 1000000 }),
      fc.double({ noInteger: true, min: 1000, max: 9999 }),
      fc.constantFrom(NaN, Infinity, -Infinity),
      fc.integer({ min: 1000, max: 9999 }).map(String),
      fc.constant(null),
      fc.constant(undefined),
      fc.boolean(),
    );
    fc.assert(
      fc.property(baseArb, badArb, (b, bad) => {
        expectFails({ ...makePack(b), sourceEdition: bad }, 'sourceEdition');
      }),
      RUNS,
    );
  });

  it('Feature: term-pack, Property 10: bad Edition_Label shape fails at editionLabel', () => {
    fc.assert(
      fc.property(
        baseArb,
        fc.oneof(nonTextArb, fc.constant(''), blankArb),
        (b, bad) => {
          expectFails({ ...makePack(b), editionLabel: bad }, 'editionLabel');
        },
      ),
      RUNS,
    );
    fc.assert(
      fc.property(baseArb, edgeSpaceArb, fc.boolean(), (b, s, front) => {
        const label = buildLabel(b.others, b.year, b.at);
        expectFails({ ...makePack(b), editionLabel: front ? s + label : label + s }, 'editionLabel');
      }),
      RUNS,
    );
  });

  it('Feature: term-pack, Property 10: 7-Word label rejects, 6-Word label with year accepts', () => {
    fc.assert(
      fc.property(
        baseArb,
        fc.array(wordArb, { minLength: 5, maxLength: 5 }),
        fc.array(wordArb, { minLength: 6, maxLength: 6 }),
        (b, five, six) => {
          const ok = buildLabel(five, b.year, b.at); // 6 Words
          expect(validateTermPack({ ...makePack(b), editionLabel: ok })).toEqual({ ok: true });
          const tooLong = buildLabel(six, b.year, b.at); // 7 Words
          expectFails({ ...makePack(b), editionLabel: tooLong }, 'editionLabel');
        },
      ),
      RUNS,
    );
  });

  it('Feature: term-pack, Property 10: label without the year fails', () => {
    fc.assert(
      fc.property(
        baseArb,
        fc.array(wordArb, { minLength: 1, maxLength: 6 }),
        (b, words) => {
          expectFails({ ...makePack(b), editionLabel: words.join(' ') }, 'editionLabel');
        },
      ),
      RUNS,
    );
  });

  it('Feature: term-pack, Property 10: year digits inside a longer digit run fail', () => {
    fc.assert(
      fc.property(
        baseArb,
        fc.constantFrom('0', '1', '5', '9'),
        fc.constantFrom('before', 'after', 'both'),
        (b, digit, where) => {
          const run =
            where === 'before' ? digit + b.year : where === 'after' ? `${b.year}${digit}` : `${digit}${b.year}${digit}`;
          const label = [...b.others.slice(0, 4), run].join(' ');
          expectFails({ ...makePack(b), editionLabel: label }, 'editionLabel');
        },
      ),
      RUNS,
    );
  });

  it('Feature: term-pack, Property 10: bad source title fails at sourceTitle', () => {
    fc.assert(
      fc.property(
        baseArb,
        fc.oneof(nonTextArb, fc.constant(''), blankArb),
        (b, bad) => {
          expectFails({ ...makePack(b), sourceTitle: bad }, 'sourceTitle');
        },
      ),
      RUNS,
    );
  });

  it('Feature: term-pack, Property 10: entries that are not a list fail at entries', () => {
    const badArb = fc.oneof(
      fc.constant(undefined),
      fc.constant(null),
      wordArb,
      fc.integer(),
      fc.boolean(),
      fc.constant({}),
      fc.constant({ 0: 'placeholder', length: 1 }),
    );
    fc.assert(
      fc.property(baseArb, badArb, (b, bad) => {
        expectFails({ ...makePack(b), entries: bad }, 'entries');
      }),
      RUNS,
    );
    fc.assert(
      fc.property(baseArb, (b) => {
        const { entries: _removed, ...rest } = makePack(b);
        expectFails(rest, 'entries');
      }),
      RUNS,
    );
  });

  it('Feature: term-pack, Property 10: extra top-level field fails at (root)', () => {
    const allowed = ['language', 'sourceTitle', 'sourceEdition', 'editionLabel', 'entries'];
    const nameArb = fc.stringMatching(/^[a-z]{1,10}$/).filter((n) => !allowed.includes(n));
    fc.assert(
      fc.property(baseArb, nameArb, fc.oneof(nonTextArb, wordArb), (b, name, value) => {
        expectFails({ ...makePack(b), [name]: value }, '(root)');
      }),
      RUNS,
    );
    fc.assert(
      fc.property(baseArb, wordArb, (b, value) => {
        expectFails({ ...makePack(b), readAt: value }, '(root)');
      }),
      RUNS,
    );
  });
});
