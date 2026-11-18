import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { lookupTerm } from './lookupTerm.js';
import type { TermEntry, TermPack, TermStatus } from './types.js';

// Placeholder strings only. No real or non-English wording.
const slug = fc.stringMatching(/^[a-z0-9]{1,8}$/);
const termArb = slug.map((s) => `term-${s}`);
const wordingArb = fc
  .array(slug, { minLength: 1, maxLength: 4 })
  .map((parts) => `placeholder-wording ${parts.join(' ')}`);
const languageArb = fc.constantFrom('xx', 'yy-ZZ', 'zz', 'lang-placeholder', 'qq-Latn');
const yearArb = fc.integer({ min: 1000, max: 9999 });
const labelArb = (year: number) =>
  fc.constantFrom(`${year} Placeholder edition`, `Placeholder label ${year}`, `${year} Sample`);
const edgeSpaceArb = fc.constantFrom('', ' ', '\t', '\n', '\u00a0', '\u2003', ' \t ');
const statusArb: fc.Arbitrary<TermStatus> = fc.constantFrom('found', 'not_in_book', 'hold');

type Scenario = {
  pack: TermPack;
  target: TermEntry;
  lead: string;
  trail: string;
};

const scenarioArb: fc.Arbitrary<Scenario> = fc
  .record({
    language: languageArb,
    year: yearArb,
    sourceTitle: slug.map((s) => `title-${s}`),
    terms: fc.uniqueArray(termArb, { minLength: 1, maxLength: 6 }),
    targetWording: wordingArb,
    lead: edgeSpaceArb,
    trail: edgeSpaceArb,
    targetIndex: fc.nat(),
  })
  .chain((base) =>
    fc
      .record({
        label: labelArb(base.year),
        others: fc.array(
          fc.record({
            status: statusArb,
            checked: fc.boolean(),
            wording: wordingArb,
            note: slug,
          }),
          { minLength: base.terms.length, maxLength: base.terms.length },
        ),
      })
      .map(({ label, others }) => {
        const idx = base.targetIndex % base.terms.length;
        const entries: TermEntry[] = base.terms.map((english, i) =>
          i === idx
            ? { english, status: 'found', wording: base.targetWording, checked: true }
            : {
                english,
                status: others[i].status,
                checked: others[i].checked,
                ...(others[i].status === 'found' ? { wording: others[i].wording } : {}),
                note: others[i].note,
              },
        );
        const pack: TermPack = {
          language: base.language,
          sourceTitle: base.sourceTitle,
          sourceEdition: base.year,
          editionLabel: label,
          entries,
        };
        return { pack, target: entries[idx], lead: base.lead, trail: base.trail };
      }),
  );

describe('lookupTerm: found, checked, unique entry', () => {
  // Feature: term-pack, Property 2: A found, checked, unique entry yields exactly its stored wording and its pack's label
  // **Validates: Requirements 2.6, 3.1, 3.2, 3.3, 3.11, 4.2, 4.3, 10.6, 10.7**
  it('returns exactly the stored wording and the pack label, with no other keys', () => {
    fc.assert(
      fc.property(scenarioArb, ({ pack, target, lead, trail }) => {
        const result = lookupTerm(pack, `${lead}${target.english}${trail}`);
        expect(Object.keys(result).sort()).toEqual(['editionLabel', 'english', 'wording']);
        expect(result).toEqual({
          english: target.english,
          wording: target.wording,
          editionLabel: pack.editionLabel,
        });
        expect(Object.keys(result)).not.toContain('readAt');
        expect(JSON.stringify(result)).not.toContain('readAt');
      }),
      { numRuns: 200 },
    );
  });
});
