// Calculator filter and Draft predicate. Pure: no storage, clock, or random read.
// Adapted from midnight-code-hunt/src/logic/filterDrills.ts.

import type { CalcPluginDef } from "@sentinel/skeleton-core";
import type { BoxFillDataSet, ConduitFillDataSet, MotorDataSet } from "../data/types";
import type { CalcResult } from "./calc/result";
import type { Fields } from "./fields";

export type BuildMode = "production" | "development" | "test";

export type AnyDataSet = BoxFillDataSet | ConduitFillDataSet | MotorDataSet;
export type CalcPluginFor = CalcPluginDef<Fields, CalcResult>;
export type CalculatorEntry = { readonly plugin: CalcPluginFor; readonly dataSet: AnyDataSet };
export type FilteredEntry = { readonly entry: CalculatorEntry; readonly draft: boolean };

/** The fields every Checked_Item carries (a Core TableValue or an app-owned Checked<T>). */
export type CheckedItemShape = {
  readonly value: unknown;
  readonly source: string;
  readonly nfpa_checked: boolean;
};

/** Maps Vite env to a BuildMode. PROD wins, so a custom --mode cannot publish drafts. */
export function getBuildMode(env: { PROD: boolean; MODE: string }): BuildMode {
  if (env.PROD === true) return "production";
  if (env.MODE === "test") return "test";
  if (env.MODE === "production") return "production";
  return "development";
}

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null;
}

/** An object is a Checked_Item when it has a `nfpa_checked` key, or both `value` and `source`. */
function isCheckedItem(v: Record<string, unknown>): boolean {
  return "nfpa_checked" in v || ("value" in v && "source" in v);
}

/**
 * Walks a Data_Set and returns every Checked_Item: each TableValue (rule-sourced values
 * included) and each Checked<T>. Does not change the input.
 */
export function checkedItems(ds: AnyDataSet): CheckedItemShape[] {
  const found: CheckedItemShape[] = [];
  const seen = new WeakSet<object>();
  const walk = (node: unknown): void => {
    if (!isObject(node) || seen.has(node)) return;
    seen.add(node);
    if (Array.isArray(node)) {
      for (const child of node) walk(child);
      return;
    }
    if (isCheckedItem(node)) {
      found.push(node as unknown as CheckedItemShape);
      return;
    }
    for (const key of Object.keys(node)) walk(node[key]);
  };
  walk(ds);
  return found;
}

/**
 * True when `founder_checked` is not exactly true, the Data_Set has no Checked_Item,
 * or any Checked_Item has `nfpa_checked` not exactly true.
 */
export function isDraft(ds: AnyDataSet): boolean {
  const items = checkedItems(ds);
  return (
    ds.founder_checked !== true ||
    items.length === 0 ||
    items.some((c) => c.nfpa_checked !== true)
  );
}

/** Pure. Returns new entries; never mutates the input list or its records. */
export function filterCalculators(
  entries: readonly CalculatorEntry[],
  mode: BuildMode,
): FilteredEntry[] {
  const all = entries.map((entry) => ({ entry, draft: isDraft(entry.dataSet) }));
  return mode === "production" ? all.filter((e) => !e.draft) : all;
}
