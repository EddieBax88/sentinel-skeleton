import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { validateTermPack } from './validateTermPack.js';
import { validateTermPackAudit } from './validateTermPackAudit.js';
import type { ValidationResult } from '../trail/validate.js';

// Feature: term-pack, Property 7: Both validators are total, pure, non-mutating, and use fixed messages
// **Validates: Requirements 5.2, 5.3, 5.4, 5.5, 5.22, 5.23, 10.8, 11.2, 11.3, 11.15, 11.16**

const MARK = 'ZQXMARK';
const NUM_RUNS = 200;

// Distinctive placeholder strings that must never reach a message.
const markArb = fc.nat({ max: 999 }).map((n) => `${MARK}${n}ZQX`);
const textArb: fc.Arbitrary<string> = fc.oneof(
  markArb,
  fc.constant(''),
  fc.constant('   '),
  fc.constant(` ${MARK}1ZQX `),
  fc.constant(Array.from({ length: 20 }, () => MARK).join(' ')),
  fc.string({ maxLength: 6 }),
);
const wildArb: fc.Arbitrary<unknown> = fc.oneof(
  { arbitrary: textArb, weight: 4 },
  fc.constant(undefined),
  fc.constant(null),
  fc.integer(),
  fc.boolean(),
  fc.array(markArb, { maxLength: 2 }),
  fc.record({ [MARK]: markArb }),
);

const entryArb: fc.Arbitrary<unknown> = fc.oneof(
  { arbitrary: wildArb, weight: 1 },
  {
    arbitrary: fc.record(
      {
        english: textArb,
        status: fc.oneof(fc.constantFrom('found', 'not_in_book', 'hold'), textArb),
        wording: textArb,
        checked: fc.oneof(fc.boolean(), wildArb),
        note: textArb,
        [`${MARK}extra`]: markArb,
      },
      { requiredKeys: [] },
    ),
    weight: 5,
  },
);

const packArb: fc.Arbitrary<unknown> = fc.oneof(
  { arbitrary: wildArb, weight: 1 },
  {
    arbitrary: fc.record(
      {
        language: textArb,
        sourceTitle: textArb,
        sourceEdition: fc.oneof(fc.integer({ min: 990, max: 10000 }), wildArb),
        editionLabel: fc.oneof(textArb, fc.nat({ max: 9999 }).map((n) => `${MARK} ${n}`)),
        entries: fc.oneof(fc.array(entryArb, { maxLength: 5 }), wildArb),
        [`${MARK}extra`]: markArb,
      },
      { requiredKeys: [] },
    ),
    weight: 5,
  },
);

const recordArb: fc.Arbitrary<unknown> = fc.oneof(
  { arbitrary: wildArb, weight: 1 },
  {
    arbitrary: fc.record(
      { english: textArb, readAt: textArb, [`${MARK}extra`]: markArb },
      { requiredKeys: [] },
    ),
    weight: 5,
  },
);
const recordsArb: fc.Arbitrary<unknown> = fc.oneof(
  fc.array(recordArb, { maxLength: 5 }),
  wildArb,
);

const anythingArb = fc.anything();

function messages(r: ValidationResult): string[] {
  return r.ok ? [] : r.failures.flatMap((f) => [f.message, f.field]);
}

// Deep copy that keeps prototypes (structuredClone drops null prototypes).
function deepCopy(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(deepCopy);
  if (typeof v === 'object' && v !== null) {
    if (v instanceof Date) return new Date(v.getTime());
    if (v instanceof Map || v instanceof Set || ArrayBuffer.isView(v) || v instanceof RegExp) {
      return structuredClone(v);
    }
    const out = Object.create(Object.getPrototypeOf(v)) as Record<string, unknown>;
    for (const k of Object.keys(v)) {
      Object.defineProperty(out, k, {
        value: deepCopy((v as Record<string, unknown>)[k]),
        enumerable: true,
        writable: true,
        configurable: true,
      });
    }
    return out;
  }
  return v;
}

function checkOne(run: () => ValidationResult, inputs: unknown[], marked: boolean): void {
  const copies = inputs.map((i) => deepCopy(i));
  const first = run();
  const second = run();
  expect(second).toStrictEqual(first);
  inputs.forEach((input, i) => expect(input).toStrictEqual(copies[i]));
  if (marked) {
    for (const m of messages(first)) expect(m).not.toContain(MARK);
  }
}

describe('Feature: term-pack, Property 7: validators are total, pure, non-mutating, fixed messages', () => {
  it('validateTermPack: arbitrary values', () => {
    fc.assert(
      fc.property(anythingArb, (input) => {
        checkOne(() => validateTermPack(input), [input], false);
      }),
      { numRuns: NUM_RUNS },
    );
  });

  it('validateTermPack: structured values never echo input text', () => {
    fc.assert(
      fc.property(packArb, (input) => {
        checkOne(() => validateTermPack(input), [input], true);
      }),
      { numRuns: NUM_RUNS },
    );
  });

  it('validateTermPackAudit: arbitrary values', () => {
    fc.assert(
      fc.property(anythingArb, anythingArb, (pack, records) => {
        checkOne(() => validateTermPackAudit(pack, records), [pack, records], false);
      }),
      { numRuns: NUM_RUNS },
    );
  });

  it('validateTermPackAudit: structured values never echo input text', () => {
    fc.assert(
      fc.property(packArb, recordsArb, (pack, records) => {
        checkOne(() => validateTermPackAudit(pack, records), [pack, records], true);
      }),
      { numRuns: NUM_RUNS },
    );
  });

  it('validateTermPackAudit: matching english terms are not echoed', () => {
    fc.assert(
      fc.property(
        fc.array(markArb, { maxLength: 4 }),
        fc.array(markArb, { maxLength: 4 }),
        (terms, recordTerms) => {
          const pack = {
            entries: terms.map((english) => ({ english, status: 'found' })),
          };
          const records = recordTerms.map((english) => ({ english, readAt: MARK }));
          checkOne(() => validateTermPackAudit(pack, records), [pack, records], true);
        },
      ),
      { numRuns: NUM_RUNS },
    );
  });

  it('never throws on hostile getters and proxies', () => {
    const hostile = {
      get language(): string {
        throw new Error(`${MARK} boom`);
      },
    };
    const proxy = new Proxy(
      {},
      {
        get() {
          throw new Error(`${MARK} boom`);
        },
        ownKeys() {
          throw new Error(`${MARK} boom`);
        },
      },
    );
    for (const input of [hostile, proxy]) {
      const a = validateTermPack(input);
      const b = validateTermPackAudit(input, input);
      for (const m of [...messages(a), ...messages(b)]) expect(m).not.toContain(MARK);
    }
  });
});
