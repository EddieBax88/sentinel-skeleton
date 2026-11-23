// Generators for the Rung_Model_Function tests: Calculator kinds, Trail_Rows, and Calculator_Results.
// No Data_Set and no shipped count is read here.

import * as fc from "fast-check";
import type { TrailLevel } from "@sentinel/skeleton-core";
import type { CalcResult, Status } from "../../src/logic/calc/result";
import type { CalcOk, DiagramKind } from "../../src/logic/diagramModel";
import type { TrailRow } from "../../src/logic/trailSets";

export const NUM_RUNS = 200;

export const KINDS: readonly DiagramKind[] = ["box", "conduit", "motor"];
export const kindArb: fc.Arbitrary<DiagramKind> = fc.constantFrom(...KINDS);

/** The Check part ids of each kind, in order. */
export const PART_IDS: Readonly<Record<DiagramKind, readonly string[]>> = {
  box: ["fill"],
  conduit: ["fill"],
  motor: ["conductors", "breaker"],
};

export const statusArb: fc.Arbitrary<Status | null> = fc.constantFrom<Status | null>("within", "over", null);

const LEVELS: readonly TrailLevel[] = ["chapter", "article", "part", "section", "table", "notes"];
const text = fc.string({ minLength: 1, maxLength: 24 });

const keywordRow: fc.Arbitrary<TrailRow> = text.map((answer) => ({ kind: "keyword", answer }));
const stepRow: fc.Arbitrary<TrailRow> = fc
  .record({ level: fc.constantFrom(...LEVELS), answer: text })
  .map(({ level, answer }) => ({ kind: "step", level, answer }));

/** A keyword row, then 0 to 8 step rows. */
export const rowsArb: fc.Arbitrary<readonly TrailRow[]> = fc
  .tuple(keywordRow, fc.array(stepRow, { maxLength: 8 }))
  .map(([k, rest]) => [k, ...rest]);

const num = fc.double({ min: 0, max: 5000, noNaN: true, noDefaultInfinity: true });

/** Numbers that only feed display text. */
export const numbersArb: fc.Arbitrary<Record<string, number>> = fc.record({
  needed: num,
  boxVolume: num,
  totalArea: num,
  allowedArea: num,
  tableCurrent: num,
  minAmpacity: num,
  maxBreaker: num,
  allowedBreaker: num,
});

const labelOf = (id: string) => `Part ${id}`;

/** An ok result of one kind with the given statuses, one for each Check, and any other fields. */
export function okResultOf(
  kind: DiagramKind,
  statuses: ReadonlyArray<Status | null>,
  numbers: Record<string, number>,
  other: { overall: Status | null; usedKeys: Record<string, string>; breakdown?: Record<string, number> },
): CalcOk {
  const ids = PART_IDS[kind];
  const base: CalcOk = {
    kind: "ok",
    calcId: `fixture-${kind}`,
    overall: other.overall,
    parts: ids.map((id, i) => ({ id, label: labelOf(id), status: statuses[i] ?? null })),
    numbers,
    usedKeys: other.usedKeys,
    candidates: {},
  };
  return other.breakdown === undefined ? base : { ...base, breakdown: other.breakdown };
}

const usedKeysArb = fc.dictionary(fc.string({ minLength: 1, maxLength: 8 }), text, { maxKeys: 3 });
const breakdownArb = fc.option(
  fc.dictionary(fc.string({ minLength: 1, maxLength: 8 }), num, { maxKeys: 4 }),
  { nil: undefined },
);

/** An ok result whose Check statuses are each "within", "over", or null. */
export function okResultArb(kind: DiagramKind): fc.Arbitrary<CalcOk> {
  return fc
    .record({
      statuses: fc.array(statusArb, { minLength: PART_IDS[kind].length, maxLength: PART_IDS[kind].length }),
      numbers: numbersArb,
      overall: statusArb,
      usedKeys: usedKeysArb,
      breakdown: breakdownArb,
    })
    .map(({ statuses, numbers, overall, usedKeys, breakdown }) =>
      okResultOf(kind, statuses, numbers, breakdown === undefined ? { overall, usedKeys } : { overall, usedKeys, breakdown }),
    );
}

export const invalidResultArb: fc.Arbitrary<CalcResult> = fc.oneof(
  text.map((message): CalcResult => ({ kind: "invalid", message })),
  fc.tuple(text, text).map(([message, field]): CalcResult => ({ kind: "invalid", message, field })),
);

/** A result of any state for a kind. */
export function resultArb(kind: DiagramKind): fc.Arbitrary<CalcResult> {
  return fc.oneof({ weight: 4, arbitrary: okResultArb(kind) }, { weight: 1, arbitrary: invalidResultArb });
}

export interface RungInputCase {
  kind: DiagramKind;
  rows: readonly TrailRow[];
  result: CalcResult;
}

/** A kind, its trail rows, and a result for it. */
export const inputArb: fc.Arbitrary<RungInputCase> = kindArb.chain((kind) =>
  fc.record({ kind: fc.constant(kind), rows: rowsArb, result: resultArb(kind) }),
);

/** Freezes a value and everything inside it. */
export function deepFreeze<T>(value: T): T {
  if (typeof value === "object" && value !== null && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const v of Object.values(value as Record<string, unknown>)) deepFreeze(v);
  }
  return value;
}
