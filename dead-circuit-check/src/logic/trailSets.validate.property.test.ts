// Feature: dead-circuit-check, Property 10: Every trail validates and grades itself correct
// Fictional fixtures only.
// **Validates: Requirements 9.1, 9.2, 9.4, 9.13**

import * as fc from "fast-check";
import { describe, it, expect } from "vitest";
import { gradeTrail, validateCodeTrail } from "@sentinel/skeleton-core";
import type { CodeTrail, UserPick } from "@sentinel/skeleton-core";
import {
  boxFillArbitraries,
  conduitArbitraries,
  motorArbitraries,
  fixtures,
} from "../../test/support/arbitraries";
import { buildBoxFill } from "./calc/boxFill";
import { buildConduitFill } from "./calc/conduitFill";
import { buildMotor } from "./calc/motor";
import { gradingInput } from "./trailSets";

const MIN_RUNS = 100;

const calculators = [
  { plugin: buildBoxFill(fixtures.boxFill), arbs: boxFillArbitraries() },
  { plugin: buildConduitFill(fixtures.conduit), arbs: conduitArbitraries() },
  { plugin: buildMotor(fixtures.motor), arbs: motorArbitraries() },
];

const picksFor = (trail: CodeTrail): UserPick[] =>
  trail.legs.flatMap((leg) => leg.map((s) => ({ level: s.level, value: s.value })));

describe("Property 10: every trail validates and grades itself correct", () => {
  for (const { plugin, arbs } of calculators) {
    it(`${plugin.id}: trails are one set, validate, and grade themselves correct`, () => {
      const fieldPairs = fc.tuple(
        fc.oneof(arbs.valid, arbs.boundary),
        fc.oneof(arbs.valid, arbs.boundary),
      );
      fc.assert(
        fc.property(fieldPairs, ([a, b]) => {
          const setA = plugin.trails(a as never);
          const setB = plugin.trails(b as never);
          expect(setA).toEqual(setB);
          expect(setA.length).toBeGreaterThan(0);
          for (const trail of setA) {
            expect(validateCodeTrail(trail).ok).toBe(true);
            const picks = picksFor(trail);
            expect(gradeTrail({ trails: [trail] }, picks).matched).toBe(true);
            const input = gradingInput(trail, picks);
            expect(gradeTrail(input.drill, input.picks).matched).toBe(true);
          }
        }),
        { numRuns: MIN_RUNS },
      );
    });
  }
});
