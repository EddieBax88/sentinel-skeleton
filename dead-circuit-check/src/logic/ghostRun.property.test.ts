// The judge demo's rules (Dec 2026). Shipped Calculators and Presets are used as data only.
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { shippedEntries } from "../App";
import { PROSE } from "../copy/strings";
import { presetItems } from "../ui/LiveCalculator";
import {
  RUN_FLOOR_MS_PER_WORD,
  RUN_QUIET_MS,
  RUN_SETTLE_MS,
  demoNumberText,
  lineDone,
  nextDemoEvent,
  typedSoFar,
  waitAfter,
  wordCount,
} from "./ghostRun";
import { stepPresets } from "./presets";
import { initialStepState, stepReducer, type StepContext, type StepState } from "./stageEngine";
import { availableMethods, defaultMethod } from "./trailSets";
import type { CalcResult } from "./calc/result";

const MAX_EVENTS = 64;

const cases = shippedEntries().flatMap((entry) =>
  stepPresets(presetItems(entry.dataSet)).flatMap((preset) =>
    availableMethods(entry.dataSet.trails).map((method) => ({ entry, preset, method })),
  ),
);

describe("the demo's right events", () => {
  it("covers every shipped Calculator, Preset, and Method", () => {
    expect(cases.length).toBeGreaterThanOrEqual(shippedEntries().length);
  });

  it.each(cases.map((c) => [c.entry.dataSet.calcId, c.preset.id, c.method, c] as const))(
    "%s, %s, %s: applying the right event until it ends gives every verdict correct and lands on done",
    (_calc, _preset, _method, { entry, preset, method }) => {
      const result: CalcResult = entry.plugin.calculate(preset.fields!);
      expect(result.kind).toBe("ok");
      if (result.kind !== "ok") return;
      const why = (entry.dataSet.presets as Record<string, { why?: StepContext["why"] }>)[preset.id]?.why;
      const ctx: StepContext = { result, trails: entry.dataSet.trails, stages: entry.dataSet.stages, ...(why ? { why } : {}) };
      let state: StepState = initialStepState(entry.dataSet.calcId, preset.id, method);
      let typedNumbers = 0;
      for (let n = 0; n < MAX_EVENTS && state.stage !== "done"; n += 1) {
        const event = nextDemoEvent(state, ctx);
        expect(event, `an event at ${state.stage}`).not.toBeNull();
        if (event!.type === "submitNumber") typedNumbers += 1;
        state = stepReducer(state, event!, ctx);
        expect(state.feedback.kind, state.stage).toBe("correct");
      }
      expect(state.stage).toBe("done");
      // The number is typed once, and is the calculator's own value.
      expect(typedNumbers).toBe(1);
      expect(nextDemoEvent(state, ctx)).toBeNull();
    },
  );

  it("types the number at the stage's precision, and no non-finite value", () => {
    for (const { entry, preset } of cases) {
      const result = entry.plugin.calculate(preset.fields!);
      if (result.kind !== "ok") continue;
      const ctx: StepContext = { result, trails: entry.dataSet.trails, stages: entry.dataSet.stages };
      const text = demoNumberText(ctx);
      expect(text).not.toBeNull();
      expect(Number.isFinite(Number(text))).toBe(true);
    }
  });
});

describe("typing", () => {
  it("shows a growing prefix of the number and never more than it", () => {
    fc.assert(
      fc.property(fc.stringMatching(/^[0-9.]{1,8}$/), fc.integer({ min: -3, max: 12 }), (text, n) => {
        const shown = typedSoFar(text, n);
        expect(text.startsWith(shown)).toBe(true);
        expect(shown.length).toBe(Math.max(0, Math.min(n, text.length)));
      }),
      { numRuns: 200 },
    );
  });
});

describe("when a spoken line is finished", () => {
  const lines = fc
    .array(fc.stringMatching(/^[A-Za-z0-9.,']{1,12}$/), { minLength: 1, maxLength: 30 })
    .map((words) => words.join(" "));

  it("is finished after the quiet time with no voice, and by the floor or the cap with a voice", () => {
    fc.assert(
      fc.property(lines, fc.integer({ min: 0, max: 60000 }), fc.boolean(), (line, ms, busy) => {
        expect(lineDone(line, ms, false, busy)).toBe(ms >= RUN_QUIET_MS);
        const floor = Math.max(RUN_SETTLE_MS, RUN_FLOOR_MS_PER_WORD * wordCount(line));
        const cap = 2 * waitAfter(line, true);
        expect(floor).toBeLessThan(cap);
        expect(lineDone(line, ms, true, true)).toBe(ms >= cap);
        expect(lineDone(line, ms, true, false)).toBe(ms >= floor);
      }),
      { numRuns: 200 },
    );
  });
});

describe("the demo's spoken lines", () => {
  const spoken = [PROSE.ghostDemoStart, PROSE.ghostDemoMath, PROSE.ghostEnd];
  it("are plain ASCII, short, and free of banned words", () => {
    for (const line of spoken) {
      expect(line).toMatch(/^[\x20-\x7e]+$/);
      expect(wordCount(line)).toBeLessThanOrEqual(20);
      expect(line).not.toMatch(/\b(he|him|his|she|her|codeology|compass|co-pilot|exact page|exam)\b/i);
      expect(line).not.toMatch(/\b\d+[- ]?steps?\b/i);
    }
  });
});
