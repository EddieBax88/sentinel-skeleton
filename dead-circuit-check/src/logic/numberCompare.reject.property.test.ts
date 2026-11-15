// Feature: dead-circuit-check, Property 25: Bad number text is rejected without throwing
// **Validates: Requirements 13.8**
// Fixture-built arbitraries only. No NEC value lives here.

import { describe, expect, it } from "vitest";
import * as fc from "fast-check";
import { buildMotor } from "./calc/motor";
import { parseTypedNumber } from "./numberCompare";
import { initialStepState, stepReducer } from "./stageEngine";
import type { CalcOk, StepContext, StepState } from "./stageEngine";
import { availableMethods } from "./trailSets";
import { arbBadNumberText } from "../../test/support/arbitraries.stage";
import { fixtures, motorArbitraries } from "../../test/support/arbitraries";

const RUNS = { numRuns: 150 };

const plugin = buildMotor(fixtures.motor);
const method = availableMethods(fixtures.motor.trails)[0]!;

const arbWhitespace = fc.array(fc.constantFrom(" ", "\t", "\n", "\r", "\u00a0"), { maxLength: 6 }).map((a) => a.join(""));
const arbNonFinite = fc.constantFrom("NaN", "Infinity", "-Infinity", "+Infinity", "1e5", "1E-3", "1,5", "1,000");
const arbAnyBad = fc.oneof(arbBadNumberText, arbWhitespace, arbNonFinite);

describe("Property 25: bad number text is rejected without throwing", () => {
  it("parseTypedNumber returns ok false with a message and never throws", () => {
    fc.assert(
      fc.property(arbAnyBad, (text) => {
        const parsed = parseTypedNumber(text);
        expect(parsed.ok).toBe(false);
        if (!parsed.ok) expect(parsed.message.length).toBeGreaterThan(0);
      }),
      RUNS,
    );
  });

  it("the reducer keeps the stage and the accepted picks, and reports a rejection", () => {
    fc.assert(
      fc.property(motorArbitraries().valid, arbAnyBad, (fields, text) => {
        const result = plugin.calculate(fields);
        fc.pre(result.kind === "ok");
        const ctx: StepContext = { result: result as CalcOk, trails: fixtures.motor.trails, stages: fixtures.motor.stages };
        const state: StepState = { ...initialStepState(fixtures.motor.calcId, "preset", method), stage: "doMath" };
        const next = stepReducer(state, { type: "submitNumber", text }, ctx);
        expect(next.stage).toBe("doMath");
        expect(next.accepted).toEqual(state.accepted);
        expect(next.within).toEqual(state.within);
        expect(next.feedback.kind).toBe("rejected");
      }),
      RUNS,
    );
  });
});
