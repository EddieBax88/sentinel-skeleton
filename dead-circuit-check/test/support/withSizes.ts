// A box fill Data_Set with k conductor sizes, for the Count_Grid tests. Built from the fictional fixture;
// no shipped value and no shipped count is read. The Presets are dropped, because they name sizes by key.

import { makeTableValue } from "@sentinel/skeleton-core";
import type { BoxFillDataSet } from "../../src/data/types";
import { fictionalBoxFill } from "../fixtures/fictionalBoxFill";

const tv = (n: number) => makeTableValue(n, "FICTIONAL fixture table WS-A", false);

/** `k` conductor sizes with generated keys, labels, allowances, and ranks. `units` names a unit for each group. */
export function withSizes(k: number, units: Readonly<Record<string, string>> = {}): BoxFillDataSet {
  const conductorSizes: Record<string, { label: string; allowance: ReturnType<typeof tv>; rank: ReturnType<typeof tv> }> = {};
  for (let i = 1; i <= k; i++) {
    conductorSizes[`gen-wire-${i}`] = { label: `Generated wire ${i}`, allowance: tv(i), rank: tv(i) };
  }
  return { ...fictionalBoxFill, conductorSizes, presets: {}, fieldUnits: { ...fictionalBoxFill.fieldUnits, ...units } };
}
