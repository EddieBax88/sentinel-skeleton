import { z } from "zod";
import { validateDataSet as runDataSetValidator } from "../../../../dead-circuit-check/src/data/validateDataSet";
import type { AnyDataSet } from "../../../../dead-circuit-check/src/logic/filterCalculators";
import { validateDrillData as runDrillValidator } from "../../../../midnight-code-hunt/src/data/validateDrillData";
import type { CheckedNamesFile } from "../../../../midnight-code-hunt/src/logic/displayName";
import type { DrillRecord } from "../../../../midnight-code-hunt/src/model/types";
import { STATUS, TARGET_DRILLS } from "../contracts/names";
import { validateDataSetInput } from "../contracts/inputs";
import { notInData, type ValidateDataSetOutput } from "../contracts/outputs";
import { InputError, problemsFromZod, REASONS } from "../io/errors";
import { log } from "../io/log";

export type ValidateDataSetContext = {
  /** The three calculator data sets. */
  readonly dataSets: readonly AnyDataSet[];
  readonly drills: readonly DrillRecord[];
  readonly names2023: CheckedNamesFile;
  readonly names2026: CheckedNamesFile;
};

const inputSchema = z.object(validateDataSetInput);

/**
 * Run the repository's data validator for one calculator data set, or for the
 * drill library and both names files. Issues are returned as the validator
 * built them, in order, with an explicit empty list when there are none. The
 * gate is not applied. Imported data is never written to.
 */
export function validateDataSetTool(context: ValidateDataSetContext, args: unknown): ValidateDataSetOutput {
  const source = typeof args === "object" && args !== null ? args : {};
  const parsed = inputSchema.safeParse(source);
  if (!parsed.success) throw new InputError(problemsFromZod(parsed.error));

  const { calcId, target } = parsed.data;
  const hasCalcId = calcId !== undefined;
  const hasTarget = target !== undefined;
  if (hasCalcId === hasTarget) {
    const reason = hasCalcId ? REASONS.exactlyOne : REASONS.missing;
    throw new InputError([
      { field: "calcId", reason },
      { field: "target", reason },
    ]);
  }

  try {
    if (hasCalcId) {
      const dataSet = context.dataSets.find((ds) => ds.calcId === calcId);
      if (dataSet === undefined) return notInData({ calcId });
      const issues = runDataSetValidator(dataSet, context.dataSets);
      return { status: STATUS.validated, target: "calculator", issues: [...issues] };
    }
    const issues = runDrillValidator(context.drills, {
      y2023: context.names2023,
      y2026: context.names2026,
    });
    return { status: STATUS.validated, target: TARGET_DRILLS, issues: [...issues] };
  } catch (cause) {
    log("validate_data_set: validator threw", cause);
    throw cause;
  }
}
