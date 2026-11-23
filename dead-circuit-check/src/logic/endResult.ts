// The End_Result: the Calculator_Result for a Preset's inputs with the accepted sizes written into the inputs
// they stand for. Pure: it reads no clock, store, or DOM, and it never changes its input.

import type { StageBlock } from "../data/types";
import type { CalcResult } from "./calc/result";
import type { Fields } from "./fields";

/** Which Calculator input a Pick the size list fills. Keyed by `candidatesOutput`. */
export const PICK_INPUT: Readonly<Record<string, string>> = {
  box: "box",
  conduit: "conduit",
  conductor: "chosenConductor",
  breaker: "chosenBreaker",
};

/**
 * Copies `presetFields`, writes `accepted[i]` into the input that `pickSize[i]` stands for (when the list
 * name has a mapping), and returns `calculate` of the copy. A list with no mapping writes nothing.
 */
export function endResult(
  calculate: (fields: Fields) => CalcResult,
  presetFields: Fields,
  pickSize: StageBlock["pickSize"],
  accepted: readonly string[],
): CalcResult {
  const fields: Record<string, string | number> = { ...presetFields };
  pickSize.forEach((item, i) => {
    const input = PICK_INPUT[item.candidatesOutput];
    const key = accepted[i];
    if (input !== undefined && key !== undefined) fields[input] = key;
  });
  return calculate(fields);
}
