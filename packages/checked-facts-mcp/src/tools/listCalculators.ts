import type { AnyDataSet } from "../../../../dead-circuit-check/src/logic/filterCalculators";
import { GATE_DOES_NOT_PASS, GATE_PASSES, STATUS } from "../contracts/names";
import type { ListCalculatorsOutput } from "../contracts/outputs";
import { gateFor } from "../gate";
import type { GateState } from "../gate";
import { log } from "../io/log";
import type { CalcSource } from "../sources";

type Entry = ListCalculatorsOutput["calculators"][number];

/** The fixed safe placeholder. Nothing here is copied from the data. */
function placeholder(registryKey: string): Entry {
  return { calcId: registryKey, label: null, founder_checked: false, gate: GATE_DOES_NOT_PASS };
}

function entryFor(source: CalcSource, gates: ReadonlyMap<AnyDataSet, GateState>): Entry {
  try {
    const state = gateFor(gates, source.dataSet);
    if (state.kind === "error") return placeholder(source.registryKey);
    const { calcId, calcLabel, founder_checked } = source.dataSet;
    if (typeof calcId !== "string" || typeof calcLabel !== "string") {
      return placeholder(source.registryKey);
    }
    return {
      calcId,
      label: calcLabel,
      founder_checked: founder_checked === true,
      gate: state.kind === "passes" ? GATE_PASSES : GATE_DOES_NOT_PASS,
    };
  } catch (cause) {
    log("list_calculators entry could not be read", cause);
    return placeholder(source.registryKey);
  }
}

function byCalcId(a: Entry, b: Entry): number {
  return a.calcId < b.calcId ? -1 : a.calcId > b.calcId ? 1 : 0;
}

/** list_calculators takes no input. One entry per data set, sorted by calcId in code-unit order. */
export function listCalculators(
  calculators: readonly CalcSource[],
  gates: ReadonlyMap<AnyDataSet, GateState>,
): ListCalculatorsOutput {
  const entries = calculators.map((source) => entryFor(source, gates)).sort(byCalcId);
  return { status: STATUS.listed, calculators: entries };
}
