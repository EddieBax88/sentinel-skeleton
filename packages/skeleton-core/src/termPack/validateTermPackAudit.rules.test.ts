import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { validateTermPackAudit } from './validateTermPackAudit.js';

// Feature: term-pack, Property 11: Audit validator rules
// Validates: Requirements 11.5, 11.6, 11.7, 11.8, 11.9, 11.10, 11.11, 11.12, 11.13, 10.14
// Placeholder strings only. No wording in any other language.

const RUNS = { numRuns: 100 };

type Rec = Record<string, unknown>;
type Status = 'found' | 'not_in_book' | 'hold';

const wordArb = fc.stringMatching(/^[a-z]{1,8}$/);
const termArb = fc.array(wordArb, { minLength: 1, maxLength: 3 }).map((w) => w.join(' '));
const readAtArb = fc.array(wordArb, { minLength: 1, maxLength: 15 }).map((w) => w.join(' '));

type Setup = {
  terms: string[];
  statuses: Status[];
  checked: boolean[];
  readAts: string[];
  pack: Rec;
  records: Rec[];
  foundIdx: number[];
  otherIdx: number[];
};

const setupArb: fc.Arbitrary<Setup> = fc
  .uniqueArray(termArb, { minLength: 1, maxLength: 6 })
  .chain((terms) =>
    fc.record({
      terms: fc.constant(terms),
      statuses: fc.array(fc.constantFrom<Status>('found', 'not_in_book', 'hold'), {
        minLength: terms.length,
        maxLength: terms.length,
      }),
      checked: fc.array(fc.boolean(), { minLength: terms.length, maxLength: terms.length }),
      readAts: fc.array(readAtArb, { minLength: terms.length, maxLength: terms.length }),
    }),
  )
  .map(({ terms, statuses, checked, readAts }) => {
    const entries = terms.map((english, i) => {
      const e: Rec = { english, status: statuses[i], checked: checked[i] };
      if (statuses[i] === 'found') e.wording = 'placeholder';
      return e;
    });
    const foundIdx = terms.map((_, i) => i).filter((i) => statuses[i] === 'found');
    const otherIdx = terms.map((_, i) => i).filter((i) => statuses[i] !== 'found');
    const records = foundIdx.map((i) => ({ english: terms[i], readAt: readAts[i] }));
    const pack: Rec = {
      language: 'xx',
      sourceTitle: 'placeholder',
      sourceEdition: 2023,
      editionLabel: 'placeholder 2023',
      entries,
    };
    return { terms, statuses, checked, readAts, pack, records, foundIdx, otherIdx };
  });

// Setups with at least one found entry.
const withFound = setupArb.filter((s) => s.foundIdx.length > 0);
const withOther = setupArb.filter((s) => s.otherIdx.length > 0);

const fields = (r: ReturnType<typeof validateTermPackAudit>): string[] =>
  r.ok ? [] : r.failures.map((f) => f.field);

describe('Property 11: Audit validator rules', () => {
  it('accepts a record set with exactly one good record per found entry', () => {
    fc.assert(
      fc.property(setupArb, (s) => {
        expect(validateTermPackAudit(s.pack, s.records)).toEqual({ ok: true });
      }),
      RUNS,
    );
  });

  it('11.5, 11.13: a found entry with no record fails, checked or not', () => {
    fc.assert(
      fc.property(withFound, fc.nat(), (s, n) => {
        const drop = s.foundIdx[n % s.foundIdx.length];
        const records = s.records.filter((r) => r.english !== s.terms[drop]);
        expect(fields(validateTermPackAudit(s.pack, records))).toContain(`entries[${drop}]`);
      }),
      RUNS,
    );
    for (const checked of [true, false]) {
      const pack = {
        entries: [{ english: 'alpha', status: 'found', wording: 'p', checked }],
      };
      expect(fields(validateTermPackAudit(pack, []))).toEqual(['entries[0]']);
    }
  });

  it('11.6: duplicate records each fail', () => {
    fc.assert(
      fc.property(withFound, fc.nat(), fc.integer({ min: 1, max: 3 }), (s, n, extra) => {
        const t = s.terms[s.foundIdx[n % s.foundIdx.length]];
        const dups = Array.from({ length: extra }, () => ({ english: t, readAt: 'place holder' }));
        const records = [...s.records, ...dups];
        const bad = records.map((r, i) => (r.english === t ? i : -1)).filter((i) => i >= 0);
        const got = fields(validateTermPackAudit(s.pack, records));
        expect(bad.length).toBe(extra + 1);
        for (const i of bad) expect(got).toContain(`records[${i}]`);
      }),
      RUNS,
    );
  });

  it('11.7: readAt that is not text, empty, or blank fails', () => {
    const badArb = fc.oneof(
      fc.constantFrom<unknown>(undefined, null, 0, 7, true, {}, [], ['a']),
      fc.constant(''),
      fc.array(fc.constantFrom(' ', '\t', '\n', '\u00a0', '\u2003', '\u3000'), { minLength: 1, maxLength: 6 }).map((a) => a.join('')),
    );
    fc.assert(
      fc.property(withFound, fc.nat(), badArb, (s, n, bad) => {
        const k = n % s.records.length;
        const records = s.records.map((r, i) => (i === k ? { english: r.english, readAt: bad } : r));
        expect(fields(validateTermPackAudit(s.pack, records))).toContain(`records[${k}].readAt`);
      }),
      RUNS,
    );
  });

  it('11.8: readAt over 15 Words fails, and 15 Words passes', () => {
    fc.assert(
      fc.property(
        withFound,
        fc.nat(),
        fc.integer({ min: 16, max: 30 }),
        fc.constantFrom(' ', '  ', '\t', '\u00a0'),
        (s, n, count, sep) => {
          const k = n % s.records.length;
          const readAt = Array.from({ length: count }, () => 'w').join(sep);
          const records = s.records.map((r, i) => (i === k ? { english: r.english, readAt } : r));
          expect(fields(validateTermPackAudit(s.pack, records))).toContain(`records[${k}].readAt`);
          const ok = Array.from({ length: 15 }, () => 'w').join(sep);
          const okRecords = s.records.map((r, i) => (i === k ? { english: r.english, readAt: ok } : r));
          expect(validateTermPackAudit(s.pack, okRecords)).toEqual({ ok: true });
        },
      ),
      RUNS,
    );
  });

  it('11.9: a record for no entry fails', () => {
    fc.assert(
      fc.property(setupArb, fc.stringMatching(/^[0-9]{1,6}$/), (s, digits) => {
        // Pack terms hold letters only, so a digit term matches no entry.
        const records = [...s.records, { english: digits, readAt: 'place holder' }];
        expect(fields(validateTermPackAudit(s.pack, records))).toContain(
          `records[${records.length - 1}].english`,
        );
      }),
      RUNS,
    );
  });

  it('11.10: a record for a non-found entry fails', () => {
    fc.assert(
      fc.property(withOther, fc.nat(), (s, n) => {
        const t = s.terms[s.otherIdx[n % s.otherIdx.length]];
        const records = [...s.records, { english: t, readAt: 'place holder' }];
        expect(fields(validateTermPackAudit(s.pack, records))).toContain(
          `records[${records.length - 1}].english`,
        );
      }),
      RUNS,
    );
  });

  it('11.11: non-object records, non-text english, and extra fields fail', () => {
    const nonObject = fc.constantFrom<unknown>(undefined, null, 0, 'text', true, ['a']);
    const nonText = fc.constantFrom<unknown>(undefined, null, 0, 9, true, {}, ['a']);
    fc.assert(
      fc.property(setupArb, nonObject, nonText, wordArb, (s, bad, badEnglish, extraKey) => {
        const key = extraKey === 'english' || extraKey === 'readAt' ? 'extra' : extraKey;
        const base = s.records.length;
        const records = [
          ...s.records,
          bad,
          { english: badEnglish, readAt: 'place holder' },
          { ...(s.records[0] ?? { english: 'x', readAt: 'y' }), [key]: 'placeholder' },
        ];
        const got = fields(validateTermPackAudit(s.pack, records));
        expect(got).toContain(`records[${base}]`);
        expect(got).toContain(`records[${base + 1}].english`);
        expect(got).toContain(`records[${base + 2}]`);
      }),
      RUNS,
    );
  });

  it('11.12: non-list records or entries fail without throwing', () => {
    const nonList = fc.constantFrom<unknown>(undefined, null, 0, 'text', true, {}, { length: 1 });
    fc.assert(
      fc.property(setupArb, nonList, (s, bad) => {
        const a = validateTermPackAudit(s.pack, bad);
        expect(a.ok).toBe(false);
        expect(fields(a)).toContain('records');
        const b = validateTermPackAudit({ ...s.pack, entries: bad }, s.records);
        expect(b.ok).toBe(false);
        expect(fields(b)).toContain('entries');
        const c = validateTermPackAudit(bad, bad);
        expect(fields(c)).toEqual(expect.arrayContaining(['entries', 'records']));
      }),
      RUNS,
    );
  });
});
