// Typed-number parsing and rounding comparison for the "Do the math" stage.
// Pure functions. No function here throws on any string input.

/** Plain decimal text only: no exponent, no "Infinity", no comma. */
const NUMBER_TEXT = /^\s*[+-]?(?:\d+\.?\d*|\.\d+)\s*$/;

export type ParsedNumber = { ok: true; value: number } | { ok: false; message: string };

export function parseTypedNumber(text: string): ParsedNumber {
  if (typeof text !== "string" || !NUMBER_TEXT.test(text)) {
    return { ok: false, message: "Type a number using digits and an optional decimal point." };
  }
  const value = Number(text.trim());
  if (!Number.isFinite(value)) {
    return { ok: false, message: "Type a smaller number." };
  }
  return { ok: true, value };
}

/** Round half away from zero to `decimals` places (integer 0..6). */
export function roundTo(x: number, decimals: number): number {
  const scaled = Number((Math.abs(x) * 10 ** decimals).toPrecision(15));
  return (Math.sign(x) * Math.round(scaled)) / 10 ** decimals;
}

export function sameNumber(typed: number, expected: number, decimals: number): boolean {
  return roundTo(typed, decimals) === roundTo(expected, decimals);
}
