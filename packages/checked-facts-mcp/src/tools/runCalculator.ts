import { z } from "zod";
import {
  checkedItems,
  type AnyDataSet,
} from "../../../../dead-circuit-check/src/logic/filterCalculators";
import type { Fields } from "../../../../dead-circuit-check/src/logic/fields";
import type { GateState } from "../gate";
import { gateFor } from "../gate";
import type { CalcSource } from "../sources";
import { runCalculatorInput } from "../contracts/inputs";
import { notInData, type RunCalculatorOutput } from "../contracts/outputs";
import { STATUS } from "../contracts/names";
import { InputError, problemsFromZod } from "../io/errors";
import { log } from "../io/log";

export type RunCalculatorInput = { calcId: string; fields: Fields };

export type RunCalculatorContext = {
  readonly calculators: readonly CalcSource[];
  readonly gates: ReadonlyMap<AnyDataSet, GateState>;
};

const inputSchema = z.object(runCalculatorInput);

/**
 * Run the app's own calculator and return its result unchanged, valid or invalid.
 * Unknown calculator, refused gate, or any sourced item whose flag is not the
 * boolean true returns the not-in-checked-data result and runs nothing.
 *
 * Judgment call: every sourced item is checked, not only the ones a calculation
 * reads. This is stricter and simpler, and it cannot miss a needed value.
 */
export function runCalculator(
  context: RunCalculatorContext,
  input: RunCalculatorInput,
): RunCalculatorOutput {
  // Input bounds are checked here again, so the handler is safe without the SDK layer.
  const parsed = inputSchema.safeParse(input);
  if (!parsed.success) throw new InputError(problemsFromZod(parsed.error));

  const echo = { calcId: input.calcId };
  const source = context.calculators.find((c) => c.dataSet.calcId === input.calcId);
  if (source === undefined) return notInData(echo);
  if (gateFor(context.gates, source.dataSet).kind !== "passes") return notInData(echo);

  let allChecked: boolean;
  try {
    allChecked = checkedItems(source.dataSet).every((item) => item.nfpa_checked === true);
  } catch (cause) {
    log("item check failed", cause);
    return notInData(echo);
  }
  if (!allChecked) return notInData(echo);

  const result = source.plugin.calculate(input.fields);
  return { status: STATUS.calculated, calcId: input.calcId, result };
}
