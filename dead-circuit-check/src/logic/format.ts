// Number display helpers. Pure. Display only: no calculator reads these.

const MAX_DECIMALS = 4;

/**
 * At most 4 decimal places, trailing zeros trimmed, no exponent for ordinary sizes.
 * Returns null for a value that is not a finite number, so a caller can leave the row out.
 */
export function formatNumber(n: number | null | undefined): string | null {
  if (typeof n !== "number" || !Number.isFinite(n)) return null;
  const fixed = n.toFixed(MAX_DECIMALS);
  const trimmed = fixed.includes(".") ? fixed.replace(/0+$/, "").replace(/\.$/, "") : fixed;
  return trimmed === "-0" ? "0" : trimmed;
}

/** "12.5 A". Returns null when the number cannot be shown. */
export function formatWithUnit(n: number | null | undefined, unit: string): string | null {
  const text = formatNumber(n);
  if (text === null) return null;
  return unit === "" ? text : `${text} ${unit}`;
}

/** Whole-number percent of a share (0.98 gives "98"). Returns null when the share is not finite. */
export function formatPercent(share: number | null | undefined): string | null {
  if (typeof share !== "number" || !Number.isFinite(share)) return null;
  const whole = Math.round(share * 100);
  return String(Object.is(whole, -0) ? 0 : whole);
}
