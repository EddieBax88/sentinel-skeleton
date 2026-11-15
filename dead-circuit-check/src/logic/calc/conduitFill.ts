// Conduit_Fill_Calculator builder. Pure: no storage, clock, or random read.
// Every table value and Rule_Value comes from the Data_Set passed to the builder.
// No area is multiplied by a percent; the allowed area is the printed column area.

import { defineCalcPlugin } from "@sentinel/skeleton-core";
import type { CalcPluginDef } from "@sentinel/skeleton-core";
import type { ConduitFillDataSet } from "../../data/types";
import {
  parseChoiceField,
  parseNumberField,
  rejectUnknownKeys,
  type FieldMeta,
  type Fields,
  type ParseResult,
} from "../fields";
import type { Candidate, CalcResult, Status } from "./result";

export type ConduitInput = {
  readonly conduit: string;
  /** Count per conductor size key. Sizes with no entry count as zero. */
  readonly counts: Readonly<Record<string, number>>;
};

export type CalcPluginFor = CalcPluginDef<Fields, CalcResult>;

const WAITING = "Waiting for founder data.";
const CONDUCTOR_PREFIX = "conductors.";

type Column = "oneWire" | "twoWires" | "overTwo";

export type ConduitEval =
  | { kind: "invalid"; message: string; field?: string }
  | {
      kind: "ok";
      column: Column;
      totalCount: number;
      totalArea: number;
      allowedArea: number;
      remaining: number;
      fillShare: number;
      /** Present only when exactly one size has a count above zero. */
      holdCount?: number;
      status: Status;
      usedConductors: readonly string[];
    };

function isWaiting(ds: ConduitFillDataSet): boolean {
  return (
    ds.rules === undefined ||
    Object.keys(ds.conduits).length === 0 ||
    Object.keys(ds.conductors).length === 0
  );
}

function columnFor(n: number): Column {
  if (n === 1) return "oneWire";
  if (n === 2) return "twoWires";
  return "overTwo";
}

/**
 * Shared by the result and the candidate list, so the Live status and a
 * candidate status cannot differ.
 */
export function evaluateConduit(
  ds: ConduitFillDataSet,
  conduitKey: string,
  counts: Readonly<Record<string, number>>,
): ConduitEval {
  const rules = ds.rules;
  if (rules === undefined) return { kind: "invalid", message: WAITING };
  const conduit = ds.conduits[conduitKey];
  if (conduit === undefined) {
    return { kind: "invalid", message: "That conduit is not listed.", field: "conduit" };
  }
  const threshold = rules.roundUp.threshold.value;
  if (!Number.isFinite(threshold) || threshold < 0 || threshold > 1) {
    return { kind: "invalid", message: "The round-up setting in the data is out of range." };
  }

  // Walk in Data_Set key order so the result does not depend on input order.
  const used: string[] = [];
  let totalCount = 0;
  let totalArea = 0;
  for (const key of Object.keys(ds.conductors)) {
    const count = counts[key] ?? 0;
    if (count <= 0) continue;
    const area = ds.conductors[key].area.value;
    if (!Number.isFinite(area) || area <= 0) {
      return { kind: "invalid", message: "A conductor area in the data is not usable." };
    }
    used.push(key);
    totalCount += count;
    totalArea += count * area;
  }
  if (totalCount < 1) {
    return { kind: "invalid", message: "Enter at least one conductor.", field: "conductors" };
  }
  if (totalCount > rules.maxTotalCount.value) {
    return {
      kind: "invalid",
      message: `Total conductor count must be at most ${rules.maxTotalCount.value}.`,
      field: "conductors",
    };
  }

  const column = columnFor(totalCount);
  const allowedArea = conduit.areas[column].value;
  if (!Number.isFinite(allowedArea) || allowedArea <= 0) {
    return { kind: "invalid", message: "An allowed area in the data is not usable." };
  }

  let status: Status;
  let holdCount: number | undefined;
  if (used.length === 1) {
    const q = allowedArea / ds.conductors[used[0]].area.value;
    const whole = Math.floor(q);
    const frac = q - whole;
    holdCount = frac >= threshold ? whole + 1 : whole;
    status = totalCount > holdCount ? "over" : "within";
  } else {
    status = totalArea > allowedArea ? "over" : "within";
  }

  return {
    kind: "ok",
    column,
    totalCount,
    totalArea,
    allowedArea,
    remaining: allowedArea - totalArea,
    fillShare: totalArea / allowedArea,
    ...(holdCount !== undefined ? { holdCount } : {}),
    status,
    usedConductors: used,
  };
}

/** Field metadata for each input, read from the Data_Set. */
export function conduitFieldMeta(ds: ConduitFillDataSet): Record<string, FieldMeta> {
  const maxTotal = ds.rules?.maxTotalCount.value ?? 0;
  const meta: Record<string, FieldMeta> = {
    conduit: { label: "Conduit", unit: "", optional: false },
  };
  for (const [key, entry] of Object.entries(ds.conductors)) {
    const name = CONDUCTOR_PREFIX + key;
    meta[name] = {
      label: entry.label,
      unit: ds.fieldUnits?.[name] ?? ds.fieldUnits?.conductors ?? "",
      optional: true,
      range: ds.ranges[name] ?? ds.ranges.conductors ?? { min: 0, max: maxTotal },
    };
  }
  return meta;
}

/** Typed input to form fields. */
export function toFields(input: ConduitInput): Fields {
  const out: Record<string, string | number> = { conduit: input.conduit };
  for (const [key, count] of Object.entries(input.counts)) {
    out[CONDUCTOR_PREFIX + key] = count;
  }
  return out;
}

/** Form fields to typed input. Rejects missing, non-finite, out-of-range, and unknown-key values. */
export function parseFields(
  ds: ConduitFillDataSet,
  fields: Fields,
): ParseResult<ConduitInput> {
  const meta = conduitFieldMeta(ds);
  const unknown = rejectUnknownKeys(fields, Object.keys(meta));
  if (!unknown.ok) return unknown;
  const conduit = parseChoiceField(fields, "conduit", Object.keys(ds.conduits), meta.conduit);
  if (!conduit.ok) return conduit;
  const counts: Record<string, number> = {};
  for (const key of Object.keys(ds.conductors)) {
    const name = CONDUCTOR_PREFIX + key;
    const n = parseNumberField(fields, name, meta[name]);
    if (!n.ok) return n;
    const value = n.value ?? 0;
    if (!Number.isInteger(value)) {
      return { ok: false, field: name, message: `${meta[name].label} must be a whole number.` };
    }
    counts[key] = value;
  }
  return { ok: true, value: { conduit: conduit.value as string, counts } };
}

export function buildConduitFill(ds: ConduitFillDataSet): CalcPluginFor {
  const calculate = (fields: Fields): CalcResult => {
    if (isWaiting(ds)) return { kind: "invalid", message: WAITING };
    const parsed = parseFields(ds, fields);
    if (!parsed.ok) return { kind: "invalid", message: parsed.message, field: parsed.field };
    const { conduit, counts } = parsed.value;
    const ev = evaluateConduit(ds, conduit, counts);
    if (ev.kind === "invalid") return ev;

    const chosen = ds.conduits[conduit];
    const candidates: Candidate[] = [];
    for (const [key, entry] of Object.entries(ds.conduits)) {
      if (entry.conduitType !== chosen.conduitType) continue;
      const c = evaluateConduit(ds, key, counts);
      if (c.kind === "invalid") return c;
      candidates.push({ key, label: entry.label, status: c.status, order: entry.rank.value });
    }
    candidates.sort((a, b) => a.order - b.order);

    const numbers: Record<string, number> = {
      totalArea: ev.totalArea,
      allowedArea: ev.allowedArea,
      remaining: ev.remaining,
      fillShare: ev.fillShare,
      totalCount: ev.totalCount,
    };
    if (ev.holdCount !== undefined) numbers.holdCount = ev.holdCount;

    const usedKeys: Record<string, string> = { conduit, column: ev.column };
    for (const k of ev.usedConductors) usedKeys[`conductor:${k}`] = k;

    return {
      kind: "ok",
      calcId: ds.calcId,
      overall: ev.status,
      parts: [{ id: "fill", label: "Conduit fill", status: ev.status }],
      numbers,
      usedKeys,
      candidates: { conduit: candidates },
    };
  };

  const sumArea = (counts: Readonly<Record<string, number>>): number => {
    let total = 0;
    for (const key of Object.keys(ds.conductors)) {
      total += (counts[key] ?? 0) * ds.conductors[key].area.value;
    }
    return total;
  };

  const withParsed = (
    input: Fields,
    fn: (conduit: string, counts: Readonly<Record<string, number>>) => boolean,
  ): boolean => {
    const p = parseFields(ds, input);
    return p.ok ? fn(p.value.conduit, p.value.counts) : true;
  };

  const numberOf = (o: CalcResult, name: string): number | undefined =>
    o.kind === "ok" ? o.numbers[name] : undefined;

  return defineCalcPlugin<Fields, CalcResult>({
    id: ds.calcId,
    label: ds.calcLabel,
    inputs: [
      { name: "conduit", type: "select", options: Object.keys(ds.conduits) },
      ...Object.keys(ds.conductors).map((k) => ({
        name: CONDUCTOR_PREFIX + k,
        type: "number" as const,
      })),
    ],
    outputs: [
      { name: "totalArea", type: "number" },
      { name: "allowedArea", type: "number" },
      { name: "remaining", type: "number" },
      { name: "fillShare", type: "number" },
      { name: "totalCount", type: "number" },
      { name: "holdCount", type: "number" },
      { name: "status", type: "string" },
    ],
    calculate,
    trails: () => [ds.trails.toc],
    invariants: [
      {
        id: "total-area-is-sum",
        description: "Total conductor area equals the sum of count times table area per size.",
        check: (input, output) =>
          withParsed(input, (_c, counts) => {
            const total = numberOf(output, "totalArea");
            return total === undefined || total === sumArea(counts);
          }),
      },
      {
        id: "total-area-monotonic",
        description: "Total conductor area does not decrease when the count of any size goes up by one.",
        check: (input, output) =>
          withParsed(input, (conduit, counts) => {
            const before = numberOf(output, "totalArea");
            if (before === undefined) return true;
            return Object.keys(ds.conductors).every((key) => {
              const bumped = { ...counts, [key]: (counts[key] ?? 0) + 1 };
              const after = numberOf(calculate(toFields({ conduit, counts: bumped })), "totalArea");
              return after === undefined || after >= before;
            });
          }),
      },
      {
        id: "order-independent",
        description: "The output is unchanged when the order of sizes in the input changes.",
        check: (input, output) => {
          const reversed: Record<string, string | number> = {};
          for (const key of Object.keys(input).reverse()) reversed[key] = input[key];
          return JSON.stringify(calculate(reversed)) === JSON.stringify(output);
        },
      },
      {
        id: "allowed-area-from-conduit-and-count",
        description: "Allowed fill area depends only on the conduit and the total count.",
        check: (input, output) =>
          withParsed(input, (conduit) => {
            const allowed = numberOf(output, "allowedArea");
            const n = numberOf(output, "totalCount");
            if (allowed === undefined || n === undefined) return true;
            return allowed === ds.conduits[conduit].areas[columnFor(n)].value;
          }),
      },
      {
        id: "mixed-status-iff-area-over",
        description: "For mixed sizes, status is over exactly when total area is above allowed area.",
        check: (input, output) =>
          withParsed(input, (_c, counts) => {
            if (output.kind !== "ok") return true;
            const sizes = Object.keys(ds.conductors).filter((k) => (counts[k] ?? 0) > 0);
            if (sizes.length < 2) return true;
            const over = output.numbers.totalArea > output.numbers.allowedArea;
            return (output.overall === "over") === over;
          }),
      },
    ],
  });
}
