import type { Candidate } from "./calc/result";

export type SizeVerdict = "minimum" | "fitsNotMinimum" | "wrong";
/** min: smallest passing size; max: largest passing size (breaker). */
export type Direction = "min" | "max";

/**
 * The Minimum_Answer: among candidates that are within the limit, the one with the
 * lowest (min) or highest (max) data-supplied `order`. Ties on `order` resolve to the
 * first entry in list (Data_Set key) order. Returns null when nothing fits.
 */
export function minimumAnswer(cands: readonly Candidate[], direction: Direction): Candidate | null {
  const fit = cands.filter((c) => c.status === "within");
  if (fit.length === 0) return null;
  return fit.reduce((best, c) =>
    (direction === "min" ? c.order < best.order : c.order > best.order) ? c : best,
  );
}

export function judgeSize(cands: readonly Candidate[], direction: Direction, pickKey: string): SizeVerdict {
  const pick = cands.find((c) => c.key === pickKey);
  if (!pick || pick.status !== "within") return "wrong";
  const best = minimumAnswer(cands, direction);
  return best !== null && pickKey === best.key ? "minimum" : "fitsNotMinimum";
}
