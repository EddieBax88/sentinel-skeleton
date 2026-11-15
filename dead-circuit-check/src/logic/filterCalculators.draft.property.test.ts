import { describe, expect, it } from "vitest";
import * as fc from "fast-check";
import { fixtures } from "../../test/support/arbitraries";
import { checkedItems, isDraft, type AnyDataSet } from "./filterCalculators";

// Feature: dead-circuit-check, Property 13: Draft predicate counts every checked item
// **Validates: Requirements 4.2, 5.2, 5.11**

const base: AnyDataSet[] = [fixtures.boxFill, fixtures.conduit, fixtures.motor];

// Values a flag may take. Only the boolean `true` counts as checked.
const flag = fc.constantFrom<unknown>(true, true, false, undefined, "true", 1, null);

/** A fixture Data_Set copy with random `founder_checked` and random `nfpa_checked` on every Checked_Item. */
const randomDataSet = fc
  .record({
    index: fc.nat({ max: base.length - 1 }),
    founder: flag,
    items: fc.array(flag, { minLength: 400, maxLength: 400 }),
  })
  .map(({ index, founder, items }) => {
    const ds = structuredClone(base[index]) as unknown as Record<string, unknown>;
    ds.founder_checked = founder;
    const found = checkedItems(ds as unknown as AnyDataSet);
    found.forEach((c, i) => {
      (c as unknown as Record<string, unknown>).nfpa_checked = items[i % items.length];
    });
    const allTrue = founder === true && found.length > 0 && found.every((c) => c.nfpa_checked === true);
    return { ds: ds as unknown as AnyDataSet, expectedDraft: !allTrue, count: found.length };
  });

describe("Property 13: Draft predicate counts every checked item", () => {
  it("isDraft is false iff founder_checked is true, items exist, and every item is checked", () => {
    fc.assert(
      fc.property(randomDataSet, ({ ds, expectedDraft }) => {
        expect(isDraft(ds)).toBe(expectedDraft);
      }),
      { numRuns: 200 },
    );
  });

  it("fixtures contain Checked_Items", () => {
    for (const ds of base) expect(checkedItems(ds).length).toBeGreaterThan(0);
  });

  it("a fully checked Data_Set is not Draft; one non-true flag makes it Draft", () => {
    fc.assert(
      fc.property(
        fc.nat({ max: base.length - 1 }),
        fc.nat(),
        fc.constantFrom<unknown>(false, undefined, "true", 1, null),
        fc.boolean(),
        (index, pick, bad, breakFounder) => {
          const ds = structuredClone(base[index]) as unknown as Record<string, unknown>;
          ds.founder_checked = true;
          const items = checkedItems(ds as unknown as AnyDataSet) as unknown as Record<string, unknown>[];
          for (const c of items) c.nfpa_checked = true;
          expect(isDraft(ds as unknown as AnyDataSet)).toBe(false);
          if (breakFounder) ds.founder_checked = bad;
          else items[pick % items.length].nfpa_checked = bad;
          expect(isDraft(ds as unknown as AnyDataSet)).toBe(true);
        },
      ),
      { numRuns: 100 },
    );
  });

  it("a Data_Set with no Checked_Item is Draft even when founder_checked is true", () => {
    const empty = { calcId: "x", calcLabel: "x", founder_checked: true } as unknown as AnyDataSet;
    expect(isDraft(empty)).toBe(true);
  });
});
