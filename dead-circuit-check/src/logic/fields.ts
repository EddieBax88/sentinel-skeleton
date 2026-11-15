// Form field values, field metadata, and parse helpers. Pure: no storage, clock, or random read.

/** What the form holds. */
export type Fields = Readonly<Record<string, string | number>>;

export type FieldMeta = {
  label: string;
  /** Unit text shown beside the input; empty when the field has no unit. */
  unit: string;
  optional: boolean;
  /** Inclusive range for number fields. */
  range?: { min: number; max: number };
};

export type ParseOk<T> = { ok: true; value: T };
export type ParseFail = { ok: false; message: string; field: string };
export type ParseResult<T> = ParseOk<T> | ParseFail;

const fail = (field: string, message: string): ParseFail => ({ ok: false, message, field });

function labelOf(key: string, meta?: FieldMeta): string {
  return meta?.label ?? key;
}

/** Fails on any key that is not in the allowed list. */
export function rejectUnknownKeys(
  fields: Fields,
  allowed: readonly string[],
): ParseResult<true> {
  const known = new Set(allowed);
  for (const key of Object.keys(fields)) {
    if (!known.has(key)) return fail(key, `Unknown field: ${key}.`);
  }
  return { ok: true, value: true };
}

function toNumber(raw: string | number | undefined): number | null {
  if (raw === undefined) return null;
  if (typeof raw === "number") return raw;
  const text = raw.trim();
  if (text === "") return null;
  return Number(text);
}

/**
 * Parses one number field. Rejects missing (unless optional, which yields null),
 * non-finite, and out-of-range values.
 */
export function parseNumberField(
  fields: Fields,
  key: string,
  meta?: FieldMeta,
): ParseResult<number | null> {
  const n = toNumber(fields[key]);
  if (n === null) {
    if (meta?.optional) return { ok: true, value: null };
    return fail(key, `Enter a value for ${labelOf(key, meta)}.`);
  }
  if (!Number.isFinite(n)) return fail(key, `${labelOf(key, meta)} must be a number.`);
  if (meta?.range && (n < meta.range.min || n > meta.range.max)) {
    return fail(
      key,
      `${labelOf(key, meta)} must be between ${meta.range.min} and ${meta.range.max}.`,
    );
  }
  return { ok: true, value: n };
}

/** Parses a required number field; optional metadata is ignored here. */
export function parseRequiredNumber(
  fields: Fields,
  key: string,
  meta?: FieldMeta,
): ParseResult<number> {
  const r = parseNumberField(fields, key, meta ? { ...meta, optional: false } : undefined);
  if (!r.ok) return r;
  return { ok: true, value: r.value as number };
}

/** Parses a select field against its allowed keys. Optional and empty yields null. */
export function parseChoiceField(
  fields: Fields,
  key: string,
  allowed: readonly string[],
  meta?: FieldMeta,
): ParseResult<string | null> {
  const raw = fields[key];
  if (raw === undefined || raw === "") {
    if (meta?.optional) return { ok: true, value: null };
    return fail(key, `Choose a value for ${labelOf(key, meta)}.`);
  }
  const text = String(raw);
  if (!allowed.includes(text)) return fail(key, `${labelOf(key, meta)} has a choice that is not listed.`);
  return { ok: true, value: text };
}
