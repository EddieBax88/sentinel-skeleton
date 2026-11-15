// Box fill calculator builder. Pure: no storage, clock, or random read.
// Every table value and rule value is read from the Data_Set by key. No NEC literal lives here.

import { defineCalcPlugin, validateCodeTrail } from "@sentinel/skeleton-core";
import type { CalcInput, CalcOutput, CalcPluginDef, CodeTrail, Invariant } from "@sentinel/skeleton-core";
import type { BoxFillDataSet, BoxFillRules, Key } from "../../data/types";
import {
  parseChoiceField,
  parseNumberField,
  rejectUnknownKeys,
} from "../fields";
import type { FieldMeta, Fields, ParseResult } from "../fields";
import type { Candidate, CalcResult, Status } from "./result";

type BoxFillPlugin = CalcPluginDef<Fields, CalcResult>;

export const WAITING_MESSAGE = "Waiting for founder data";

export const CLAMP_CHOICES = ["none", "present"] as const;
export type ClampChoice = (typeof CLAMP_CHOICES)[number];

export type BoxFillInput = {
  box: Key;
  clamps: ClampChoice;
  conductors: Readonly<Record<Key, number>>;
  devices: Readonly<Record<Key, number>>;
  grounds: Readonly<Record<Key, number>>;
};

const COUNT_GROUPS = ["conductors", "devices", "grounds"] as const;
type CountGroup = (typeof COUNT_GROUPS)[number];

const fieldName = (group: CountGroup, key: Key) => `${group}.${key}`;

const GROUP_LABELS: Record<CountGroup, string> = {
  conductors: "Conductors",
  devices: "Devices",
  grounds: "Equipment grounds",
};

/** Turns a typed input into the flat form values. */
export function toFields(input: BoxFillInput): Fields {
  const out: Record<string, string | number> = { box: input.box, clamps: input.clamps };
  for (const group of COUNT_GROUPS) {
    for (const [key, count] of Object.entries(input[group])) {
      out[fieldName(group, key)] = count;
    }
  }
  return out;
}

function isEmptyDataSet(ds: BoxFillDataSet): boolean {
  return (
    ds.rules === undefined ||
    Object.keys(ds.boxes).length === 0 ||
    Object.keys(ds.conductorSizes).length === 0
  );
}

function fieldMetas(ds: BoxFillDataSet): Record<string, FieldMeta> {
  const metas: Record<string, FieldMeta> = {
    box: { label: "Box", unit: "", optional: false },
    clamps: { label: "Clamps", unit: "", optional: false },
  };
  for (const group of COUNT_GROUPS) {
    const declared = ds.ranges[group];
    const range = declared
      ? { min: Math.max(0, declared.min), max: declared.max }
      : undefined;
    const unit = ds.fieldUnits?.[group] ?? "";
    for (const [key, size] of Object.entries(ds.conductorSizes)) {
      metas[fieldName(group, key)] = {
        label: `${GROUP_LABELS[group]}, ${size.label}`,
        unit,
        // A count that is not typed means zero.
        optional: true,
        ...(range ? { range } : {}),
      };
    }
  }
  return metas;
}

/** Parses form values into a typed input. Never throws. */
export function parseFields(ds: BoxFillDataSet, fields: Fields): ParseResult<BoxFillInput> {
  const metas = fieldMetas(ds);
  const sizeKeys = Object.keys(ds.conductorSizes);
  const allowed = ["box", "clamps"];
  for (const group of COUNT_GROUPS) for (const k of sizeKeys) allowed.push(fieldName(group, k));

  const unknown = rejectUnknownKeys(fields, allowed);
  if (!unknown.ok) return unknown;

  const box = parseChoiceField(fields, "box", Object.keys(ds.boxes), metas.box);
  if (!box.ok) return box;
  const clamps = parseChoiceField(fields, "clamps", CLAMP_CHOICES, metas.clamps);
  if (!clamps.ok) return clamps;

  const counts: Record<CountGroup, Record<Key, number>> = {
    conductors: {},
    devices: {},
    grounds: {},
  };
  for (const group of COUNT_GROUPS) {
    for (const key of sizeKeys) {
      const name = fieldName(group, key);
      const meta = metas[name];
      const n = parseNumberField(fields, name, meta);
      if (!n.ok) return n;
      const value = n.value ?? 0;
      if (!Number.isInteger(value) || value < 0) {
        return {
          ok: false,
          field: name,
          message: `${meta.label} must be a whole number, zero or more.`,
        };
      }
      counts[group][key] = value;
    }
  }
  return {
    ok: true,
    value: {
      box: box.value as Key,
      clamps: clamps.value as ClampChoice,
      conductors: counts.conductors,
      devices: counts.devices,
      grounds: counts.grounds,
    },
  };
}

// ---------------------------------------------------------------------------
// Math
// ---------------------------------------------------------------------------

/** Largest size by rank among sizes with a count above zero. First in key order wins a tie. */
function largestByRank(
  ds: BoxFillDataSet,
  counts: Readonly<Record<Key, number>>,
): Key | null {
  let best: Key | null = null;
  for (const key of Object.keys(ds.conductorSizes)) {
    if ((counts[key] ?? 0) <= 0) continue;
    if (best === null || ds.conductorSizes[key].rank.value > ds.conductorSizes[best].rank.value) {
      best = key;
    }
  }
  return best;
}

type Breakdown = { conductors: number; clamps: number; devices: number; grounds: number };

function amounts(ds: BoxFillDataSet, rules: BoxFillRules, input: BoxFillInput): Breakdown {
  const sizeKeys = Object.keys(ds.conductorSizes);
  const allowance = (k: Key) => ds.conductorSizes[k].allowance.value;

  let conductors = 0;
  let devices = 0;
  for (const k of sizeKeys) {
    conductors += (input.conductors[k] ?? 0) * allowance(k) * rules.conductors.allowancesEach.value;
    devices += (input.devices[k] ?? 0) * rules.devices.allowancesEach.value * allowance(k);
  }

  let clamps = 0;
  if (input.clamps === "present") {
    const largest = largestByRank(ds, input.conductors);
    if (largest !== null) clamps = rules.clamps.allowancesTotal.value * allowance(largest);
  }

  let grounds = 0;
  const totalGrounds = sizeKeys.reduce((sum, k) => sum + (input.grounds[k] ?? 0), 0);
  if (totalGrounds > 0) {
    const g = largestByRank(ds, input.grounds);
    if (g !== null) {
      const g1 = rules.grounds;
      grounds =
        g1.allowancesUpToThreshold.value * allowance(g) +
        Math.max(0, totalGrounds - g1.thresholdCount.value) *
          g1.fractionPerExtra.value *
          allowance(g);
    }
  }
  return { conductors, clamps, devices, grounds };
}

const invalid = (message: string, field?: string): CalcResult =>
  field === undefined ? { kind: "invalid", message } : { kind: "invalid", message, field };

function compute(ds: BoxFillDataSet, rules: BoxFillRules, input: BoxFillInput): CalcResult {
  const sizeKeys = Object.keys(ds.conductorSizes);
  const anyConductor = sizeKeys.some((k) => (input.conductors[k] ?? 0) > 0);
  if (input.clamps === "present" && !anyConductor) {
    return invalid(
      "Clamps need at least one conductor. Add a conductor count or choose no clamps.",
      "clamps",
    );
  }

  const parts = amounts(ds, rules, input);
  const needed = parts.conductors + parts.clamps + parts.devices + parts.grounds;
  const box = ds.boxes[input.box];
  const boxVolume = box.volume.value;
  if (!Number.isFinite(needed) || !Number.isFinite(boxVolume)) {
    return invalid("The data for this calculator has a value that is not a number.");
  }
  const remaining = boxVolume - needed;
  const overall: Status = needed > boxVolume ? "over" : "within";

  const numbers: Record<string, number> = { needed, boxVolume, remaining };
  const largestConductor = largestByRank(ds, input.conductors);
  if (largestConductor !== null) {
    numbers.largestConductorRank = ds.conductorSizes[largestConductor].rank.value;
  }

  const usedKeys: Record<string, string> = { box: input.box };
  for (const k of sizeKeys) {
    const used = COUNT_GROUPS.some((g) => (input[g][k] ?? 0) > 0);
    if (used) usedKeys[`conductor:${k}`] = k;
  }

  const boxCandidates: Candidate[] = Object.entries(ds.boxes)
    .map(([key, b]) => ({
      key,
      label: b.label,
      status: (b.volume.value >= needed ? "within" : "over") as Status,
      order: b.rank.value,
    }))
    .sort((a, b) => a.order - b.order);

  return {
    kind: "ok",
    calcId: ds.calcId,
    overall,
    parts: [{ id: "fill", label: ds.calcLabel, status: overall }],
    numbers,
    usedKeys,
    breakdown: { ...parts },
    candidates: { box: boxCandidates },
  };
}

// ---------------------------------------------------------------------------
// Builder
// ---------------------------------------------------------------------------

function buildInputs(ds: BoxFillDataSet): readonly [CalcInput, ...CalcInput[]] {
  const rest: CalcInput[] = [];
  for (const group of COUNT_GROUPS) {
    for (const key of Object.keys(ds.conductorSizes)) {
      rest.push({ name: fieldName(group, key), type: "number" });
    }
  }
  return [
    { name: "box", type: "select", options: Object.keys(ds.boxes) },
    { name: "clamps", type: "select", options: CLAMP_CHOICES },
    ...rest,
  ];
}

const OUTPUTS: readonly [CalcOutput, ...CalcOutput[]] = [
  { name: "needed", type: "number" },
  { name: "boxVolume", type: "number" },
  { name: "remaining", type: "number" },
  { name: "largestConductorRank", type: "number" },
  { name: "status", type: "string" },
];

function trailSet(ds: BoxFillDataSet): readonly [CodeTrail, ...CodeTrail[]] {
  const all: CodeTrail[] = [];
  if (ds.trails.index) all.push(ds.trails.index);
  all.push(ds.trails.toc);
  const valid = all.filter((t) => validateCodeTrail(t).ok);
  const chosen = valid.length > 0 ? valid : all;
  return chosen as unknown as readonly [CodeTrail, ...CodeTrail[]];
}

const near = (a: number, b: number) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));

export function buildBoxFill(ds: BoxFillDataSet): BoxFillPlugin {
  const calculate = (fields: Fields): CalcResult => {
    const rules = ds.rules;
    if (rules === undefined || isEmptyDataSet(ds)) return invalid(WAITING_MESSAGE);
    const parsed = parseFields(ds, fields);
    if (!parsed.ok) return invalid(parsed.message, parsed.field);
    return compute(ds, rules, parsed.value);
  };

  /** Runs `fn` only for a valid input with an ok output; otherwise the invariant holds vacuously. */
  const whenOk =
    (fn: (input: BoxFillInput, out: Extract<CalcResult, { kind: "ok" }>, rules: BoxFillRules) => boolean) =>
    (fields: Fields, out: CalcResult): boolean => {
      const rules = ds.rules;
      if (out.kind !== "ok" || rules === undefined) return true;
      const parsed = parseFields(ds, fields);
      if (!parsed.ok) return true;
      return fn(parsed.value, out, rules);
    };

  const sizeKeys = Object.keys(ds.conductorSizes);
  const allowance = (k: Key) => ds.conductorSizes[k].allowance.value;
  const sum = (input: BoxFillInput, group: CountGroup) =>
    sizeKeys.reduce((s, k) => s + (input[group][k] ?? 0), 0);
  const needed = (r: CalcResult) => (r.kind === "ok" ? r.numbers.needed : NaN);

  const invariants: readonly [Invariant<Fields, CalcResult>, ...Invariant<Fields, CalcResult>[]] = [
    {
      id: "zero-when-empty",
      description: "The volume needed is zero when every count is zero and no clamp is present.",
      check: whenOk((input, out) => {
        const allZero = COUNT_GROUPS.every((g) => sum(input, g) === 0);
        return !(allZero && input.clamps === "none") || out.numbers.needed === 0;
      }),
    },
    {
      id: "non-decreasing",
      description: "The volume needed does not decrease when any count increases by one.",
      check: whenOk((input, out) => {
        const base = toFields(input);
        for (const group of COUNT_GROUPS) {
          for (const k of sizeKeys) {
            const name = fieldName(group, k);
            const next = calculate({ ...base, [name]: (input[group][k] ?? 0) + 1 });
            if (next.kind === "ok" && needed(next) < out.numbers.needed - 1e-9) return false;
          }
        }
        return true;
      }),
    },
    {
      id: "total-is-sum",
      description: "The total equals the sum of the four category amounts.",
      check: whenOk((_input, out) => {
        const b = out.breakdown;
        if (!b) return false;
        return near(out.numbers.needed, b.conductors + b.clamps + b.devices + b.grounds);
      }),
    },
    {
      id: "conductors-amount",
      description: "The conductors amount equals the sum of each conductor's own-size allowance.",
      check: whenOk((input, out, rules) => {
        const expected = sizeKeys.reduce(
          (s, k) => s + (input.conductors[k] ?? 0) * allowance(k) * rules.conductors.allowancesEach.value,
          0,
        );
        return near(out.breakdown?.conductors ?? NaN, expected);
      }),
    },
    {
      id: "clamps-amount",
      description:
        "The clamps amount is zero with no clamps, and depends only on the largest conductor's rank when clamps are present.",
      check: whenOk((input, out, rules) => {
        const actual = out.breakdown?.clamps ?? NaN;
        if (input.clamps === "none") return actual === 0;
        const largest = largestByRank(ds, input.conductors);
        if (largest === null) return false;
        return near(actual, rules.clamps.allowancesTotal.value * allowance(largest));
      }),
    },
    {
      id: "devices-amount",
      description:
        "The devices amount equals, over sizes, the device count times the allowances per device times the size allowance.",
      check: whenOk((input, out, rules) => {
        const expected = sizeKeys.reduce(
          (s, k) => s + (input.devices[k] ?? 0) * rules.devices.allowancesEach.value * allowance(k),
          0,
        );
        return near(out.breakdown?.devices ?? NaN, expected);
      }),
    },
    {
      id: "grounds-amount",
      description:
        "The grounds amount is zero with no grounds, holds while the count stays at or below the threshold, and rises by the fraction at the largest ground size beyond it.",
      check: whenOk((input, out, rules) => {
        const total = sum(input, "grounds");
        const actual = out.breakdown?.grounds ?? NaN;
        if (total === 0) return actual === 0;
        const g = largestByRank(ds, input.grounds);
        if (g === null) return false;
        const next = calculate({
          ...toFields(input),
          [fieldName("grounds", g)]: (input.grounds[g] ?? 0) + 1,
        });
        if (next.kind !== "ok") return true;
        const delta = (next.breakdown?.grounds ?? NaN) - actual;
        return total + 1 <= rules.grounds.thresholdCount.value
          ? near(delta, 0)
          : near(delta, rules.grounds.fractionPerExtra.value * allowance(g));
      }),
    },
    {
      id: "status-matches-volume",
      description: "The status is over the limit if and only if the volume needed is greater than the box volume.",
      check: whenOk((_input, out) =>
        (out.overall === "over") === (out.numbers.needed > out.numbers.boxVolume),
      ),
    },
    {
      id: "order-independent",
      description: "The output is unchanged when the order of the item inputs changes.",
      check: (fields, out) => {
        const reversed = Object.fromEntries(Object.entries(fields).reverse());
        return JSON.stringify(calculate(reversed)) === JSON.stringify(out);
      },
    },
  ];

  const trails = trailSet(ds);

  return defineCalcPlugin<Fields, CalcResult>({
    id: ds.calcId,
    label: ds.calcLabel,
    inputs: buildInputs(ds),
    outputs: OUTPUTS,
    calculate,
    trails: () => trails,
    invariants,
  });
}
