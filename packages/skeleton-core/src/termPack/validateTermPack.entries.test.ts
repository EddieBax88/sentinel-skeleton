import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { validateTermPack } from './validateTermPack.js';

// Placeholder strings only. No wording in any other language.
const RUNS = { numRuns: 100 };

// White_Space characters used inside and at the ends of strings.
const WS = ['\u0009', '\u000A', '\u0020', '\u00A0', '\u2003', '\u3000'];
const wsArb = fc.constantFrom(...WS);
const wsRunArb = fc.array(wsArb, { minLength: 1, maxLength: 4 }).map((a) => a.join(''));

const wordArb = fc.stringMatching(/^[a-z]{1,8}$/);

/** Text of exactly n Words, separated by one White_Space character each, no edge space. */
const wordsArb = (n: number) =>
  fc
    .tuple(fc.array(wordArb, { minLength: n, maxLength: n }), fc.array(wsArb, { minLength: n, maxLength: n }))
    .map(([words, seps]) => words.map((w, i) => (i < n - 1 ? w + seps[i] : w)).join(''));

type Json = Record<string, unknown>;

/** A valid pack: one found, one not_in_book, one hold entry. */
function basePack(): { pack: Json; entries: Json[] } {
  const entries: Json[] = [
    { english: 'term-a', status: 'found', wording: 'word one', checked: false },
    { english: 'term-b', status: 'not_in_book', checked: false },
    { english: 'term-c', status: 'hold', checked: true, note: 'short note' },
  ];
  const pack: Json = {
    language: 'xx',
    sourceTitle: 'Placeholder title',
    sourceEdition: 2023,
    editionLabel: '2023 placeholder edition',
    entries,
  };
  return { pack, entries };
}

function failedFields(pack: unknown): string[] {
  const r = validateTermPack(pack);
  return r.ok ? [] : r.failures.map((f) => f.field);
}

function failsAt(pack: unknown, path: string): boolean {
  return failedFields(pack).some((f) => f === path || f.startsWith(path + '.'));
}

const indexArb = fc.integer({ min: 0, max: 2 });
const nonFoundIdxArb = fc.constantFrom(1, 2);

describe('validateTermPack entry rules', () => {
  it('accepts the unchanged base pack', () => {
    expect(validateTermPack(basePack().pack)).toEqual({ ok: true });
  });

  // Feature: term-pack, Property 9: Wording and entry rules (15 Words accepted)
  // **Validates: Requirements 2.4, 5.6**
  it('accepts a found Pack_Wording of 1 to 15 Words', () => {
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 15 }).chain(wordsArb), (wording) => {
        const { pack, entries } = basePack();
        entries[0].wording = wording;
        expect(validateTermPack(pack)).toEqual({ ok: true });
      }),
      RUNS,
    );
  });

  // Feature: term-pack, Property 9: Wording and entry rules (16 Words rejected)
  // **Validates: Requirements 5.6**
  it('rejects a found Pack_Wording of 16 or more Words', () => {
    fc.assert(
      fc.property(fc.integer({ min: 16, max: 30 }).chain(wordsArb), (wording) => {
        const { pack, entries } = basePack();
        entries[0].wording = wording;
        expect(failsAt(pack, 'entries[0].wording')).toBe(true);
      }),
      RUNS,
    );
  });

  // Feature: term-pack, Property 9: Wording and entry rules (exact boundary)
  // **Validates: Requirements 5.6**
  it('accepts exactly 15 Words and rejects exactly 16 Words', () => {
    fc.assert(
      fc.property(wordsArb(15), wordArb, (fifteen, extra) => {
        const ok = basePack();
        ok.entries[0].wording = fifteen;
        expect(validateTermPack(ok.pack)).toEqual({ ok: true });

        const bad = basePack();
        bad.entries[0].wording = fifteen + ' ' + extra;
        expect(failsAt(bad.pack, 'entries[0].wording')).toBe(true);
      }),
      RUNS,
    );
  });

  // Feature: term-pack, Property 9: Wording and entry rules (found without wording)
  // **Validates: Requirements 2.4, 5.7**
  it('rejects a found entry with no Pack_Wording or a blank one', () => {
    fc.assert(
      fc.property(
        fc.oneof(fc.constant(undefined), fc.constant(''), wsRunArb),
        (wording) => {
          const { pack, entries } = basePack();
          if (wording === undefined) delete entries[0].wording;
          else entries[0].wording = wording;
          expect(failsAt(pack, 'entries[0].wording')).toBe(true);
        },
      ),
      RUNS,
    );
  });

  // Feature: term-pack, Property 9: Wording and entry rules (wording on not_in_book and hold)
  // **Validates: Requirements 2.5, 5.8**
  it('rejects any Pack_Wording, including an empty string, on not_in_book and hold entries', () => {
    fc.assert(
      fc.property(
        nonFoundIdxArb,
        fc.oneof(fc.constant(''), fc.string({ maxLength: 20 })),
        (i, wording) => {
          const { pack, entries } = basePack();
          entries[i].wording = wording;
          expect(failsAt(pack, `entries[${i}].wording`)).toBe(true);
        },
      ),
      RUNS,
    );
  });

  // Feature: term-pack, Property 9: Wording and entry rules (bad status)
  // **Validates: Requirements 5.9**
  it('rejects a status outside the three allowed values', () => {
    const badStatus = fc.oneof(
      fc.string({ maxLength: 12 }).filter((s) => !['found', 'not_in_book', 'hold'].includes(s)),
      fc.constantFrom('Found', 'HOLD', ' hold', 'not in book'),
      fc.constantFrom(undefined, null, 0, 1, true, {}, []),
    );
    fc.assert(
      fc.property(indexArb, badStatus, (i, status) => {
        const { pack, entries } = basePack();
        if (status === undefined) delete entries[i].status;
        else entries[i].status = status;
        expect(failsAt(pack, `entries[${i}].status`)).toBe(true);
      }),
      RUNS,
    );
  });

  // Feature: term-pack, Property 9: Wording and entry rules (bad English_Term)
  // **Validates: Requirements 5.10**
  it('rejects an English_Term that is not text, empty, blank, or has edge White_Space', () => {
    const badEnglish = fc.oneof(
      fc.constantFrom(undefined, null, 0, 7, true, {}, []),
      fc.constant(''),
      wsRunArb,
      fc.tuple(wsRunArb, wordArb).map(([s, w]) => s + w),
      fc.tuple(wordArb, wsRunArb).map(([w, s]) => w + s),
    );
    fc.assert(
      fc.property(indexArb, badEnglish, (i, english) => {
        const { pack, entries } = basePack();
        if (english === undefined) delete entries[i].english;
        else entries[i].english = english;
        expect(failsAt(pack, `entries[${i}].english`)).toBe(true);
      }),
      RUNS,
    );
  });

  // Feature: term-pack, Property 9: Wording and entry rules (duplicates)
  // **Validates: Requirements 5.11**
  it('fails both entries when two English_Terms are equal', () => {
    fc.assert(
      fc.property(
        fc.constantFrom([0, 1], [0, 2], [1, 2]),
        (pair) => {
          const [a, b] = pair;
          const { pack, entries } = basePack();
          entries[b].english = entries[a].english;
          expect(failsAt(pack, `entries[${a}].english`)).toBe(true);
          expect(failsAt(pack, `entries[${b}].english`)).toBe(true);
        },
      ),
      RUNS,
    );
  });

  // Feature: term-pack, Property 9: Wording and entry rules (non-boolean checked)
  // **Validates: Requirements 5.12**
  it('rejects a Checked_Flag that is not a boolean', () => {
    const notBool = fc.oneof(
      fc.constantFrom(undefined, null, 0, 1, 'true', 'false', {}, []),
      fc.string({ maxLength: 8 }),
      fc.integer(),
    );
    fc.assert(
      fc.property(indexArb, notBool, (i, checked) => {
        const { pack, entries } = basePack();
        if (checked === undefined) delete entries[i].checked;
        else entries[i].checked = checked;
        expect(failsAt(pack, `entries[${i}].checked`)).toBe(true);
      }),
      RUNS,
    );
  });

  // Feature: term-pack, Property 9: Wording and entry rules (bad note)
  // **Validates: Requirements 5.13**
  it('rejects a note that is not text or has more than 15 Words', () => {
    const badNote = fc.oneof(
      fc.constantFrom(null, undefined, 0, 5, true, {}, []),
      fc.integer({ min: 16, max: 30 }).chain(wordsArb),
    );
    fc.assert(
      fc.property(indexArb, badNote, (i, note) => {
        const { pack, entries } = basePack();
        entries[i].note = note;
        expect(failsAt(pack, `entries[${i}].note`)).toBe(true);
      }),
      RUNS,
    );
  });

  // Feature: term-pack, Property 9: Wording and entry rules (note boundary)
  // **Validates: Requirements 5.13**
  it('accepts a note of 15 Words or fewer', () => {
    fc.assert(
      fc.property(indexArb, fc.integer({ min: 1, max: 15 }).chain(wordsArb), (i, note) => {
        const { pack, entries } = basePack();
        entries[i].note = note;
        expect(validateTermPack(pack)).toEqual({ ok: true });
      }),
      RUNS,
    );
  });

  // Feature: term-pack, Property 9: Wording and entry rules (edge white space on wording)
  // **Validates: Requirements 5.14**
  it('rejects a found Pack_Wording with White_Space at either end', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 5 }).chain(wordsArb),
        fc.oneof(wsRunArb, fc.constant('')),
        fc.oneof(wsRunArb, fc.constant('')),
        (wording, lead, trail) => {
          fc.pre(lead !== '' || trail !== '');
          const { pack, entries } = basePack();
          entries[0].wording = lead + wording + trail;
          expect(failsAt(pack, 'entries[0].wording')).toBe(true);
        },
      ),
      RUNS,
    );
  });

  // Feature: term-pack, Property 9: Wording and entry rules (extra field, readAt)
  // **Validates: Requirements 2.7, 5.15, 10.9**
  it('rejects an entry field named readAt, whatever its value', () => {
    fc.assert(
      fc.property(
        indexArb,
        fc.oneof(fc.string({ maxLength: 20 }), fc.constantFrom(null, 0, true, {}, [])),
        (i, value) => {
          const { pack, entries } = basePack();
          entries[i].readAt = value;
          const r = validateTermPack(pack);
          expect(r.ok).toBe(false);
          expect(failedFields(pack)).toContain(`entries[${i}]`);
        },
      ),
      RUNS,
    );
  });

  // Feature: term-pack, Property 9: Wording and entry rules (other extra fields)
  // **Validates: Requirements 5.15**
  it('rejects any other extra entry field', () => {
    fc.assert(
      fc.property(
        indexArb,
        fc.stringMatching(/^[a-z]{1,10}$/).filter(
          (k) => !['english', 'status', 'wording', 'checked', 'note'].includes(k),
        ),
        (i, key) => {
          const { pack, entries } = basePack();
          entries[i][key] = 'x';
          expect(failedFields(pack)).toContain(`entries[${i}]`);
        },
      ),
      RUNS,
    );
  });
});
