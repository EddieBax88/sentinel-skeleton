// Arbitraries for the stage engine, option pools, number comparison, theme, and static check.
// Fictional values only. No NEC value lives here.

import * as fc from "fast-check";
import type { Candidate } from "../../src/logic/calc/result";
import type { PoolEntry } from "../../src/logic/options";
import { parseTypedNumber } from "../../src/logic/numberCompare";
import type { ThemeId } from "../../src/logic/theme";

// ---------------------------------------------------------------------------
// Candidate lists
// ---------------------------------------------------------------------------

type CandidateStatus = Candidate["status"];

const arbStatus: fc.Arbitrary<CandidateStatus> = fc.constantFrom<CandidateStatus>("within", "over");

/** Distinct keys like "size-0", "size-1", ... so key order is the list order. */
const keyAt = (i: number): string => `size-${i}`;

function toCandidates(orders: readonly number[], statuses: readonly CandidateStatus[]): Candidate[] {
  return orders.map((order, i) => ({
    key: keyAt(i),
    label: `Size ${i}`,
    status: statuses[i] ?? "within",
    order,
  }));
}

/** Candidate lists whose `order` values are all different, in any list order. 1 to 8 entries. */
export const arbDistinctOrderCandidates: fc.Arbitrary<Candidate[]> = fc
  .integer({ min: 1, max: 8 })
  .chain((n) =>
    fc.tuple(
      fc.uniqueArray(fc.integer({ min: 0, max: 200 }), { minLength: n, maxLength: n }),
      fc.array(arbStatus, { minLength: n, maxLength: n }),
    ),
  )
  .map(([orders, statuses]) => toCandidates(orders, statuses));

/** Candidate lists with at least one pair of equal `order` values. 2 to 8 entries. */
export const arbTiedOrderCandidates: fc.Arbitrary<Candidate[]> = fc
  .integer({ min: 2, max: 8 })
  .chain((n) =>
    fc.tuple(
      fc.array(fc.integer({ min: 0, max: 6 }), { minLength: n, maxLength: n }),
      fc.array(arbStatus, { minLength: n, maxLength: n }),
      fc.integer({ min: 0, max: n - 1 }),
      fc.integer({ min: 1, max: n - 1 }),
    ),
  )
  .map(([orders, statuses, from, gap]) => {
    const forced = [...orders];
    // Force a tie: copy one entry's order onto a different position.
    forced[(from + gap) % forced.length] = forced[from] as number;
    return toCandidates(forced, statuses);
  });

/** Either kind of candidate list. */
export const arbCandidates: fc.Arbitrary<Candidate[]> = fc.oneof(arbDistinctOrderCandidates, arbTiedOrderCandidates);

/** True when two entries share an `order`. */
export const hasTiedOrder = (cands: readonly Candidate[]): boolean =>
  new Set(cands.map((c) => c.order)).size < cands.length;

// ---------------------------------------------------------------------------
// Number text
// ---------------------------------------------------------------------------

/** A typed text and the number it must parse to. */
export type NumberForm = { text: string; value: number };

/**
 * Number-text forms of one value: plain, leading zeros, trailing decimal zeros,
 * missing decimal point ("12" and "12."), and a leading-dot form ("0.5" as ".5").
 */
export const arbNumberForm: fc.Arbitrary<NumberForm> = fc
  .record({
    whole: fc.integer({ min: 0, max: 9999 }),
    frac: fc.stringMatching(/^[0-9]{0,3}$/).map((s) => s.replace(/0+$/, "")),
    leadingZeros: fc.integer({ min: 0, max: 4 }),
    trailingZeros: fc.integer({ min: 0, max: 4 }),
    style: fc.constantFrom("plain", "bareDot", "leadingDot"),
    pad: fc.constantFrom("", " ", "  "),
  })
  .map(({ whole, frac, leadingZeros, trailingZeros, style, pad }) => {
    const value = Number(`${whole}${frac === "" ? "" : `.${frac}`}`);
    const zeros = "0".repeat(leadingZeros);
    let text: string;
    if (frac === "") {
      // Missing decimal point, or a bare trailing point, or trailing decimal zeros.
      if (style === "bareDot") text = `${zeros}${whole}.`;
      else if (trailingZeros > 0) text = `${zeros}${whole}.${"0".repeat(trailingZeros)}`;
      else text = `${zeros}${whole}`;
    } else if (style === "leadingDot" && whole === 0) {
      text = `.${frac}${"0".repeat(trailingZeros)}`;
    } else {
      text = `${zeros}${whole}.${frac}${"0".repeat(trailingZeros)}`;
    }
    return { text: `${pad}${text}${pad}`, value };
  });

const FIXED_BAD_TEXT: readonly string[] = [
  "",
  " ",
  ".",
  "-",
  "+",
  "abc",
  "NaN",
  "Infinity",
  "-Infinity",
  "1e5",
  "1E-3",
  "0x10",
  "1,5",
  "1,000",
  "1.2.3",
  "--1",
  "1 2",
  "12abc",
  "$5",
  "1_000",
];

/** Text that `parseTypedNumber` must reject. */
export const arbBadNumberText: fc.Arbitrary<string> = fc.oneof(
  fc.constantFrom(...FIXED_BAD_TEXT),
  fc.string({ maxLength: 12 }).filter((s) => !parseTypedNumber(s).ok),
);

/** Decimal places for rounding comparison, 0 to 6. */
export const arbDecimals: fc.Arbitrary<number> = fc.integer({ min: 0, max: 6 });

// ---------------------------------------------------------------------------
// Step states
// ---------------------------------------------------------------------------

// Mirrors the design's StepState shape, so tests need not import the reducer module.
export type StageId = "findRule" | "lookUp" | "doMath" | "pickSize";
export const STAGE_IDS: readonly StageId[] = ["findRule", "lookUp", "doMath", "pickSize"];

export type Feedback =
  | { kind: "none" }
  | { kind: "correct" }
  | { kind: "wrong"; message: string }
  | { kind: "notMinimum"; message: string }
  | { kind: "rejected"; message: string };

export type StepStateShape = {
  calcId: string;
  presetKey: string;
  method: "index" | "toc";
  stage: StageId | "done";
  accepted: Partial<Record<StageId, readonly string[]>>;
  within: readonly string[];
  feedback: Feedback;
};

export const arbStageId: fc.Arbitrary<StageId> = fc.constantFrom(...STAGE_IDS);

export const arbFeedback: fc.Arbitrary<Feedback> = fc.oneof(
  fc.constant<Feedback>({ kind: "none" }),
  fc.constant<Feedback>({ kind: "correct" }),
  fc.string({ maxLength: 20 }).map((message): Feedback => ({ kind: "wrong", message })),
  fc.string({ maxLength: 20 }).map((message): Feedback => ({ kind: "notMinimum", message })),
  fc.string({ maxLength: 20 }).map((message): Feedback => ({ kind: "rejected", message })),
);

const arbWord = fc.stringMatching(/^[a-z]{1,8}$/);

/** Step states where every stage before `stage` is accepted and later stages are empty. */
export const arbStepState: fc.Arbitrary<StepStateShape> = fc
  .record({
    calcId: fc.constantFrom("boxFill", "conduitFill", "motor"),
    presetKey: arbWord,
    method: fc.constantFrom<"index" | "toc">("index", "toc"),
    stageIndex: fc.integer({ min: 0, max: STAGE_IDS.length }),
    picks: fc.array(fc.array(arbWord, { minLength: 1, maxLength: 4 }), {
      minLength: STAGE_IDS.length,
      maxLength: STAGE_IDS.length,
    }),
    within: fc.array(arbWord, { maxLength: 3 }),
    feedback: arbFeedback,
  })
  .map(({ calcId, presetKey, method, stageIndex, picks, within, feedback }) => {
    const accepted: Partial<Record<StageId, readonly string[]>> = {};
    STAGE_IDS.slice(0, stageIndex).forEach((id, i) => {
      accepted[id] = picks[i] as string[];
    });
    const stage = stageIndex >= STAGE_IDS.length ? "done" : (STAGE_IDS[stageIndex] as StageId);
    return {
      calcId,
      presetKey,
      method,
      stage,
      accepted,
      within: stage === "done" ? [] : within,
      feedback,
    };
  });

// ---------------------------------------------------------------------------
// Option pools
// ---------------------------------------------------------------------------

/** Pool values drawn from a small set so duplicates and case clashes occur. */
const arbPoolValue: fc.Arbitrary<string> = fc
  .constantFrom("alpha", "bravo", "charlie", "delta", "echo", "foxtrot", "golf", "hotel", "india", "juliet")
  .chain((v) => fc.constantFrom(v, v.toUpperCase(), ` ${v} `));

/** Untagged pools: any length, duplicates, case clashes, and blank entries. */
export const arbPlainPool: fc.Arbitrary<PoolEntry[]> = fc.array(
  fc.oneof({ weight: 8, arbitrary: arbPoolValue }, { weight: 1, arbitrary: fc.constantFrom("", "  ") }).map(
    (value): PoolEntry => ({ value }),
  ),
  { maxLength: 12 },
);

/** Tagged pools for Pick the size: each entry has a rank hint and a kind. */
export const arbTaggedPool: fc.Arbitrary<PoolEntry[]> = fc.array(
  fc.record({
    value: arbPoolValue,
    rankHint: fc.integer({ min: 0, max: 20 }),
    kind: fc.constantFrom<"fitsNotMinimum" | "wrong">("fitsNotMinimum", "wrong"),
  }),
  { maxLength: 12 },
);

export const arbPool: fc.Arbitrary<PoolEntry[]> = fc.oneof(arbPlainPool, arbTaggedPool);

/** Seeds and a correct pick for `buildOptions`. */
export const arbOptionSeed: fc.Arbitrary<string> = fc.string({ maxLength: 16 });
export const arbCorrectPick: fc.Arbitrary<string> = arbPoolValue;

// ---------------------------------------------------------------------------
// Theme choices
// ---------------------------------------------------------------------------

export const arbThemeId: fc.Arbitrary<ThemeId> = fc.constantFrom<ThemeId>("dark", "light");

/** A sequence of theme choices, 0 to 12 long. */
export const arbThemeChoices: fc.Arbitrary<ThemeId[]> = fc.array(arbThemeId, { maxLength: 12 });

export const arbArrowKey: fc.Arbitrary<"ArrowLeft" | "ArrowRight" | "ArrowUp" | "ArrowDown"> = fc.constantFrom(
  "ArrowLeft",
  "ArrowRight",
  "ArrowUp",
  "ArrowDown",
);

// ---------------------------------------------------------------------------
// Generated source text for the static check
// ---------------------------------------------------------------------------

/** Names the static check must flag when found in app source. */
export const NETWORK_NAMES: readonly string[] = ["fetch", "XMLHttpRequest", "WebSocket", "sendBeacon"];

export type GeneratedSource = {
  text: string;
  /** True when the text holds a network name, a test or fixture import, or a fast-check import. */
  offending: boolean;
  /** Which kind of offence the text holds, or "clean". */
  kind: "clean" | "network" | "testImport" | "fixtureImport" | "fastCheckImport";
};

const arbIdent = fc.stringMatching(/^[a-z]{3,8}$/).map((s) => `v_${s}`);

const arbCleanLine: fc.Arbitrary<string> = fc.oneof(
  arbIdent.map((n) => `const ${n} = 1;`),
  arbIdent.map((n) => `export function ${n}() { return 2; }`),
  arbIdent.map((n) => `import { x } from "./${n}";`),
  arbIdent.map((n) => `// ${n} is a plain helper`),
);

const arbOffence: fc.Arbitrary<{ line: string; kind: GeneratedSource["kind"] }> = fc.oneof(
  fc.constantFrom(...NETWORK_NAMES).map((n) => ({ line: `const r = ${n}("/x");`, kind: "network" as const })),
  arbIdent.map((n) => ({ line: `import { t } from "./${n}.test";`, kind: "testImport" as const })),
  arbIdent.map((n) => ({ line: `import { f } from "../test/fixtures/${n}";`, kind: "fixtureImport" as const })),
  fc.constant({ line: `import * as fc from "fast-check";`, kind: "fastCheckImport" as const }),
);

/** Source text with no offence. */
export const arbCleanSource: fc.Arbitrary<GeneratedSource> = fc
  .array(arbCleanLine, { minLength: 1, maxLength: 8 })
  .map((lines) => ({ text: lines.join("\n"), offending: false, kind: "clean" as const }));

/** Source text with exactly one offending line placed among clean lines. */
export const arbOffendingSource: fc.Arbitrary<GeneratedSource> = fc
  .tuple(arbOffence, fc.array(arbCleanLine, { maxLength: 6 }), fc.nat({ max: 6 }))
  .map(([offence, lines, at]) => {
    const out = [...lines];
    out.splice(Math.min(at, out.length), 0, offence.line);
    return { text: out.join("\n"), offending: true, kind: offence.kind };
  });

export const arbGeneratedSource: fc.Arbitrary<GeneratedSource> = fc.oneof(arbCleanSource, arbOffendingSource);
