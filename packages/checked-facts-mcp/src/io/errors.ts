import type { ZodError } from "zod";

// Error results use fixed templates. They hold field names (code identifiers)
// and reasons from a fixed set, and never a data value.

export const REASONS = {
  missing: "missing",
  wrongType: "wrong type",
  empty: "empty",
  blank: "blank",
  tooLong: "too long",
  unsupported: "not a supported value",
  notTrail: "not a code trail or drill definition",
  exactlyOne: "use exactly one of calcId or target",
} as const;

export type Reason = (typeof REASONS)[keyof typeof REASONS];

const REASON_SET: ReadonlySet<string> = new Set<string>(Object.values(REASONS));

export const AMBIGUOUS_TEXT = "ambiguous match";
export const TOOL_FAILED_TEXT = "tool failed";

export type FieldProblem = { readonly field: string; readonly reason: Reason };

export class InputError extends Error {
  readonly problems: readonly FieldProblem[];
  constructor(problems: readonly FieldProblem[]) {
    super(inputErrorText(problems));
    this.name = "InputError";
    this.problems = problems;
  }
}

export class AmbiguousMatchError extends Error {
  constructor() {
    super(AMBIGUOUS_TEXT);
    this.name = "AmbiguousMatchError";
  }
}

export type ErrorResult = {
  isError: true;
  content: [{ type: "text"; text: string }];
};

/** One clause per distinct field, in first-seen order, so two invalid fields are both named. */
export function inputErrorText(problems: readonly FieldProblem[]): string {
  const seen = new Set<string>();
  const clauses: string[] = [];
  for (const p of problems) {
    if (seen.has(p.field)) continue;
    seen.add(p.field);
    clauses.push(`field ${p.field}: ${p.reason}`);
  }
  return `input error: ${clauses.join("; ")}`;
}

/** Turn a zod failure into field problems. Reasons come from the schema messages. */
export function problemsFromZod(error: ZodError): FieldProblem[] {
  return error.issues.map((issue) => {
    const first = issue.path[0];
    const field = first === undefined ? "input" : String(first);
    let reason: Reason;
    if (REASON_SET.has(issue.message)) reason = issue.message as Reason;
    else if (issue.code === "invalid_type") reason = REASONS.wrongType;
    else reason = REASONS.unsupported;
    return { field, reason };
  });
}

function textResult(text: string): ErrorResult {
  return { isError: true, content: [{ type: "text", text }] };
}

export function inputErrorResult(problems: readonly FieldProblem[]): ErrorResult {
  return textResult(inputErrorText(problems));
}

export function ambiguousErrorResult(): ErrorResult {
  return textResult(AMBIGUOUS_TEXT);
}

export function toolFailedResult(): ErrorResult {
  return textResult(TOOL_FAILED_TEXT);
}

/** Map any thrown value to a fixed-template error result. Details go to stderr elsewhere. */
export function toErrorResult(cause: unknown): ErrorResult {
  if (cause instanceof InputError) return inputErrorResult(cause.problems);
  if (cause instanceof AmbiguousMatchError) return ambiguousErrorResult();
  return toolFailedResult();
}
