// Motor branch circuit calculator builder. Pure: no storage, clock, or random read.
// Every table value and rule value is read from the Data_Set passed to the builder.
// The optional nameplate input is parsed and carried in the typed input only. No path
// leads from it to `numbers`, `parts`, `candidates`, or any message.

import { defineCalcPlugin, type CalcPluginDef, type CalcInput } from "@sentinel/skeleton-core";
import type { MotorDataSet } from "../../data/types";
import {
  parseChoiceField,
  parseNumberField,
  rejectUnknownKeys,
  type FieldMeta,
  type Fields,
  type ParseResult,
} from "../fields";
import type { CalcResult, Candidate, PartResult, Status } from "./result";

export type MotorCalcPlugin = CalcPluginDef<Fields, CalcResult>;

/** Typed input. `nameplate` is for the view only. */
export type MotorInput = {
  motor: string;
  voltage: string;
  phase: string;
  nameplate: number | null;
  chosenConductor: string | null;
  chosenBreaker: string | null;
};

export const MOTOR_FIELD_KEYS = [
  "motor",
  "voltage",
  "phase",
  "nameplate",
  "chosenConductor",
  "chosenBreaker",
] as const;

export const WAITING_MESSAGE = "Waiting for founder data.";

/** Label, unit, optional flag, and range for each input, read from the Data_Set. */
export function motorFieldMeta(ds: MotorDataSet): Record<string, FieldMeta> {
  const meta = (label: string, key: string, optional: boolean): FieldMeta => ({
    label,
    unit: ds.fieldUnits?.[key] ?? "",
    optional,
    ...(ds.ranges[key] ? { range: { min: ds.ranges[key].min, max: ds.ranges[key].max } } : {}),
  });
  return {
    motor: meta("Motor rating", "motor", false),
    voltage: meta("Voltage", "voltage", false),
    phase: meta("Phase", "phase", false),
    nameplate: meta("Nameplate current", "nameplate", true),
    chosenConductor: meta("Chosen conductor size", "chosenConductor", true),
    chosenBreaker: meta("Chosen breaker rating", "chosenBreaker", true),
  };
}

/** Typed input back to form fields. Absent optional values are left out. */
export function toFields(input: MotorInput): Fields {
  const out: Record<string, string | number> = {
    motor: input.motor,
    voltage: input.voltage,
    phase: input.phase,
  };
  if (input.nameplate !== null) out.nameplate = input.nameplate;
  if (input.chosenConductor !== null) out.chosenConductor = input.chosenConductor;
  if (input.chosenBreaker !== null) out.chosenBreaker = input.chosenBreaker;
  return out;
}

/** Form fields to typed input. Rejects unknown keys, missing, non-finite, out-of-range, and unlisted choices. */
export function parseFields(ds: MotorDataSet, fields: Fields): ParseResult<MotorInput> {
  const meta = motorFieldMeta(ds);
  const known = rejectUnknownKeys(fields, MOTOR_FIELD_KEYS);
  if (!known.ok) return known;

  const motor = parseChoiceField(fields, "motor", Object.keys(ds.motors), meta.motor);
  if (!motor.ok) return motor;
  const voltage = parseChoiceField(fields, "voltage", Object.keys(ds.voltages), meta.voltage);
  if (!voltage.ok) return voltage;
  const phase = parseChoiceField(fields, "phase", Object.keys(ds.phases), meta.phase);
  if (!phase.ok) return phase;
  const nameplate = parseNumberField(fields, "nameplate", meta.nameplate);
  if (!nameplate.ok) return nameplate;
  const conductor = parseChoiceField(
    fields,
    "chosenConductor",
    Object.keys(ds.conductors),
    meta.chosenConductor,
  );
  if (!conductor.ok) return conductor;
  const breaker = parseChoiceField(
    fields,
    "chosenBreaker",
    Object.keys(ds.breakerSizes),
    meta.chosenBreaker,
  );
  if (!breaker.ok) return breaker;

  return {
    ok: true,
    value: {
      motor: motor.value as string,
      voltage: voltage.value as string,
      phase: phase.value as string,
      nameplate: nameplate.value,
      chosenConductor: conductor.value,
      chosenBreaker: breaker.value,
    },
  };
}

function isWaiting(ds: MotorDataSet): boolean {
  return (
    !ds.rules ||
    Object.keys(ds.motors).length === 0 ||
    Object.keys(ds.voltages).length === 0 ||
    Object.keys(ds.phases).length === 0 ||
    ds.tableCurrents.length === 0 ||
    Object.keys(ds.conductors).length === 0 ||
    Object.keys(ds.breakerSizes).length === 0
  );
}

const sameResult = (a: CalcResult, b: CalcResult): boolean => JSON.stringify(a) === JSON.stringify(b);

export function buildMotor(ds: MotorDataSet): MotorCalcPlugin {
  const calculate = (fields: Fields): CalcResult => {
    if (isWaiting(ds) || !ds.rules) return { kind: "invalid", message: WAITING_MESSAGE };
    const rules = ds.rules;

    const parsed = parseFields(ds, fields);
    if (!parsed.ok) return { kind: "invalid", message: parsed.message, field: parsed.field };
    const input = parsed.value;

    const row = ds.tableCurrents.find(
      (r) => r.motor === input.motor && r.voltage === input.voltage && r.phase === input.phase,
    );
    if (!row) {
      return {
        kind: "invalid",
        message: "The data has no table current for this motor, voltage, and phase.",
        field: "motor",
      };
    }

    const tableCurrent = row.current.value;
    const minAmpacity = tableCurrent * rules.conductorFactor.value;
    const maxBreaker = tableCurrent * rules.breakerFactor.value;

    // Smallest conductor by rank whose ampacity meets the minimum.
    let smallestKey: string | null = null;
    for (const [key, c] of Object.entries(ds.conductors)) {
      if (c.ampacity.value < minAmpacity) continue;
      if (smallestKey === null || c.rank.value < ds.conductors[smallestKey].rank.value) {
        smallestKey = key;
      }
    }
    if (smallestKey === null) {
      return {
        kind: "invalid",
        message: "No conductor size in the data meets the minimum ampacity.",
      };
    }

    // Allowed breaker from the standard list, by the betweenSizes rule.
    let allowedKey: string | null = null;
    const direction = rules.betweenSizes.value;
    for (const [key, b] of Object.entries(ds.breakerSizes)) {
      const r = b.rating.value;
      if (direction === "down") {
        if (r > maxBreaker) continue;
        if (allowedKey === null || r > ds.breakerSizes[allowedKey].rating.value) allowedKey = key;
      } else {
        if (r < maxBreaker) continue;
        if (allowedKey === null || r < ds.breakerSizes[allowedKey].rating.value) allowedKey = key;
      }
    }
    if (allowedKey === null) {
      return {
        kind: "invalid",
        message: "No breaker size in the data fits the maximum breaker rating.",
      };
    }

    const smallestRank = ds.conductors[smallestKey].rank.value;
    const allowedBreaker = ds.breakerSizes[allowedKey].rating.value;

    // Conductor passes when at least the minimum; breaker passes when at most the allowed rating.
    const conductorStatus: Status | null =
      input.chosenConductor === null
        ? null
        : ds.conductors[input.chosenConductor].rank.value < smallestRank
          ? "over"
          : "within";
    const breakerStatus: Status | null =
      input.chosenBreaker === null
        ? null
        : ds.breakerSizes[input.chosenBreaker].rating.value > allowedBreaker
          ? "over"
          : "within";

    const parts: PartResult[] = [
      { id: "conductors", label: "Conductors", status: conductorStatus },
      { id: "breaker", label: "Breaker", status: breakerStatus },
    ];
    const judged = parts.filter((p) => p.status !== null);
    const overall: Status | null =
      judged.length === 0 ? null : judged.some((p) => p.status === "over") ? "over" : "within";

    const conductorCandidates: Candidate[] = Object.entries(ds.conductors).map(([key, c]) => ({
      key,
      label: c.label,
      status: c.rank.value >= smallestRank ? "within" : "over",
      order: c.rank.value,
    }));
    const breakerCandidates: Candidate[] = Object.entries(ds.breakerSizes).map(([key, b]) => ({
      key,
      label: b.label,
      status: b.rating.value <= allowedBreaker ? "within" : "over",
      order: b.rating.value,
    }));

    return {
      kind: "ok",
      calcId: ds.calcId,
      overall,
      parts,
      numbers: {
        tableCurrent,
        minAmpacity,
        maxBreaker,
        smallestConductorRank: smallestRank,
        allowedBreaker,
      },
      usedKeys: {
        tableRow: `${input.motor}|${input.voltage}|${input.phase}`,
        smallestConductor: smallestKey,
        allowedBreakerSize: allowedKey,
      },
      candidates: { conductor: conductorCandidates, breaker: breakerCandidates },
    };
  };

  const choice = (name: string, keys: string[]): CalcInput => ({
    name,
    type: "select",
    options: keys,
  });

  const withFields = (fields: Fields, patch: Record<string, string | number | undefined>): Fields => {
    const next: Record<string, string | number> = { ...fields };
    for (const [k, v] of Object.entries(patch)) {
      if (v === undefined) delete next[k];
      else next[k] = v;
    }
    return next;
  };

  return defineCalcPlugin<Fields, CalcResult>({
    id: ds.calcId,
    label: ds.calcLabel,
    inputs: [
      choice("motor", Object.keys(ds.motors)),
      choice("voltage", Object.keys(ds.voltages)),
      choice("phase", Object.keys(ds.phases)),
      { name: "nameplate", type: "number" },
      choice("chosenConductor", Object.keys(ds.conductors)),
      choice("chosenBreaker", Object.keys(ds.breakerSizes)),
    ],
    outputs: [
      { name: "tableCurrent", type: "number" },
      { name: "minAmpacity", type: "number" },
      { name: "maxBreaker", type: "number" },
      { name: "smallestConductorRank", type: "number" },
      { name: "allowedBreaker", type: "number" },
      { name: "conductorStatus", type: "string" },
      { name: "breakerStatus", type: "string" },
    ],
    calculate,
    trails: () => (ds.trails.index ? [ds.trails.index, ds.trails.toc] : [ds.trails.toc]),
    invariants: [
      {
        id: "motor-nameplate-ignored",
        description: "Outputs are identical for inputs that differ only in nameplate current.",
        check: (input, output) => {
          if (output.kind !== "ok") return true;
          return (
            sameResult(output, calculate(withFields(input, { nameplate: undefined }))) &&
            sameResult(output, calculate(withFields(input, { nameplate: 1 })))
          );
        },
      },
      {
        id: "motor-table-current",
        description: "The table current output equals the Data_Set table value for the row.",
        check: (input, output) => {
          if (output.kind !== "ok") return true;
          const row = ds.tableCurrents.find(
            (r) => r.motor === input.motor && r.voltage === input.voltage && r.phase === input.phase,
          );
          return row !== undefined && output.numbers.tableCurrent === row.current.value;
        },
      },
      {
        id: "motor-min-ampacity",
        description: "The minimum conductor ampacity equals table current times the conductor factor.",
        check: (_input, output) =>
          output.kind !== "ok" ||
          !ds.rules ||
          output.numbers.minAmpacity === output.numbers.tableCurrent * ds.rules.conductorFactor.value,
      },
      {
        id: "motor-max-breaker",
        description: "The maximum breaker rating equals table current times the breaker factor.",
        check: (_input, output) =>
          output.kind !== "ok" ||
          !ds.rules ||
          output.numbers.maxBreaker === output.numbers.tableCurrent * ds.rules.breakerFactor.value,
      },
      {
        id: "motor-breaker-in-list",
        description: "Every breaker size output is a member of the Data_Set standard size list.",
        check: (_input, output) => {
          if (output.kind !== "ok") return true;
          const ratings = Object.values(ds.breakerSizes).map((b) => b.rating.value);
          const key = output.usedKeys.allowedBreakerSize;
          return (
            key in ds.breakerSizes &&
            ratings.includes(output.numbers.allowedBreaker) &&
            (output.candidates.breaker ?? []).every((c) => c.key in ds.breakerSizes)
          );
        },
      },
      {
        id: "motor-conductor-status",
        description: "The conductor status is over the limit only when the chosen conductor is smaller than the minimum.",
        check: (input, output) => {
          if (output.kind !== "ok") return true;
          const chosen = input.chosenConductor;
          const status = output.parts.find((p) => p.id === "conductors")?.status ?? null;
          if (chosen === undefined || chosen === "" || !(String(chosen) in ds.conductors)) {
            return status === null;
          }
          const small = ds.conductors[String(chosen)].rank.value < output.numbers.smallestConductorRank;
          return status === (small ? "over" : "within");
        },
      },
      {
        id: "motor-breaker-status",
        description: "The breaker status is over the limit only when the chosen breaker is larger than the allowed rating.",
        check: (input, output) => {
          if (output.kind !== "ok") return true;
          const chosen = input.chosenBreaker;
          const status = output.parts.find((p) => p.id === "breaker")?.status ?? null;
          if (chosen === undefined || chosen === "" || !(String(chosen) in ds.breakerSizes)) {
            return status === null;
          }
          const large = ds.breakerSizes[String(chosen)].rating.value > output.numbers.allowedBreaker;
          return status === (large ? "over" : "within");
        },
      },
    ],
  });
}
