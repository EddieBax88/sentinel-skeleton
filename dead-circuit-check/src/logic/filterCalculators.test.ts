import { describe, expect, it } from "vitest";
import {
  filterCalculators,
  isDraft,
  type AnyDataSet,
  type CalculatorEntry,
  type CalcPluginFor,
} from "./filterCalculators";

// Fixture data sets: invented placeholder values, not NEC content.
function ds(founderChecked: unknown, items: Record<string, unknown>): AnyDataSet {
  return { calcId: "fixture", calcLabel: "Fixture", founder_checked: founderChecked, ...items } as unknown as AnyDataSet;
}

const checkedValue = { value: 1, source: "fixture table", nfpa_checked: true };
const uncheckedRule = { value: "fixture rule", source: "fixture rule source", nfpa_checked: false };

function entry(dataSet: AnyDataSet): CalculatorEntry {
  return { plugin: { id: "fixture" } as unknown as CalcPluginFor, dataSet };
}

describe("filterCalculators examples", () => {
  const allChecked = entry(ds(false, { a: checkedValue, b: { c: checkedValue } }));

  it("hides a founder-unchecked Calculator in production", () => {
    expect(filterCalculators([allChecked], "production")).toEqual([]);
  });

  it("shows it with draft true in development and test", () => {
    for (const mode of ["development", "test"] as const) {
      const out = filterCalculators([allChecked], mode);
      expect(out).toHaveLength(1);
      expect(out[0].draft).toBe(true);
      expect(out[0].entry).toBe(allChecked);
    }
  });

  it("treats an empty Data_Set as Draft", () => {
    expect(isDraft(ds(true, {}))).toBe(true);
  });

  it("treats a rule-sourced value with nfpa_checked false as Draft", () => {
    expect(isDraft(ds(true, { a: checkedValue, rule: uncheckedRule }))).toBe(true);
  });

  it("is not Draft when founder-checked and every item checked", () => {
    const set = entry(ds(true, { a: checkedValue }));
    expect(isDraft(set.dataSet)).toBe(false);
    expect(filterCalculators([set], "production")).toHaveLength(1);
  });
});
