// Data_Set types for the Dead Circuit Check calculators.
// This file holds types and one helper only. It contains no NEC value and no example content.

import type { CodeTrail, TableValue } from "@sentinel/skeleton-core";

/** Same shape as TableValue, for non-numeric rule choices. App-owned. */
export type Checked<T> = {
  readonly value: T;
  readonly source: string;
  readonly nfpa_checked: boolean;
};

/** Builds a Checked value. Throws when the source is empty. `nfpa_checked` defaults to false. */
export function makeChecked<T>(value: T, source: string, nfpa_checked = false): Checked<T> {
  if (typeof source !== "string" || source.trim().length === 0) {
    throw new Error("makeChecked: source must be a non-empty string");
  }
  return { value, source, nfpa_checked };
}

/** 1-80 chars, [a-z0-9-], unique within its map. */
export type Key = string;
/** Label of 1-80 chars. */
export type Labeled = { readonly label: string };

export type TrailSet = { readonly index?: CodeTrail; readonly toc: CodeTrail };

/** decimals: integer 0..6 */
export type Precision = { readonly decimals: number; readonly words: string };

export type FieldRange = { readonly min: number; readonly max: number };

export type StageBlock = {
  readonly lookUp: readonly {
    id: string;
    prompt: string;
    group: string;
    usedKeyOutput: string;
  }[];
  readonly doMath: {
    targetOutput: string;
    targetLabel: string;
    precision: Precision;
  };
  readonly pickSize: readonly {
    id: string;
    prompt: string;
    candidatesOutput: string;
    direction: "min" | "max";
  }[];
};

export type PresetCommon = {
  readonly label: string;
  /** True: shown on the Live calculator only, never offered in Step_By_Step. */
  readonly liveOnly?: boolean;
  /** One founder-written sentence each. */
  readonly why?: Partial<Record<"findRule" | "lookUp" | "doMath" | "pickSize", string>>;
};

export type DataSetCommon = {
  readonly calcId: string; // 1-100 chars
  readonly calcLabel: string; // 1-120 chars
  readonly founder_checked: boolean;
  readonly trails: TrailSet;
  readonly hint: string; // 1-500 chars, paraphrased
  readonly citation: string; // names article, section, or table
  readonly ranges: Readonly<Record<string, FieldRange>>; // by input name
  readonly fieldUnits?: Readonly<Record<string, string>>; // by input name
  readonly stages: StageBlock;
  /** Key is a trail level or "keyword". */
  readonly extraOptions?: Readonly<Record<string, readonly string[]>>;
};

// ---------------------------------------------------------------------------
// Box fill
// ---------------------------------------------------------------------------

export type BoxEntry = Labeled & {
  readonly volume: TableValue;
  readonly rank: TableValue; // order smallest to largest
};
export type ConductorSizeEntry = Labeled & {
  readonly allowance: TableValue;
  readonly rank: TableValue; // order smallest to largest
};
export type BoxFillRules = {
  readonly conductors: { readonly allowancesEach: TableValue; readonly citation: string };
  readonly clamps: { readonly allowancesTotal: TableValue; readonly citation: string };
  readonly devices: { readonly allowancesEach: TableValue; readonly citation: string };
  readonly grounds: {
    readonly thresholdCount: TableValue;
    readonly allowancesUpToThreshold: TableValue;
    readonly fractionPerExtra: TableValue;
    readonly citation: string;
  };
};
export type BoxFillPreset = PresetCommon & {
  readonly box: Key;
  readonly clamps: "none" | "present";
  readonly conductors: Readonly<Record<Key, number>>; // count per conductor size
  readonly devices: Readonly<Record<Key, number>>; // devices by largest connected conductor size
  readonly grounds: Readonly<Record<Key, number>>;
};
export type BoxFillDataSet = DataSetCommon & {
  readonly boxes: Readonly<Record<Key, BoxEntry>>;
  readonly conductorSizes: Readonly<Record<Key, ConductorSizeEntry>>;
  readonly rules?: BoxFillRules;
  readonly presets: Readonly<Record<Key, BoxFillPreset>>;
};

// ---------------------------------------------------------------------------
// Conduit fill
// ---------------------------------------------------------------------------

export type ConduitEntry = Labeled & {
  readonly conduitType: string; // groups trade sizes of one type
  readonly tradeSize: string;
  readonly rank: TableValue; // order of trade sizes within the type
  readonly areas: {
    readonly oneWire: TableValue;
    readonly twoWires: TableValue;
    readonly overTwo: TableValue;
  };
};
export type ConduitConductorEntry = Labeled & {
  readonly area: TableValue; // one conductor
  readonly rank: TableValue;
};
export type ConduitRules = {
  readonly maxTotalCount: TableValue; // upper end of the total count the data covers
  readonly roundUp: {
    readonly threshold: TableValue; // decimal part at or above which the count rounds up
    readonly note: string; // founder wording, paraphrased
    readonly citation: string;
  };
};
export type ConduitPreset = PresetCommon & {
  readonly conduit: Key;
  readonly conductors: Readonly<Record<Key, number>>; // count per conductor size; total at least 1
};
export type ConduitFillDataSet = DataSetCommon & {
  readonly conduits: Readonly<Record<Key, ConduitEntry>>;
  readonly conductors: Readonly<Record<Key, ConduitConductorEntry>>;
  readonly rules?: ConduitRules;
  readonly presets: Readonly<Record<Key, ConduitPreset>>;
};

// ---------------------------------------------------------------------------
// Motor branch circuit
// ---------------------------------------------------------------------------

export type MotorChoice = Labeled;
export type TableCurrentRow = {
  readonly motor: Key;
  readonly voltage: Key;
  readonly phase: Key;
  readonly current: TableValue;
};
export type MotorConductorEntry = Labeled & {
  readonly ampacity: TableValue;
  readonly rank: TableValue;
};
export type BreakerSizeEntry = Labeled & { readonly rating: TableValue };
export type MotorRules = {
  readonly conductorFactor: TableValue; // times table current = minimum conductor ampacity
  readonly breakerFactor: TableValue; // times table current = maximum breaker rating
  readonly breakerType: string;
  readonly betweenSizes: Checked<"down" | "up">;
  readonly breakerScopeMax: TableValue; // upper end of the standard breaker list the data covers
};
export type FounderNote = {
  readonly text: string; // founder-written, paraphrased
  readonly citations: readonly string[]; // each names an article, section, or table
};
export type MotorPreset = PresetCommon & {
  readonly motor: Key;
  readonly voltage: Key;
  readonly phase: Key;
  readonly sampleNameplate?: number; // shown beside table current only when typed; never used in math
  readonly chosenConductor?: Key;
  readonly chosenBreaker?: Key;
};
export type MotorDataSet = DataSetCommon & {
  readonly motors: Readonly<Record<Key, MotorChoice>>;
  readonly voltages: Readonly<Record<Key, MotorChoice>>;
  readonly phases: Readonly<Record<Key, MotorChoice>>;
  readonly tableCurrents: readonly TableCurrentRow[];
  readonly conductors: Readonly<Record<Key, MotorConductorEntry>>;
  readonly breakerSizes: Readonly<Record<Key, BreakerSizeEntry>>;
  readonly rules?: MotorRules;
  readonly standingNote?: FounderNote; // shown at all times
  readonly breakerExplanation?: FounderNote; // why a small conductor can pass on a larger motor breaker
  readonly presets: Readonly<Record<Key, MotorPreset>>;
};
