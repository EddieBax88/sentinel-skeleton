import { z } from "zod";
import { REASONS, type Reason } from "../io/errors";
import { fieldsKeyReasons, trailKeyReasons } from "./keyGuards";
import { TARGET_DRILLS } from "./names";

// Input shapes for the seven tools, as zod raw shapes. Schema messages are the
// fixed reasons of io/errors.ts, so an input error never carries a data value.

export const BOUNDS = {
  nameCodePoints: 200,
  fieldKeys: 50,
  fieldKeyLength: 64,
  fieldStringLength: 200,
  calcIdLength: 64,
  keyLength: 200,
  trailJsonLength: 20000,
  textLength: 20000,
} as const;

const typeError = {
  error: (issue: { input?: unknown }) => (issue.input === undefined ? REASONS.missing : REASONS.wrongType),
};

function codePointLength(s: string): number {
  let n = 0;
  for (const _ of s) n += 1;
  return n;
}

const calcId = z.string(typeError).min(1, REASONS.empty).max(BOUNDS.calcIdLength, REASONS.tooLong);

export const listCalculatorsInput = {};

export const getCheckedValueInput = {
  calcId,
  // An empty key is allowed. It returns the not-in-checked-data result.
  key: z.string(typeError).max(BOUNDS.keyLength, REASONS.tooLong),
};

const fieldValue = z.union([z.string().max(BOUNDS.fieldStringLength, REASONS.tooLong), z.number()], {
  error: (issue) => (issue.input === undefined ? REASONS.missing : REASONS.wrongType),
});

function refuseKeys(reasonsOf: (value: unknown) => readonly Reason[]) {
  return (value: unknown, ctx: z.core.$RefinementCtx<unknown>): unknown => {
    for (const reason of reasonsOf(value)) ctx.addIssue({ code: "custom", message: reason });
    return value;
  };
}

export const runCalculatorInput = {
  calcId,
  fields: z.preprocess(
    refuseKeys((value) => fieldsKeyReasons(value, BOUNDS.fieldKeyLength)),
    z
      .record(z.string().min(1, REASONS.empty).max(BOUNDS.fieldKeyLength, REASONS.tooLong), fieldValue, typeError)
      .refine((record) => Object.keys(record).length <= BOUNDS.fieldKeys, REASONS.tooLong),
  ),
};

/** One text field with the 200 code point limit and the blank check. Shared by check_name and check_term. */
function boundedTextField() {
  return z
    .string(typeError)
    .refine((s) => codePointLength(s) <= BOUNDS.nameCodePoints, REASONS.tooLong)
    .refine((s) => s.trim().length > 0, REASONS.blank);
}

export const checkTermInput = {
  term: boundedTextField(),
};

/** `editions` are the numbers read from the two names files at startup. */
export function checkNameInput(editions: readonly number[]) {
  return {
    name: boundedTextField(),
    // Numbers only. A string or null is rejected, with no coercion.
    edition: z
      .number({ error: REASONS.unsupported })
      .refine((e) => editions.includes(e), REASONS.unsupported)
      .optional(),
  };
}

const trailLoose = z.looseObject({
  keyword: z.string(),
  legs: z.array(z.array(z.looseObject({ level: z.string(), value: z.string() }))),
});

const drillLoose = z.looseObject({
  trails: z.array(trailLoose),
  movedFrom: trailLoose.optional(),
  editionNote: z.string().optional(),
});

export const validateCodeTrailInput = {
  trail: z.preprocess(refuseKeys(trailKeyReasons), z
    .union([trailLoose, drillLoose], {
      error: (issue) => (issue.input === undefined ? REASONS.missing : REASONS.notTrail),
    })
    .superRefine((value, ctx) => {
      let length: number | undefined;
      try {
        length = JSON.stringify(value)?.length;
      } catch {
        length = undefined;
      }
      if (length === undefined) {
        ctx.addIssue({ code: "custom", message: REASONS.notTrail });
      } else if (length > BOUNDS.trailJsonLength) {
        ctx.addIssue({ code: "custom", message: REASONS.tooLong });
      }
    })),
};

export const validateDataSetInput = {
  calcId: calcId.optional(),
  target: z.literal(TARGET_DRILLS, { error: REASONS.unsupported }).optional(),
};

export const checkReadingLevelInput = {
  text: z
    .string(typeError)
    .max(BOUNDS.textLength, REASONS.tooLong)
    .superRefine((s, ctx) => {
      if (s.length === 0) ctx.addIssue({ code: "custom", message: REASONS.empty });
      else if (s.trim().length === 0) ctx.addIssue({ code: "custom", message: REASONS.blank });
    }),
};
