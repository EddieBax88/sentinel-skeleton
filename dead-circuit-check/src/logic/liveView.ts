// Live calculator size marks. The Live view reads sizes only through here.
import type { CalcResult, Status } from "./calc/result";

export type SizeMark = { key: string; label: string; status: Status; order: number };

/**
 * Each candidate's own status from `calculate`, unchanged. No minimum rule is
 * applied here; the invalid result has no candidates.
 */
export function sizeMarks(result: CalcResult): Readonly<Record<string, readonly SizeMark[]>> {
  if (result.kind !== "ok") return {};
  const out: Record<string, readonly SizeMark[]> = {};
  for (const [set, list] of Object.entries(result.candidates)) {
    out[set] = list.map((c) => ({ key: c.key, label: c.label, status: c.status, order: c.order }));
  }
  return out;
}
