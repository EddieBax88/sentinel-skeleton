import { z } from "zod";
import { checkTermInput } from "../contracts/inputs";
import { STATUS } from "../contracts/names";
import { notInData, type CheckTermOutput, type TermSource } from "../contracts/outputs";
import { AmbiguousMatchError, InputError, problemsFromZod } from "../io/errors";
import type { TermHit, TermIndex } from "../termIndex";

const WHITE_SPACE_ENDS = /^\p{White_Space}+|\p{White_Space}+$/gu;

/** Remove Unicode white space at both ends only. Inner white space is unchanged. */
function trimEnds(term: string): string {
  return term.replace(WHITE_SPACE_ENDS, "");
}

/** Ascending code point order, not locale order. */
function byCodePoint(a: string, b: string): number {
  const x = Array.from(a);
  const y = Array.from(b);
  const n = Math.min(x.length, y.length);
  for (let i = 0; i < n; i += 1) {
    const d = x[i]!.codePointAt(0)! - y[i]!.codePointAt(0)!;
    if (d !== 0) return d;
  }
  return x.length - y.length;
}

/**
 * Handler for `check_term`. Only checked entries count. Unchecked entries are never
 * looked at. Throws InputError for a bad `term` and AmbiguousMatchError when checked
 * entries conflict.
 */
export function checkTerm(index: TermIndex, rawInput: unknown): CheckTermOutput {
  const parsed = z.object(checkTermInput).safeParse(rawInput);
  if (!parsed.success) throw new InputError(problemsFromZod(parsed.error));
  const supplied = parsed.data.term;

  const term = trimEnds(supplied);
  const hits = index.query(term);
  const found: TermHit[] = hits.filter((h) => h.status === "found");
  const negative = hits.length - found.length;

  // No checked match, or only checked negative entries: same not-in-data result.
  if (found.length === 0) return notInData({ term: supplied });

  // A positive entry beside a negative one is a conflict.
  if (negative > 0) throw new AmbiguousMatchError();

  const first = found[0]!;
  const agree = found.every(
    (h) =>
      h.wording === first.wording && h.editionLabel === first.editionLabel && h.language === first.language,
  );
  if (!agree || first.wording === undefined) throw new AmbiguousMatchError();

  const sources: TermSource[] = found
    .map((h) => ({ path: h.packPath, title: h.sourceTitle, readAt: h.readAt ?? "" }))
    .sort((a, b) => byCodePoint(a.path, b.path));

  return {
    status: STATUS.found,
    english: term,
    wording: first.wording,
    editionLabel: first.editionLabel,
    sources,
  };
}
