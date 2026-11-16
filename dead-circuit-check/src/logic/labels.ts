// Labels for Data_Set entries, so no key ever reaches the screen. Pure.

import { LABELS } from "../copy/strings";
import type { MotorDataSet } from "../data/types";
import type { CalcOk, StageId } from "./stageEngine";
import type { StageBlock } from "../data/types";
import type { AnyDataSet } from "./registry";

type Labeled = { label?: unknown };

const labelIn = (map: unknown, key: string): string | null => {
  if (map === null || typeof map !== "object" || Array.isArray(map)) return null;
  const entry = (map as Record<string, Labeled>)[key];
  return entry !== undefined && typeof entry.label === "string" && entry.label !== "" ? entry.label : null;
};

/**
 * Label for one choice in "Look up the value". A motor table row has no label of its own,
 * so it shows its motor, voltage, and phase labels joined with commas.
 */
export function lookUpLabel(ds: AnyDataSet, group: string, key: string): string {
  const root = ds as unknown as Record<string, unknown>;
  if (Array.isArray(root[group])) {
    const [motor, voltage, phase] = key.split("|");
    const m = ds as MotorDataSet;
    const parts = [labelIn(m.motors, motor ?? ""), labelIn(m.voltages, voltage ?? ""), labelIn(m.phases, phase ?? "")];
    return parts.every((p) => p !== null) ? (parts as string[]).join(", ") : LABELS.unlabeledEntry;
  }
  return labelIn(root[group], key) ?? LABELS.unlabeledEntry;
}

/** Label for one size in "Pick the size", from the calculator's own candidates. */
export function pickSizeLabel(result: CalcOk, candidatesOutput: string, key: string): string {
  return (result.candidates[candidatesOutput] ?? []).find((c) => c.key === key)?.label ?? LABELS.unlabeledEntry;
}

/** Plain answer-line label for a Pick the size stage, by the list it picks from. */
export function answerLabel(candidatesOutput: string): string | null {
  switch (candidatesOutput) {
    case "box":
      return LABELS.answerBox;
    case "conduit":
      return LABELS.answerConduit;
    case "conductor":
      return LABELS.answerConductor;
    case "breaker":
      return LABELS.answerBreaker;
    default:
      return null;
  }
}

/** Accepted picks with each key replaced by its label, for the end screen path. */
export function labelAccepted(
  ds: AnyDataSet,
  result: CalcOk,
  stages: StageBlock,
  accepted: Partial<Record<StageId, readonly string[]>>,
): Partial<Record<StageId, readonly string[]>> {
  const out: Partial<Record<StageId, readonly string[]>> = { ...accepted };
  if (accepted.lookUp) {
    out.lookUp = accepted.lookUp.map((key, i) => {
      const item = stages.lookUp[i];
      return item === undefined ? LABELS.unlabeledEntry : lookUpLabel(ds, item.group, key);
    });
  }
  if (accepted.pickSize) {
    out.pickSize = accepted.pickSize.map((key, i) => {
      const item = stages.pickSize[i];
      return item === undefined ? LABELS.unlabeledEntry : pickSizeLabel(result, item.candidatesOutput, key);
    });
  }
  return out;
}
