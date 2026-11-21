import * as fc from "fast-check";
import type { Fields } from "../../../../dead-circuit-check/src/logic/fields";
import { checkedPaths, oraclePasses, realData, storedNames } from "./oracle";
import type { CalcEntry, OracleData } from "./oracle";

// Generators built from the data at run time. No data value is typed here.

function pick<T>(list: readonly T[], what: string): fc.Arbitrary<T> {
  if (list.length === 0) throw new Error(`the data holds no ${what}`);
  return fc.constantFrom(...list);
}

// ---- Calculator ids --------------------------------------------------------

export function calcIdsOf(data: OracleData = realData()): string[] {
  return data.calculators.map((c) => c.dataSet.calcId);
}

export function arbCalcId(data: OracleData = realData()): fc.Arbitrary<string> {
  return pick(calcIdsOf(data), "calculators");
}

/** A calculator id that no data set uses, including near misses of real ids. */
export function arbAbsentCalcId(data: OracleData = realData()): fc.Arbitrary<string> {
  const used = new Set(calcIdsOf(data));
  const near = arbCalcId(data).chain((id) =>
    fc.oneof(
      fc.constant(id.toUpperCase()),
      fc.constant(id.slice(0, Math.max(1, id.length - 1))),
      fc.constant(`${id}x`),
      fc.constant(` ${id}`),
    ),
  );
  return fc
    .oneof(near, fc.string({ minLength: 1, maxLength: 30 }))
    .filter((s) => s.length > 0 && !used.has(s));
}

// ---- Key paths -------------------------------------------------------------

export function arbCheckedPath(data: OracleData = realData()): fc.Arbitrary<{ calcId: string; key: string }> {
  return pick(checkedPaths(data), "checked value paths");
}

/** Interior node paths: each proper prefix of a checked path that is not itself an item. */
export function interiorPaths(data: OracleData = realData()): Array<{ calcId: string; key: string }> {
  const itemPaths = new Set(checkedPaths(data).map((p) => `${p.calcId}\u0000${p.key}`));
  const out = new Map<string, { calcId: string; key: string }>();
  for (const { calcId, key } of checkedPaths(data)) {
    const parts = key.split(".");
    for (let n = 1; n < parts.length; n += 1) {
      const prefix = parts.slice(0, n).join(".");
      const id = `${calcId}\u0000${prefix}`;
      if (!itemPaths.has(id)) out.set(id, { calcId, key: prefix });
    }
  }
  return [...out.values()];
}

/** Keys that must not resolve: inherited names, empty segments, wildcards, padding, case changes, interior nodes. */
export function arbKeyVariation(data: OracleData = realData()): fc.Arbitrary<{ calcId: string; key: string }> {
  const inherited = ["constructor", "__proto__", "toString", "hasOwnProperty", "prototype"];
  return arbCheckedPath(data).chain(({ calcId, key }) => {
    const variants = [
      key.toUpperCase(),
      ` ${key}`,
      `${key} `,
      `${key}.`,
      `.${key}`,
      `${key}..${key}`,
      `${key}.*`,
      `*`,
      ...inherited.map((name) => `${key}.${name}`),
      ...inherited,
    ].filter((v) => v !== key);
    return pick(variants, "key variations").map((variant) => ({ calcId, key: variant }));
  });
}

/** A random key that no data set holds at that path. */
export function arbAbsentKey(data: OracleData = realData()): fc.Arbitrary<string> {
  const known = new Set(checkedPaths(data).map((p) => p.key));
  return fc.string({ minLength: 1, maxLength: 30 }).filter((s) => !known.has(s));
}

// ---- Fields ----------------------------------------------------------------

type FieldSpec = {
  name: string;
  type: "number" | "string" | "select";
  options: readonly string[];
  range: { min: number; max: number } | undefined;
};

function rangeFor(entry: CalcEntry, name: string): { min: number; max: number } | undefined {
  const ranges = entry.dataSet.ranges as Readonly<Record<string, { min: number; max: number }>>;
  const group = name.split(".")[0];
  return ranges[name] ?? ranges[group];
}

export function fieldSpecs(entry: CalcEntry): FieldSpec[] {
  return entry.plugin.inputs.map((input) => ({
    name: input.name,
    type: input.type,
    options: input.options ?? [],
    range: input.type === "number" ? rangeFor(entry, input.name) : undefined,
  }));
}

function entryOf(data: OracleData, calcId: string): CalcEntry {
  const entry = data.calculators.find((c) => c.dataSet.calcId === calcId);
  if (entry === undefined) throw new Error("unknown calculator id");
  return entry;
}

function arbNumberIn(range: { min: number; max: number } | undefined): fc.Arbitrary<number> {
  const min = Math.max(0, range?.min ?? 0);
  const max = Math.max(min, range?.max ?? min + 20);
  return fc.integer({ min, max });
}

/** Fields built from the data set's own choices and ranges. Optional fields may be left out. */
export function arbValidFields(calcId: string, data: OracleData = realData()): fc.Arbitrary<Fields> {
  const specs = fieldSpecs(entryOf(data, calcId));
  const parts: Record<string, fc.Arbitrary<string | number | undefined>> = {};
  for (const spec of specs) {
    const value: fc.Arbitrary<string | number> =
      spec.type === "select"
        ? pick(spec.options, `choices for ${spec.name}`)
        : spec.type === "number"
          ? arbNumberIn(spec.range)
          : fc.string({ maxLength: 20 });
    parts[spec.name] = fc.oneof({ weight: 4, arbitrary: value }, { weight: 1, arbitrary: fc.constant(undefined) });
  }
  return fc.record(parts).map((record) => {
    const out: Record<string, string | number> = {};
    for (const [k, v] of Object.entries(record)) if (v !== undefined) out[k] = v;
    return out;
  });
}

/** Fields that break the calculator's field rules: out of range, wrong type, or an unknown key. */
export function arbInvalidFields(calcId: string, data: OracleData = realData()): fc.Arbitrary<Fields> {
  const entry = entryOf(data, calcId);
  const specs = fieldSpecs(entry);
  const names = new Set(specs.map((s) => s.name));
  const base = arbValidFields(calcId, data);

  const outOfRange = base.chain((fields) => {
    const numeric = specs.filter((s) => s.type === "number");
    if (numeric.length === 0) return fc.constant({ ...fields });
    return fc
      .tuple(pick(numeric, "number fields"), fc.integer({ min: 1, max: 10_000 }), fc.boolean())
      .map(([spec, distance, above]) => {
        const min = spec.range?.min ?? 0;
        const max = spec.range?.max ?? min;
        return { ...fields, [spec.name]: above ? max + distance : min - distance };
      });
  });
  const wrongType = base.chain((fields) =>
    pick(specs, "fields").chain((spec) =>
      (spec.type === "number"
        ? fc.string({ minLength: 1, maxLength: 10 }).filter((s) => Number.isNaN(Number(s)) || s.trim() === "")
        : fc.integer()
      ).map((value) => ({ ...fields, [spec.name]: value as string | number })),
    ),
  );
  const unknownKey = base.chain((fields) =>
    fc
      .tuple(
        fc.string({ minLength: 1, maxLength: 20 }).filter((k) => !names.has(k) && k !== "__proto__"),
        fc.oneof(fc.string({ maxLength: 10 }), fc.integer()),
      )
      .map(([key, value]) => ({ ...fields, [key]: value })),
  );
  return fc.oneof(outOfRange, wrongType, unknownKey);
}

// ---- Names -----------------------------------------------------------------

/** A name stored in a source group (flags applied). */
export function arbStoredName(data: OracleData = realData()): fc.Arbitrary<string> {
  return pick(storedNames(data, true), "stored names");
}

/** A name stored somewhere, flags ignored. */
export function arbAnyStoredName(data: OracleData = realData()): fc.Arbitrary<string> {
  return pick(storedNames(data, false), "names");
}

const SPACES = [" ", "\t", "\n", "\u00a0", "\u2003", "\u3000"];

export function arbPadding(): fc.Arbitrary<string> {
  return fc.array(fc.constantFrom(...SPACES), { maxLength: 4 }).map((parts) => parts.join(""));
}

/** A stored name with white space added at both ends only. */
export function arbPaddedName(data: OracleData = realData()): fc.Arbitrary<{ stored: string; padded: string }> {
  return fc
    .tuple(arbStoredName(data), arbPadding(), arbPadding())
    .map(([stored, left, right]) => ({ stored, padded: `${left}${stored}${right}` }));
}

/**
 * A string that differs from a stored name by a case change, a truncation, an
 * inner edit, or a one-character change, and is not itself a stored name.
 */
export function arbNearMissName(data: OracleData = realData()): fc.Arbitrary<string> {
  const stored = new Set(storedNames(data, false));
  return arbAnyStoredName(data)
    .chain((name) =>
      fc.oneof(
        fc.constant(name.toUpperCase()),
        fc.constant(name.toLowerCase()),
        fc.integer({ min: 1, max: Math.max(1, name.length - 1) }).map((n) => name.slice(0, name.length - n)),
        fc.integer({ min: 0, max: Math.max(0, name.length - 1) }).map((i) => `${name.slice(0, i)}${name[i] === "~" ? "^" : "~"}${name.slice(i + 1)}`),
        fc.integer({ min: 1, max: Math.max(1, name.length - 1) }).map((i) => `${name.slice(0, i)} ${name.slice(i)}`),
        fc.constant(`${name}~`),
      ),
    )
    .filter((s) => s.trim().length > 0 && !stored.has(s) && !stored.has(s.trim()));
}

/** A random string that is not a stored name, with or without padding. */
export function arbAbsentName(data: OracleData = realData()): fc.Arbitrary<string> {
  const stored = new Set(storedNames(data, false));
  return fc
    .string({ minLength: 1, maxLength: 40 })
    .filter((s) => s.trim().length > 0 && !stored.has(s.trim()));
}

// ---- Editions --------------------------------------------------------------

export function supportedEditions(data: OracleData = realData()): number[] {
  return [...new Set(data.namesFiles.map((f) => f.edition))].sort((a, b) => a - b);
}

export function arbEdition(data: OracleData = realData()): fc.Arbitrary<number> {
  return pick(supportedEditions(data), "editions");
}

/** A number that no names file uses as its edition. */
export function arbUnsupportedEdition(data: OracleData = realData()): fc.Arbitrary<number> {
  const used = new Set(supportedEditions(data));
  return fc.oneof(fc.integer({ min: -5, max: 5000 }), fc.double({ noNaN: true })).filter((n) => !used.has(n));
}

// ---- Gate-aware pickers ----------------------------------------------------

export function passingCalcIds(data: OracleData = realData()): string[] {
  return data.calculators.filter((c) => oraclePasses(c.dataSet)).map((c) => c.dataSet.calcId);
}
