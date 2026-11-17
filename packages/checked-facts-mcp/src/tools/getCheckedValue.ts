import type { AnyDataSet } from "../../../../dead-circuit-check/src/logic/filterCalculators";
import type { GateState } from "../gate";
import { gateFor } from "../gate";
import { resolveCheckedItem } from "../lookup";
import { notInData, type GetCheckedValueOutput } from "../contracts/outputs";
import { STATUS } from "../contracts/names";
import { log } from "../io/log";

export type GetCheckedValueInput = { calcId: string; key: string };

export type GetCheckedValueContext = {
  readonly dataSets: readonly AnyDataSet[];
  readonly gates: ReadonlyMap<AnyDataSet, GateState>;
};

/**
 * Return one stored value, its source, and its checked flag, exactly as stored.
 * Unknown calculator, unknown or empty key, a refused data set, or a node that is
 * not a checked item all return the not-in-checked-data result.
 */
export function getCheckedValue(
  context: GetCheckedValueContext,
  input: GetCheckedValueInput,
): GetCheckedValueOutput {
  const echo = { calcId: input.calcId, key: input.key };
  const dataSet = context.dataSets.find((ds) => ds.calcId === input.calcId);
  if (dataSet === undefined) return notInData(echo);
  if (gateFor(context.gates, dataSet).kind !== "passes") return notInData(echo);

  let item;
  try {
    item = resolveCheckedItem(dataSet, input.key);
  } catch (cause) {
    log("key lookup failed", cause);
    return notInData(echo);
  }
  // The gate requires every item flag to be exactly true. Check again here so a
  // value is never returned with any other flag.
  if (item === undefined || item.nfpa_checked !== true) return notInData(echo);

  return {
    status: STATUS.found,
    calcId: input.calcId,
    key: input.key,
    value: item.value,
    source: item.source,
    nfpa_checked: true,
  };
}
