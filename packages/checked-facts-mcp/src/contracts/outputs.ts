import { z } from "zod";
import { ALLOWED_LEVELS } from "@sentinel/skeleton-core";
import { METHOD_LABELS } from "../../../../midnight-code-hunt/src/model/methods";
import type { CalcResult } from "../../../../dead-circuit-check/src/logic/calc/result";
import {
  GATE_DOES_NOT_PASS,
  GATE_PASSES,
  LEVEL_KEYWORD,
  NOT_APPLICABLE,
  NOT_RECORDED,
  SOURCE_KINDS,
  STATUS,
  TARGET_DRILLS,
  VERDICT_FAIL,
  VERDICT_PASS,
} from "./names";

// ---- Types -----------------------------------------------------------------

export type NotInCheckedData<I> = { status: typeof STATUS.notInData; input: I };

export type TrailLevelLabel =
  | typeof LEVEL_KEYWORD
  | (typeof ALLOWED_LEVELS)[number]
  | typeof NOT_RECORDED;

export type SourceKind = (typeof SOURCE_KINDS)[keyof typeof SOURCE_KINDS];

/** The two method labels come from the app model. The third is the fixed label. */
export type LookupMethod = string;

export type EditionMarker = number | typeof NOT_RECORDED;

export type GateLabel = typeof GATE_PASSES | typeof GATE_DOES_NOT_PASS;

export type NameHit = {
  sourceKind: SourceKind;
  id: string;
  lookupMethod: LookupMethod;
  edition: EditionMarker;
  printed?: string;
};

export type ListCalculatorsOutput = {
  status: typeof STATUS.listed;
  calculators: Array<{ calcId: string; label: string | null; founder_checked: boolean; gate: GateLabel }>;
};

export type GetCheckedValueOutput =
  | { status: typeof STATUS.found; calcId: string; key: string; value: unknown; source: string; nfpa_checked: true }
  | NotInCheckedData<{ calcId: string; key: string }>;

export type RunCalculatorOutput =
  | { status: typeof STATUS.calculated; calcId: string; result: CalcResult }
  | NotInCheckedData<{ calcId: string }>;

export type CheckNameOutput =
  | { status: typeof STATUS.found; name: string; matches: Array<{ level: TrailLevelLabel; sources: NameHit[] }> }
  | NotInCheckedData<{ name: string; edition?: number }>;

export type TermSource = { path: string; title: string; readAt: string };

export type CheckTermOutput =
  | {
      status: typeof STATUS.found;
      english: string;
      wording: string;
      editionLabel: string;
      sources: TermSource[];
    }
  | NotInCheckedData<{ term: string }>;

export type ValidateCodeTrailOutput = {
  status: typeof STATUS.validated;
  ok: boolean;
  failures: Array<{ field: string; message: string }>;
};

export type ValidateDataSetOutput =
  | { status: typeof STATUS.validated; target: "calculator" | typeof TARGET_DRILLS; issues: Array<Record<string, unknown>> }
  | NotInCheckedData<{ calcId: string }>;

export type Verdict = { measured: number; limit: number; verdict: typeof VERDICT_PASS | typeof VERDICT_FAIL };

export type ReadingLevelOutput = {
  status: typeof STATUS.measured;
  sentences: number;
  words: number;
  syllables: number;
  averageSentenceLength: Verdict;
  grade: Verdict;
};

// ---- Orders ----------------------------------------------------------------

export const LEVEL_ORDER: readonly TrailLevelLabel[] = [LEVEL_KEYWORD, ...ALLOWED_LEVELS, NOT_RECORDED];

export const KIND_ORDER: readonly SourceKind[] = [
  SOURCE_KINDS.drill,
  SOURCE_KINDS.calculator,
  SOURCE_KINDS.namesFile,
];

/** Method order inside a hit list: Index first, then Table of Contents, then the fixed label. */
export const METHOD_SORT: readonly string[] = [METHOD_LABELS.index, METHOD_LABELS.toc, NOT_APPLICABLE];

// ---- The one builder of the not-in-data result -----------------------------

export function notInData<I>(input: I): NotInCheckedData<I> {
  return { status: STATUS.notInData, input };
}

// ---- Schemas (drift guard) -------------------------------------------------

const notInDataSchema = z.strictObject({
  status: z.literal(STATUS.notInData),
  input: z.record(z.string(), z.unknown()),
});

const gateSchema = z.union([z.literal(GATE_PASSES), z.literal(GATE_DOES_NOT_PASS)]);

const hitSchema = z.strictObject({
  sourceKind: z.enum([SOURCE_KINDS.drill, SOURCE_KINDS.calculator, SOURCE_KINDS.namesFile]),
  id: z.string(),
  lookupMethod: z.string(),
  edition: z.union([z.number(), z.literal(NOT_RECORDED)]),
  printed: z.string().optional(),
});

const verdictSchema = z.strictObject({
  measured: z.number(),
  limit: z.number(),
  verdict: z.enum([VERDICT_PASS, VERDICT_FAIL]),
});

export const outputSchemas = {
  listCalculators: z.strictObject({
    status: z.literal(STATUS.listed),
    calculators: z.array(
      z.strictObject({
        calcId: z.string(),
        label: z.string().nullable(),
        founder_checked: z.boolean(),
        gate: gateSchema,
      }),
    ),
  }),
  getCheckedValue: z.union([
    z.strictObject({
      status: z.literal(STATUS.found),
      calcId: z.string(),
      key: z.string(),
      value: z.unknown(),
      source: z.string(),
      nfpa_checked: z.literal(true),
    }),
    notInDataSchema,
  ]),
  runCalculator: z.union([
    z.strictObject({
      status: z.literal(STATUS.calculated),
      calcId: z.string(),
      result: z.looseObject({ kind: z.enum(["ok", "invalid"]) }),
    }),
    notInDataSchema,
  ]),
  checkName: z.union([
    z.strictObject({
      status: z.literal(STATUS.found),
      name: z.string(),
      matches: z.array(
        z.strictObject({
          level: z.enum([LEVEL_KEYWORD, ...ALLOWED_LEVELS, NOT_RECORDED]),
          sources: z.array(hitSchema),
        }),
      ),
    }),
    notInDataSchema,
  ]),
  validateCodeTrail: z.strictObject({
    status: z.literal(STATUS.validated),
    ok: z.boolean(),
    failures: z.array(z.strictObject({ field: z.string(), message: z.string() })),
  }),
  validateDataSet: z.union([
    z.strictObject({
      status: z.literal(STATUS.validated),
      target: z.enum(["calculator", TARGET_DRILLS]),
      issues: z.array(z.record(z.string(), z.unknown())),
    }),
    notInDataSchema,
  ]),
  checkTerm: z.union([
    z.strictObject({
      status: z.literal(STATUS.found),
      english: z.string(),
      wording: z.string(),
      editionLabel: z.string(),
      sources: z.array(
        z.strictObject({
          path: z.string(),
          title: z.string(),
          readAt: z.string(),
        }),
      ),
    }),
    notInDataSchema,
  ]),
  checkReadingLevel: z.strictObject({
    status: z.literal(STATUS.measured),
    sentences: z.number(),
    words: z.number(),
    syllables: z.number(),
    averageSentenceLength: verdictSchema,
    grade: verdictSchema,
  }),
} as const;
