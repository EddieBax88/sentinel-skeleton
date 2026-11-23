// The Rung_Model_Function. Pure and deterministic: it reads no clock, store, DOM, or random source,
// takes no Data_Set, never calls `calculate`, and never changes its input. Every word comes from
// copy/strings.ts and every Check_Status from `result.parts`. `numbers` is read for display text only.

import type { StepState, SweepInput } from "@sentinel/trail-rung";
import { FIXED, STATUS_WORDS, type StatusRule } from "../copy/strings";
import type { CalcResult, Status } from "./calc/result";
import type { DiagramKind } from "./diagramModel";
import { formatOutput } from "./resultRows";
import type { TrailRow } from "./trailSets";
import { rowLabel } from "./trailSets";

export interface RungContact {
  /** "t0", "t1", ... for trail rows; "c0", "c1" for checks. */
  readonly key: string;
  readonly kind: "trail" | "check";
  /** The level name, or the Check label. */
  readonly label: string;
  /** The row value, the Check_Value, or the no-value text. */
  readonly pick: string;
  readonly state: StepState;
}

export interface MeterModel {
  readonly reading: string;
  readonly stateWord?: string;
}

export interface RungSummary {
  /** The Check_Contacts only. */
  readonly checks: readonly RungContact[];
  readonly lit: boolean;
  /** The word under an unlit Light; empty when lit. */
  readonly unlitWord: string;
  readonly meter: MeterModel;
}

export interface RungModel extends RungSummary {
  /** Trail contacts, then checks. */
  readonly contacts: readonly RungContact[];
  /** Equal to `meter`. */
  readonly readout: MeterModel;
  readonly sweepInput: SweepInput;
}

export interface RungModelInput {
  readonly kind: DiagramKind;
  readonly rows: readonly TrailRow[];
  readonly result: CalcResult;
}

interface CheckSpec {
  readonly partId: string;
  readonly label: string;
  /** The named number the Check_Contact shows as its pick. */
  readonly valueName: string;
  /** Which status words the Check uses. */
  readonly rule: StatusRule;
}

const CHECKS: Readonly<Record<DiagramKind, readonly CheckSpec[]>> = {
  box: [{ partId: "fill", label: FIXED.checkFill, valueName: "needed", rule: "limit" }],
  conduit: [{ partId: "fill", label: FIXED.checkFill, valueName: "totalArea", rule: "limit" }],
  motor: [
    { partId: "conductors", label: FIXED.checkConductor, valueName: "minAmpacity", rule: "min" },
    { partId: "breaker", label: FIXED.checkBreaker, valueName: "allowedBreaker", rule: "max" },
  ],
};

/** The named number the Meter reads, by Calculator kind. */
const METER_VALUE: Readonly<Record<DiagramKind, string>> = {
  box: "needed",
  conduit: "totalArea",
  motor: "tableCurrent",
};

function statusOf(result: CalcResult, partId: string): Status | null {
  if (result.kind !== "ok") return null;
  return result.parts.find((p) => p.id === partId)?.status ?? null;
}

function valueText(kind: DiagramKind, result: CalcResult, name: string): string {
  if (result.kind !== "ok") return FIXED.noValue;
  return formatOutput(kind, name, result.numbers[name]) ?? FIXED.noValue;
}

/** The Check_Contacts, the Light, and the Meter. The Readout needs nothing more. */
export function summarize(kind: DiagramKind, result: CalcResult): RungSummary {
  const specs = CHECKS[kind];
  const present = result.kind === "ok";

  // Series circuit: the first Check that is not "within" stops the power.
  let stopped = false;
  let faultIndex = -1;
  const checks: RungContact[] = specs.map((spec, i) => {
    const status = statusOf(result, spec.partId);
    let state: StepState;
    if (stopped) {
      state = "unpowered";
    } else if (status === "within") {
      state = "closed";
    } else {
      stopped = true;
      if (status === "over") {
        state = "fault";
        faultIndex = i;
      } else {
        state = "open";
      }
    }
    return {
      key: `c${i}`,
      kind: "check",
      label: spec.label,
      pick: valueText(kind, result, spec.valueName),
      state,
    };
  });

  const lit = present && !stopped;
  const unlitWord = lit ? "" : faultIndex >= 0 ? FIXED.lightUnlitFault : FIXED.lightUnlitNone;

  const reading = valueText(kind, result, METER_VALUE[kind]);
  let stateWord: string | undefined;
  if (lit) {
    stateWord = kind === "motor" ? FIXED.meterBothClear : STATUS_WORDS.limit.within;
  } else if (faultIndex >= 0) {
    const spec = specs[faultIndex] as CheckSpec;
    stateWord =
      kind === "motor" ? `${spec.label}: ${STATUS_WORDS[spec.rule].over}` : STATUS_WORDS[spec.rule].over;
  }
  const meter: MeterModel = stateWord === undefined ? { reading } : { reading, stateWord };

  return { checks, lit, unlitWord, meter };
}

/** The full Rung_Model: the Trail_Contacts, then the Check_Contacts, the Light, the Meter, and the sweep input. */
export function buildRungModel(input: RungModelInput): RungModel {
  const summary = summarize(input.kind, input.result);
  const trail: RungContact[] = input.rows.map((row, i) => ({
    key: `t${i}`,
    kind: "trail",
    label: rowLabel(row),
    pick: row.answer,
    state: "closed",
  }));
  const contacts = [...trail, ...summary.checks];
  return {
    ...summary,
    contacts,
    readout: summary.meter,
    sweepInput: { states: contacts.map((c) => c.state), lit: summary.lit },
  };
}
