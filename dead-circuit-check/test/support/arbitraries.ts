// Arbitraries for the three calculators. Built from the FICTIONAL fixtures only; no NEC value lives here.
// Each calculator gets valid, boundary, and invalid field sets. Valid and boundary sets are
// accepted by the calculator's parseFields; invalid sets are returned as `invalid` by calculate.

import * as fc from "fast-check";
import type { BoxFillDataSet, ConduitFillDataSet, MotorDataSet } from "../../src/data/types";
import { buildBoxFill } from "../../src/logic/calc/boxFill";
import { buildConduitFill } from "../../src/logic/calc/conduitFill";
import { buildMotor } from "../../src/logic/calc/motor";
import { toFields as boxToFields } from "../../src/logic/calc/boxFill";
import { toFields as conduitToFields } from "../../src/logic/calc/conduitFill";
import { toFields as motorToFields } from "../../src/logic/calc/motor";
import type { Fields } from "../../src/logic/fields";
import type { CalculatorEntry } from "../../src/logic/registry";
import { fictionalBoxFill } from "../fixtures/fictionalBoxFill";
import { fictionalConduit } from "../fixtures/fictionalConduit";
import { fictionalMotor } from "../fixtures/fictionalMotor";

/** The three fictional Data_Sets, re-exported so tests need one import. */
export const fixtures = {
  boxFill: fictionalBoxFill,
  conduit: fictionalConduit,
  motor: fictionalMotor,
} as const;

/** One calculator's field arbitraries. */
export type FieldArbitraries = {
  /** Fields the calculator accepts. */
  valid: fc.Arbitrary<Fields>;
  /** Edge-case fields the calculator accepts. */
  boundary: fc.Arbitrary<Fields>;
  /** Fields the calculator returns as invalid (no throw). */
  invalid: fc.Arbitrary<Fields>;
};

// ---------------------------------------------------------------------------
// Shared helpers
// ---------------------------------------------------------------------------

const BAD_NUMBERS: readonly (number | string)[] = [
  Number.NaN,
  Number.POSITIVE_INFINITY,
  Number.NEGATIVE_INFINITY,
  "abc",
  -1,
  1.5,
];

const arbBadNumber = fc.constantFrom(...BAD_NUMBERS);
/** Bad for a field that allows decimals (a nameplate): drops the non-integer entry. */
const arbBadDecimal = fc.constantFrom(...BAD_NUMBERS.filter((n) => n !== 1.5));

const pick = <T>(items: readonly T[]): fc.Arbitrary<T> => fc.constantFrom(...items);

const without = (fields: Fields, key: string): Fields => {
  const copy: Record<string, string | number> = { ...fields };
  delete copy[key];
  return copy;
};

const withField = (fields: Fields, key: string, value: string | number): Fields => ({
  ...fields,
  [key]: value,
});

// ---------------------------------------------------------------------------
// Box fill
// ---------------------------------------------------------------------------

type BoxCounts = Record<string, number>;

function boxParts(ds: BoxFillDataSet) {
  const sizes = Object.keys(ds.conductorSizes);
  const boxes = Object.keys(ds.boxes);
  const rangeMax = (group: "conductors" | "devices" | "grounds") => ds.ranges[group]?.max ?? 10;
  const threshold = ds.rules?.grounds.thresholdCount.value ?? 4;
  const countsArb = (group: "conductors" | "devices" | "grounds"): fc.Arbitrary<BoxCounts> =>
    fc
      .tuple(...sizes.map(() => fc.integer({ min: 0, max: rangeMax(group) })))
      .map((nums) => Object.fromEntries(sizes.map((k, i) => [k, nums[i]])));
  const zeros = (): BoxCounts => Object.fromEntries(sizes.map((k) => [k, 0]));
  /** Clamps with no conductors is invalid by rule, so add one conductor when clamps are present. */
  const withConductorForClamps = <T extends { clamps: string; conductors: BoxCounts }>(input: T): T =>
    input.clamps === "present" && Object.values(input.conductors).every((n) => n === 0)
      ? { ...input, conductors: { ...input.conductors, [sizes[0]]: 1 } }
      : input;
  return { sizes, boxes, rangeMax, threshold, countsArb, zeros, withConductorForClamps };
}

export function boxFillArbitraries(ds: BoxFillDataSet = fictionalBoxFill): FieldArbitraries {
  const { sizes, boxes, rangeMax, threshold, countsArb, zeros, withConductorForClamps } = boxParts(ds);

  const valid = fc
    .record({
      box: pick(boxes),
      clamps: pick(["none", "present"] as const),
      conductors: countsArb("conductors"),
      devices: countsArb("devices"),
      grounds: countsArb("grounds"),
    })
    .map((input) => boxToFields(withConductorForClamps(input)));

  // Ground totals just under, at, and across the threshold, placed on one size.
  const groundTotals = [0, 1, threshold - 1, threshold, threshold + 1, threshold + 2]
    .filter((n) => n >= 0 && n <= rangeMax("grounds"));
  const boundary = fc.oneof(
    // Every count zero, no clamps.
    fc.record({ box: pick(boxes) }).map((r) =>
      boxToFields({ ...r, clamps: "none", conductors: zeros(), devices: zeros(), grounds: zeros() }),
    ),
    // Clamps with exactly one conductor and nothing else.
    fc.record({ box: pick(boxes), size: pick(sizes) }).map(({ box, size }) =>
      boxToFields({
        box,
        clamps: "present",
        conductors: { ...zeros(), [size]: 1 },
        devices: zeros(),
        grounds: zeros(),
      }),
    ),
    // No conductors, with devices and grounds only.
    fc.record({ box: pick(boxes), size: pick(sizes) }).map(({ box, size }) =>
      boxToFields({
        box,
        clamps: "none",
        conductors: zeros(),
        devices: { ...zeros(), [size]: 1 },
        grounds: { ...zeros(), [size]: 1 },
      }),
    ),
    // Ground count at and across the threshold, on one size.
    fc
      .record({
        box: pick(boxes),
        clamps: pick(["none", "present"] as const),
        size: pick(sizes),
        total: pick(groundTotals),
        conductors: countsArb("conductors"),
        devices: countsArb("devices"),
      })
      .map(({ size, total, ...rest }) =>
        boxToFields(withConductorForClamps({ ...rest, grounds: { ...zeros(), [size]: total } })),
      ),
    // Every count at its range maximum.
    fc.record({ box: pick(boxes), clamps: pick(["none", "present"] as const) }).map((r) =>
      boxToFields({
        ...r,
        conductors: Object.fromEntries(sizes.map((k) => [k, rangeMax("conductors")])),
        devices: Object.fromEntries(sizes.map((k) => [k, rangeMax("devices")])),
        grounds: Object.fromEntries(sizes.map((k) => [k, rangeMax("grounds")])),
      }),
    ),
  );

  const countField = (group: string, size: string) => `${group}.${size}`;
  const invalid = fc
    .tuple(
      valid,
      fc.oneof(
        fc.constant({ kind: "missing-box" as const }),
        fc.constant({ kind: "bad-box" as const }),
        fc.constant({ kind: "bad-clamps" as const }),
        fc.constant({ kind: "unknown-key" as const }),
        fc.constant({ kind: "clamps-no-conductors" as const }),
        fc.record({
          kind: fc.constant("bad-count" as const),
          group: pick(["conductors", "devices", "grounds"] as const),
          size: pick(sizes),
          value: arbBadNumber,
        }),
        fc.record({
          kind: fc.constant("over-range" as const),
          group: pick(["conductors", "devices", "grounds"] as const),
          size: pick(sizes),
        }),
      ),
    )
    .map(([fields, m]): Fields => {
      switch (m.kind) {
        case "missing-box":
          return without(fields, "box");
        case "bad-box":
          return withField(fields, "box", "not-a-listed-box");
        case "bad-clamps":
          return withField(fields, "clamps", "maybe");
        case "unknown-key":
          return withField(fields, "bogus-field", 1);
        case "clamps-no-conductors": {
          const cleared: Record<string, string | number> = { ...fields, clamps: "present" };
          for (const k of sizes) cleared[countField("conductors", k)] = 0;
          return cleared;
        }
        case "bad-count":
          return withField(fields, countField(m.group, m.size), m.value);
        case "over-range":
          return withField(fields, countField(m.group, m.size), rangeMax(m.group) + 1);
      }
    });

  return { valid, boundary, invalid };
}

// ---------------------------------------------------------------------------
// Conduit fill
// ---------------------------------------------------------------------------

function conduitParts(ds: ConduitFillDataSet) {
  const sizes = Object.keys(ds.conductors);
  const conduits = Object.keys(ds.conduits);
  const maxTotal = ds.rules?.maxTotalCount.value ?? 30;
  const perSizeMax = Math.max(1, Math.floor(maxTotal / Math.max(1, sizes.length)));
  return { sizes, conduits, maxTotal, perSizeMax };
}

const countsFor = (sizes: readonly string[], entries: Record<string, number>) =>
  Object.fromEntries(sizes.map((k) => [k, entries[k] ?? 0]));

export function conduitArbitraries(ds: ConduitFillDataSet = fictionalConduit): FieldArbitraries {
  const { sizes, conduits, maxTotal, perSizeMax } = conduitParts(ds);

  const valid = fc
    .record({
      conduit: pick(conduits),
      nums: fc.tuple(...sizes.map(() => fc.integer({ min: 0, max: perSizeMax }))),
    })
    .map(({ conduit, nums }) => {
      const counts = Object.fromEntries(sizes.map((k, i) => [k, nums[i]]));
      if (nums.every((n) => n === 0)) counts[sizes[0]] = 1;
      return conduitToFields({ conduit, counts });
    });

  // Total count of 1, 2, and above 2; one size versus mixed sizes; the data maximum.
  const single = fc
    .record({
      conduit: pick(conduits),
      size: pick(sizes),
      total: pick([1, 2, 3, 4, Math.min(maxTotal, 30)]),
    })
    .map(({ conduit, size, total }) =>
      conduitToFields({ conduit, counts: countsFor(sizes, { [size]: total }) }),
    );
  const mixed = fc
    .record({
      conduit: pick(conduits),
      a: pick(sizes),
      b: pick(sizes),
      countA: fc.integer({ min: 1, max: Math.max(1, perSizeMax) }),
      countB: fc.integer({ min: 1, max: Math.max(1, perSizeMax) }),
    })
    .filter(({ a, b }) => a !== b)
    .map(({ conduit, a, b, countA, countB }) =>
      conduitToFields({ conduit, counts: countsFor(sizes, { [a]: countA, [b]: countB }) }),
    );
  // Exactly two conductors of mixed sizes (total 2).
  const mixedTwo = fc
    .record({ conduit: pick(conduits), a: pick(sizes), b: pick(sizes) })
    .filter(({ a, b }) => a !== b)
    .map(({ conduit, a, b }) =>
      conduitToFields({ conduit, counts: countsFor(sizes, { [a]: 1, [b]: 1 }) }),
    );
  // Zero counts written out beside one counted size.
  const explicitZeros = fc
    .record({ conduit: pick(conduits), size: pick(sizes) })
    .map(({ conduit, size }) =>
      conduitToFields({ conduit, counts: countsFor(sizes, { [size]: 1 }) }),
    );
  const boundary = fc.oneof(single, mixed, mixedTwo, explicitZeros);

  const invalid = fc
    .tuple(
      valid,
      fc.oneof(
        fc.constant({ kind: "missing-conduit" as const }),
        fc.constant({ kind: "bad-conduit" as const }),
        fc.constant({ kind: "unknown-key" as const }),
        fc.constant({ kind: "all-zero" as const }),
        fc.constant({ kind: "over-total" as const }),
        fc.record({ kind: fc.constant("bad-count" as const), size: pick(sizes), value: arbBadNumber }),
      ),
      pick(conduits),
    )
    .map(([fields, m, conduit]): Fields => {
      switch (m.kind) {
        case "missing-conduit":
          return without(fields, "conduit");
        case "bad-conduit":
          return withField(fields, "conduit", "not-a-listed-conduit");
        case "unknown-key":
          return withField(fields, "bogus-field", 1);
        case "all-zero":
          return conduitToFields({ conduit, counts: countsFor(sizes, {}) });
        case "over-total": {
          // Spread maxTotal + 1 over the sizes, each within its own field range.
          const counts: Record<string, number> = {};
          let left = maxTotal + 1;
          const each = Math.ceil(left / sizes.length);
          for (const k of sizes) {
            const n = Math.min(each, left);
            counts[k] = n;
            left -= n;
          }
          return conduitToFields({ conduit, counts });
        }
        case "bad-count":
          return withField(fields, `conductors.${m.size}`, m.value);
      }
    });

  return { valid, boundary, invalid };
}

/**
 * Round-up cases: a modified copy of the Data_Set where one conductor size has an area that
 * divides the allowed area into whole + fraction, with the fraction just below the threshold
 * or exactly at it. `expectRoundUp` is true when the fraction is at the threshold.
 */
export type RoundUpCase = {
  ds: ConduitFillDataSet;
  fields: Fields;
  expectRoundUp: boolean;
};

export function conduitRoundUpCases(ds: ConduitFillDataSet = fictionalConduit): fc.Arbitrary<RoundUpCase> {
  const { sizes, conduits } = conduitParts(ds);
  const threshold = ds.rules?.roundUp.threshold.value ?? 0.5;
  return fc
    .record({
      conduit: pick(conduits),
      size: pick(sizes),
      whole: fc.integer({ min: 1, max: 6 }),
      atThreshold: fc.boolean(),
    })
    .map(({ conduit, size, whole, atThreshold }) => {
      // Binary-friendly area 2 keeps allowed = 2 * (whole + fraction) exact for a quarter-step fraction.
      const fraction = atThreshold ? threshold : Math.max(0, threshold - 0.25);
      const area = 2;
      const allowed = area * (whole + fraction);
      const tv = (n: number, source: string) => ({ value: n, source, nfpa_checked: false });
      const patched: ConduitFillDataSet = {
        ...ds,
        conductors: {
          ...ds.conductors,
          [size]: { ...ds.conductors[size], area: tv(area, "FICTIONAL round-up case") },
        },
        conduits: {
          ...ds.conduits,
          [conduit]: {
            ...ds.conduits[conduit],
            areas: {
              oneWire: tv(allowed, "FICTIONAL round-up case"),
              twoWires: tv(allowed, "FICTIONAL round-up case"),
              overTwo: tv(allowed, "FICTIONAL round-up case"),
            },
          },
        },
      };
      // Count right at the held count and one above it, so both sides of the line show.
      const held = atThreshold ? whole + 1 : whole;
      return {
        ds: patched,
        fields: conduitToFields({ conduit, counts: countsFor(sizes, { [size]: held }) }),
        expectRoundUp: atThreshold,
      };
    });
}

// ---------------------------------------------------------------------------
// Motor
// ---------------------------------------------------------------------------

export function motorArbitraries(ds: MotorDataSet = fictionalMotor): FieldArbitraries {
  const conductors = Object.keys(ds.conductors);
  const breakers = Object.keys(ds.breakerSizes);
  const rows = ds.tableCurrents.map((r) => ({ motor: r.motor, voltage: r.voltage, phase: r.phase }));
  const nameMax = ds.ranges.nameplate?.max ?? 500;
  const nameMin = Math.max(0, ds.ranges.nameplate?.min ?? 0);

  const optionalKey = (keys: readonly string[]) =>
    fc.oneof(fc.constant<string | null>(null), pick(keys));
  const base = (nameplate: fc.Arbitrary<number | null>) =>
    fc
      .record({
        row: pick(rows),
        nameplate,
        chosenConductor: optionalKey(conductors),
        chosenBreaker: optionalKey(breakers),
      })
      .map(({ row, ...rest }) => motorToFields({ ...row, ...rest }));

  const valid = base(
    fc.oneof(
      fc.constant<number | null>(null),
      fc.integer({ min: nameMin * 10, max: nameMax * 10 }).map((n) => n / 10),
    ),
  );

  // Nameplate absent, at each end of its range, and equal to a table current.
  const boundary = base(
    fc.oneof(
      fc.constant<number | null>(null),
      fc.constant<number | null>(nameMin),
      fc.constant<number | null>(nameMax),
      pick(ds.tableCurrents.map((r) => r.current.value)),
    ),
  );

  const invalid = fc
    .tuple(
      valid,
      fc.oneof(
        fc.constant({ kind: "missing-motor" as const }),
        fc.constant({ kind: "bad-voltage" as const }),
        fc.constant({ kind: "bad-phase" as const }),
        fc.constant({ kind: "bad-conductor" as const }),
        fc.constant({ kind: "bad-breaker" as const }),
        fc.constant({ kind: "unknown-key" as const }),
        fc.constant({ kind: "over-range" as const }),
        fc.record({ kind: fc.constant("bad-nameplate" as const), value: arbBadDecimal }),
      ),
    )
    .map(([fields, m]): Fields => {
      switch (m.kind) {
        case "missing-motor":
          return without(fields, "motor");
        case "bad-voltage":
          return withField(fields, "voltage", "not-a-listed-voltage");
        case "bad-phase":
          return withField(fields, "phase", "not-a-listed-phase");
        case "bad-conductor":
          return withField(fields, "chosenConductor", "not-a-listed-conductor");
        case "bad-breaker":
          return withField(fields, "chosenBreaker", "not-a-listed-breaker");
        case "unknown-key":
          return withField(fields, "bogus-field", 1);
        case "over-range":
          return withField(fields, "nameplate", nameMax + 1);
        case "bad-nameplate":
          return withField(fields, "nameplate", m.value);
      }
    });

  return { valid, boundary, invalid };
}

// ---------------------------------------------------------------------------
// Random Data_Sets and entry lists
// ---------------------------------------------------------------------------

/**
 * Copies a value, replacing every `nfpa_checked` flag with `nfpaFor()`.
 * Table values and checked values are the only objects with that key.
 */
function reflag<T>(value: T, nfpaFor: () => boolean): T {
  if (Array.isArray(value)) return value.map((v) => reflag(v, nfpaFor)) as unknown as T;
  if (value !== null && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = k === "nfpa_checked" ? nfpaFor() : reflag(v, nfpaFor);
    }
    return out as T;
  }
  return value;
}

/** Fixture Data_Set with random `nfpa_checked` on each table value and random `founder_checked`. */
function arbFlagged<T extends { founder_checked: boolean }>(ds: T): fc.Arbitrary<T> {
  return fc
    .record({ founder: fc.boolean(), flags: fc.array(fc.boolean(), { minLength: 1, maxLength: 64 }) })
    .map(({ founder, flags }) => {
      let i = 0;
      const next = () => flags[i++ % flags.length];
      return { ...reflag(ds, next), founder_checked: founder };
    });
}

export const arbBoxFillDataSet = arbFlagged(fictionalBoxFill);
export const arbConduitDataSet = arbFlagged(fictionalConduit);
export const arbMotorDataSet = arbFlagged(fictionalMotor);

/** Random lists of calculator entries (box, conduit, motor) with unique ids. */
export const arbCalculatorEntries: fc.Arbitrary<CalculatorEntry[]> = fc
  .array(
    fc.oneof(
      arbBoxFillDataSet.map((dataSet) => ({ kind: "box" as const, dataSet })),
      arbConduitDataSet.map((dataSet) => ({ kind: "conduit" as const, dataSet })),
      arbMotorDataSet.map((dataSet) => ({ kind: "motor" as const, dataSet })),
    ),
    { minLength: 0, maxLength: 6 },
  )
  .map((items) =>
    items.map((item, i): CalculatorEntry => {
      const calcId = `${item.dataSet.calcId}-${i}`;
      switch (item.kind) {
        case "box": {
          const dataSet = { ...item.dataSet, calcId };
          return { plugin: buildBoxFill(dataSet), dataSet };
        }
        case "conduit": {
          const dataSet = { ...item.dataSet, calcId };
          return { plugin: buildConduitFill(dataSet), dataSet };
        }
        case "motor": {
          const dataSet = { ...item.dataSet, calcId };
          return { plugin: buildMotor(dataSet), dataSet };
        }
      }
    }),
  );
