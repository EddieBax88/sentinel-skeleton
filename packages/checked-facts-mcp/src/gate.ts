import { isDraft } from "../../../dead-circuit-check/src/logic/filterCalculators";
import type { AnyDataSet } from "../../../dead-circuit-check/src/logic/filterCalculators";
import { log } from "./io/log";

// The gate serves value lookups and list_calculators only. check_name never
// imports this file. The draft rule itself lives in the app's isDraft.

export type GateState =
  | { readonly kind: "passes" }
  | { readonly kind: "refused" }
  | { readonly kind: "error" };

const PASSES: GateState = { kind: "passes" };
const REFUSED: GateState = { kind: "refused" };
const ERROR: GateState = { kind: "error" };

/** Evaluate the gate for one data set. A throw refuses that data set only. */
export function gateOf(dataSet: AnyDataSet): GateState {
  try {
    return isDraft(dataSet) ? REFUSED : PASSES;
  } catch (cause) {
    log("gate evaluation failed", cause);
    return ERROR;
  }
}

/** Compute every gate once, keyed by data set object. Call after all files load. */
export function buildGateMap(dataSets: readonly AnyDataSet[]): ReadonlyMap<AnyDataSet, GateState> {
  const map = new Map<AnyDataSet, GateState>();
  for (const ds of dataSets) map.set(ds, gateOf(ds));
  return map;
}

/** A data set missing from the map counts as an error state, so it is refused. */
export function gateFor(map: ReadonlyMap<AnyDataSet, GateState>, dataSet: AnyDataSet): GateState {
  return map.get(dataSet) ?? ERROR;
}
