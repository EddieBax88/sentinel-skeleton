// Result list for the Live calculator. Pure. Turns a calculator result into labeled,
// formatted rows in plain trade words. No raw output name and no rank number reaches a row.

import { LABELS, PROSE, UNITS, usedPercentText } from "../copy/strings";
import type { BoxFillDataSet, ConduitFillDataSet, MotorDataSet } from "../data/types";
import type { CalcOk, DiagramKind } from "./diagramModel";
import { formatNumber, formatPercent, formatWithUnit } from "./format";
import type { AnyDataSet } from "./registry";

export type ResultRow = { id: string; label: string; value: string };

/**
 * The same-size round-up case: one conductor size, count within the limit only because
 * the round-up rule raised the hold count, so the total area is above the allowed area.
 */
export function isRoundUpCase(result: CalcOk): boolean {
  const { holdCount, totalArea, allowedArea } = result.numbers;
  if (holdCount === undefined || totalArea === undefined || allowedArea === undefined) return false;
  const fillPart = result.parts.find((p) => p.id === "fill");
  return fillPart?.status === "within" && totalArea > allowedArea;
}

/** Unit for a named output, by calculator kind. Empty for a plain count. */
export function unitFor(kind: DiagramKind, name: string): string {
  if (kind === "box") return name === "needed" || name === "boxVolume" || name === "remaining" ? UNITS.boxVolume : "";
  if (kind === "conduit") {
    return name === "totalArea" || name === "allowedArea" || name === "remaining" ? UNITS.conduitArea : "";
  }
  return name === "tableCurrent" || name === "minAmpacity" || name === "maxBreaker" || name === "allowedBreaker"
    ? UNITS.current
    : "";
}

/** One output value as text with its unit. Null when it cannot be shown. */
export function formatOutput(kind: DiagramKind, name: string, value: number | undefined): string | null {
  if (name === "fillShare") {
    const p = formatPercent(value);
    return p === null ? null : usedPercentText(p);
  }
  return formatWithUnit(value, unitFor(kind, name));
}

function labelOfRank<T extends { label: string; rank: { value: number } }>(
  map: Readonly<Record<string, T>>,
  rank: number,
): string {
  const hit = Object.values(map).find((e) => e.rank.value === rank);
  return hit === undefined ? PROSE.noSizeFits : hit.label;
}

type Push = (id: string, label: string, value: string | null) => void;

function collector(rows: ResultRow[]): Push {
  return (id, label, value) => {
    if (value !== null && value.trim() !== "") rows.push({ id, label, value });
  };
}

function boxRows(ok: CalcOk, ds: BoxFillDataSet, push: Push): void {
  const n = ok.numbers;
  const over = ok.parts.find((p) => p.id === "fill")?.status === "over";
  push("needed", LABELS.volumeNeeded, formatOutput("box", "needed", n.needed));
  push("boxVolume", LABELS.boxVolume, formatOutput("box", "boxVolume", n.boxVolume));
  if (n.needed !== undefined && n.boxVolume !== undefined) {
    if (over) {
      push("overBy", LABELS.overBy, formatWithUnit(n.needed - n.boxVolume, UNITS.boxVolume));
    } else {
      push("remaining", LABELS.roomLeft, formatWithUnit(Math.max(0, n.boxVolume - n.needed), UNITS.boxVolume));
    }
  }
  if (n.largestConductorRank !== undefined) {
    push("largestConductor", LABELS.largestConductor, labelOfRank(ds.conductorSizes, n.largestConductorRank));
  }
}

function conduitRows(ok: CalcOk, push: Push): void {
  const n = ok.numbers;
  const over = ok.parts.find((p) => p.id === "fill")?.status === "over";
  const roundUp = isRoundUpCase(ok);
  push("totalArea", LABELS.totalConductorArea, formatOutput("conduit", "totalArea", n.totalArea));
  push("allowedArea", LABELS.allowedArea, formatOutput("conduit", "allowedArea", n.allowedArea));
  if (n.totalArea !== undefined && n.allowedArea !== undefined) {
    if (over) {
      push("overBy", LABELS.overBy, formatWithUnit(n.totalArea - n.allowedArea, UNITS.conduitArea));
    } else if (!roundUp) {
      push("remaining", LABELS.roomLeft, formatWithUnit(Math.max(0, n.allowedArea - n.totalArea), UNITS.conduitArea));
    }
  }
  // "Used" is never above 100%: it shows only for a within-the-limit fill that is not the round-up case.
  if (!over && !roundUp && n.fillShare !== undefined) {
    push("fillShare", LABELS.used, formatOutput("conduit", "fillShare", Math.min(1, Math.max(0, n.fillShare))));
  }
  push("totalCount", LABELS.conductors, formatNumber(n.totalCount));
  push("holdCount", LABELS.mostConduitHolds, formatNumber(n.holdCount));
}

function motorRows(ok: CalcOk, ds: MotorDataSet, push: Push): void {
  const n = ok.numbers;
  push("tableCurrent", LABELS.tableCurrent, formatOutput("motor", "tableCurrent", n.tableCurrent));
  push("minAmpacity", LABELS.minConductorAmpacity, formatOutput("motor", "minAmpacity", n.minAmpacity));
  if (n.smallestConductorRank !== undefined) {
    const key = ok.usedKeys.smallestConductor;
    const label = key !== undefined ? ds.conductors[key]?.label : undefined;
    push("smallestConductor", LABELS.smallestConductor, label ?? PROSE.noSizeFits);
  }
  push("maxBreaker", LABELS.calculatedMaximum, formatOutput("motor", "maxBreaker", n.maxBreaker));
  push("allowedBreaker", LABELS.largestBreakerAllowed, formatOutput("motor", "allowedBreaker", n.allowedBreaker));
}

/** Rows for the result list. A row with nothing to show is left out. */
export function resultRows(kind: DiagramKind, ok: CalcOk, ds: AnyDataSet): ResultRow[] {
  const rows: ResultRow[] = [];
  const push = collector(rows);
  if (kind === "box") boxRows(ok, ds as BoxFillDataSet, push);
  else if (kind === "conduit") conduitRows(ok, push);
  else motorRows(ok, ds as MotorDataSet, push);
  return rows;
}

/**
 * The round-up line: the label, then the Data_Set citation, then the founder's note when
 * the Data_Set holds one. Null outside the round-up case.
 */
export function roundUpLine(ok: CalcOk, ds: ConduitFillDataSet): string | null {
  if (!isRoundUpCase(ok)) return null;
  const rule = ds.rules?.roundUp;
  const citation = (rule?.citation ?? "").trim();
  const note = (rule?.note ?? "").trim();
  let line: string = LABELS.roundUpApplied;
  if (citation !== "") line += `: ${citation}`;
  if (note !== "") line += `. ${note}`;
  return line;
}
