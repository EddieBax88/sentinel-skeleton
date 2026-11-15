// Registry helpers. Screens read Calculators only through these functions.
// eraseCalc holds the only type cast in the app (a Core typing limit; the Core is not changed).

import { createRegistry } from "@sentinel/skeleton-core";
import type { CalcPlugin, CalcPluginDef, PluginRegistry } from "@sentinel/skeleton-core";
import type { BoxFillDataSet, ConduitFillDataSet, MotorDataSet } from "../data/types";
import type { Fields } from "./fields";
import type { CalcResult } from "./calc/result";

export type AnyDataSet = BoxFillDataSet | ConduitFillDataSet | MotorDataSet;
export type CalcPluginFor = CalcPluginDef<Fields, CalcResult>;
export type CalculatorEntry = { plugin: CalcPluginFor; dataSet: AnyDataSet };

/** Data_Sets kept beside each registry, keyed by Calculator id (the Core plug-in has no field for it). */
const dataSets = new WeakMap<PluginRegistry, Map<string, AnyDataSet>>();

export function eraseCalc(p: CalcPluginFor): CalcPlugin {
  return p as unknown as CalcPlugin;
}

/** Registers every entry. A duplicate id throws from the Core registry. */
export function createCalcRegistry(entries: readonly CalculatorEntry[]): PluginRegistry {
  const registry = createRegistry();
  const kept = new Map<string, AnyDataSet>();
  for (const e of entries) {
    registry.register(eraseCalc(e.plugin));
    kept.set(e.plugin.id, e.dataSet);
  }
  dataSets.set(registry, kept);
  return registry;
}

/** Returns only Calculators; any other entry kind is skipped. */
export function listCalculators(registry: PluginRegistry): CalcPluginFor[] {
  return registry
    .list()
    .filter((e): e is CalcPlugin => "calculate" in e)
    .map((p) => p as unknown as CalcPluginFor);
}

/** The Data_Set kept beside a Calculator id, or undefined when the id is unknown. */
export function dataSetFor(registry: PluginRegistry, id: string): AnyDataSet | undefined {
  return dataSets.get(registry)?.get(id);
}
