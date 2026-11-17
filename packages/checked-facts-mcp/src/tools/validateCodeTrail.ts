import { z } from "zod";
import { validateCodeTrail as runValidator } from "@sentinel/skeleton-core";
import { STATUS } from "../contracts/names";
import { validateCodeTrailInput } from "../contracts/inputs";
import type { ValidateCodeTrailOutput } from "../contracts/outputs";
import { InputError, problemsFromZod, REASONS } from "../io/errors";
import { log } from "../io/log";

type ValidatorParam = Parameters<typeof runValidator>[0];

const inputSchema = z.object(validateCodeTrailInput);

/**
 * Run the repository's trail validator on a trail or drill definition and return
 * its failures in order. The input check is loose (shape and size only), so the
 * validator itself judges levels and leg contents. An input that is missing, has
 * the wrong shape, cannot be serialized, or is over the size cap is an input
 * error naming `trail`, and the validator is not called.
 * A throwing validator propagates and becomes the tool failed result.
 */
export function validateCodeTrailTool(args: unknown): ValidateCodeTrailOutput {
  const source = typeof args === "object" && args !== null ? args : {};
  const parsed = inputSchema.safeParse(source);
  if (!parsed.success) {
    const problems = problemsFromZod(parsed.error);
    throw new InputError(
      problems.length > 0 ? problems : [{ field: "trail", reason: REASONS.notTrail }],
    );
  }

  let result;
  try {
    result = runValidator(parsed.data.trail as unknown as ValidatorParam);
  } catch (cause) {
    log("validate_code_trail: validator threw", cause);
    throw cause;
  }

  if (result.ok) return { status: STATUS.validated, ok: true, failures: [] };
  return {
    status: STATUS.validated,
    ok: false,
    failures: result.failures.map((f) => ({ field: f.field, message: f.message })),
  };
}
