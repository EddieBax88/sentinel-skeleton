import { z } from "zod";
import { checkNameInput } from "../contracts/inputs";
import { STATUS } from "../contracts/names";
import { notInData, type CheckNameOutput } from "../contracts/outputs";
import { InputError, problemsFromZod } from "../io/errors";
import type { NameIndex } from "../nameIndex";

const WHITE_SPACE_ENDS = /^\p{White_Space}+|\p{White_Space}+$/gu;

/** Remove Unicode white space at both ends only. Inner white space is unchanged. */
function trimEnds(name: string): string {
  return name.replace(WHITE_SPACE_ENDS, "");
}

/**
 * Handler for `check_name`. Throws InputError for an invalid `name` or `edition`
 * (both are named when both are invalid) and AmbiguousMatchError for the ambiguity rule.
 */
export function checkName(index: NameIndex, rawInput: unknown): CheckNameOutput {
  const parsed = z.object(checkNameInput(index.editions)).safeParse(rawInput);
  if (!parsed.success) throw new InputError(problemsFromZod(parsed.error));
  const { name: supplied, edition } = parsed.data;

  const name = trimEnds(supplied);
  const matches = index.query(name, edition);
  if (matches.length === 0) {
    return notInData(edition === undefined ? { name: supplied } : { name: supplied, edition });
  }
  return { status: STATUS.found, name, matches };
}
