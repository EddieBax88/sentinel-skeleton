// Diagram view models. Pure. No NEC value or wording lives here; labels and numbers
// come from the result and the view context. The nameplate current is never an input
// to the diagram model (Requirement 11.9).

import type { FounderNote, MotorDataSet } from "../data/types";
import type { CalcResult, PartResult } from "./calc/result";
import type { PartLimitState } from "./announce";
import { LABELS, UNITS } from "../copy/strings";
import { formatWithUnit } from "./format";
import { formatOutput, isRoundUpCase } from "./resultRows";
import { ruleForPart, statusWord, type StatusRule } from "./statusWords";

export type CalcOk = Extract<CalcResult, { kind: "ok" }>;

export type DiagramKind = "box" | "conduit" | "motor";

export type PartVM = {
  id: string;
  label: string;
  state: PartLimitState | "idle";
  stateText: string;
  marker: "check" | "hatch" | "none";
};

export type DiagramVM = {
  kind: DiagramKind;
  /** box, conduit: one; motor: motor (always idle), conductors, breaker */
  parts: PartVM[];
  /** 0..1, capped for display */
  fillShare?: number;
  overflowText?: string;
  title: string;
  description: string;
};

/** What the diagram needs besides the result. Holds no nameplate value. */
export type ViewContext = {
  kind: DiagramKind;
  /** The Calculator label from the Data_Set. */
  calcLabel: string;
};

/** min(1, max(0, needed / capacity)); capacity at or below 0 returns 1. */
export function fillShareOf(needed: number, capacity: number): number {
  if (!(capacity > 0)) return 1;
  const share = needed / capacity;
  if (Number.isNaN(share)) return 0;
  return Math.min(1, Math.max(0, share));
}

function partVM(
  part: PartResult,
  rule: StatusRule,
  overText: string,
  withinText: string,
  idleText: string,
): PartVM {
  if (part.status === "over") {
    const word = statusWord(rule, "over");
    return {
      id: part.id,
      label: part.label,
      state: "over",
      stateText: `${part.label}: ${word.toLowerCase()}. ${overText}`.trim(),
      marker: "hatch",
    };
  }
  if (part.status === "within") {
    const word = statusWord(rule, "within");
    return {
      id: part.id,
      label: part.label,
      state: "within",
      stateText: `${part.label}: ${word.toLowerCase()}. ${withinText}`.trim(),
      marker: "check",
    };
  }
  return {
    id: part.id,
    label: part.label,
    state: "idle",
    stateText: `${part.label}: ${idleText}`,
    marker: "none",
  };
}

function findPart(result: CalcOk, id: string): PartResult {
  return result.parts.find((p) => p.id === id) ?? { id, label: id, status: null };
}

/** "Label value unit" pairs for the description. A number that cannot be shown is left out. */
function numberText(
  kind: DiagramKind,
  numbers: Readonly<Record<string, number>>,
  items: readonly (readonly [string, string])[],
): string {
  return items
    .map(([name, label]) => {
      const text = formatOutput(kind, name, numbers[name]);
      return text === null ? null : `${label} ${text}`;
    })
    .filter((t): t is string => t !== null)
    .join(", ");
}

/** "Over by 3.5 cu in." Null-safe: a number that cannot be shown gives the plain phrase. */
function overByText(amount: number, unit: string): string {
  const text = formatWithUnit(amount, unit);
  return text === null ? LABELS.overBy : `${LABELS.overBy} ${text}`;
}

/** Adds a period unless the text already ends with one (a unit such as "cu in." does). */
function endSentence(text: string): string {
  return text.endsWith(".") ? text : `${text}.`;
}

export function toDiagramVM(result: CalcOk, view: ViewContext): DiagramVM {
  const { numbers } = result;
  let parts: PartVM[];
  let fillShare: number | undefined;
  let overflowText: string | undefined;
  let keyNumbers: string;

  if (view.kind === "box") {
    const part = partVM(findPart(result, "fill"), "limit", "", "", "nothing to judge yet.");
    parts = [part];
    const needed = numbers.needed ?? 0;
    const capacity = numbers.boxVolume ?? 0;
    fillShare = fillShareOf(needed, capacity);
    if (part.state === "over") overflowText = overByText(needed - capacity, UNITS.boxVolume);
    keyNumbers = numberText("box", numbers, [
      ["needed", LABELS.volumeNeeded],
      ["boxVolume", LABELS.boxVolume],
      ...(part.state === "over" ? [] : ([["remaining", LABELS.roomLeft]] as const)),
    ]);
  } else if (view.kind === "conduit") {
    const part = partVM(findPart(result, "fill"), "limit", "", "", "nothing to judge yet.");
    parts = [part];
    const total = numbers.totalArea ?? 0;
    const allowed = numbers.allowedArea ?? 0;
    fillShare = fillShareOf(total, allowed);
    if (part.state === "over") overflowText = overByText(total - allowed, UNITS.conduitArea);
    keyNumbers = numberText("conduit", numbers, [
      ["totalArea", LABELS.totalConductorArea],
      ["allowedArea", LABELS.allowedArea],
      ...(part.state === "over" || isRoundUpCase(result) ? [] : ([["remaining", LABELS.roomLeft]] as const)),
    ]);
  } else {
    parts = [
      {
        id: "motor",
        label: "Motor",
        state: "idle",
        stateText: "Motor: sets the table current.",
        marker: "none",
      },
      partVM(
        findPart(result, "conductors"),
        ruleForPart("motor", "conductors"),
        "The chosen conductor is smaller than the minimum.",
        "",
        "no conductor chosen yet.",
      ),
      partVM(
        findPart(result, "breaker"),
        ruleForPart("motor", "breaker"),
        "The chosen breaker is larger than the maximum.",
        "",
        "no breaker chosen yet.",
      ),
    ];
    keyNumbers = numberText("motor", numbers, [
      ["tableCurrent", LABELS.tableCurrent],
      ["minAmpacity", LABELS.minConductorAmpacity],
      ["maxBreaker", LABELS.calculatedMaximum],
    ]);
  }

  const title = view.calcLabel;
  const description = [
    `${view.calcLabel}.`,
    keyNumbers.length > 0 ? endSentence(keyNumbers) : "",
    ...parts.map((p) => p.stateText),
    overflowText ? endSentence(overflowText) : "",
  ]
    .filter((s) => s.length > 0)
    .join(" ");

  const vm: DiagramVM = { kind: view.kind, parts, title, description };
  if (fillShare !== undefined) vm.fillShare = fillShare;
  if (overflowText !== undefined) vm.overflowText = overflowText;
  return vm;
}

export type MotorNotes = {
  /** Shows only when a nameplate value is entered. */
  showNameplatePanel: boolean;
  /** Always rendered when the Data_Set holds it, with citations. */
  standingNote: FounderNote | null;
  breakerExplanation: FounderNote | null;
};

/** View data for the motor panels. The nameplate value only decides panel visibility here. */
export function motorNotes(
  ds: Pick<MotorDataSet, "standingNote" | "breakerExplanation">,
  nameplate: number | null | undefined,
): MotorNotes {
  return {
    showNameplatePanel: typeof nameplate === "number" && Number.isFinite(nameplate),
    standingNote: ds.standingNote ?? null,
    breakerExplanation: ds.breakerExplanation ?? null,
  };
}
