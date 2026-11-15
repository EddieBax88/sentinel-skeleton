// Property test for calculator determinism, using the fictional fixtures only.
// Feature: dead-circuit-check, Property 1: Calculators are deterministic
// **Validates: Requirements 3.7, 6.12, 7.11, 8.9**

import * as fc from "fast-check";
import { describe, it, expect } from "vitest";
import {
  boxFillArbitraries,
  conduitArbitraries,
  motorArbitraries,
  fixtures,
} from "../../../test/support/arbitraries";
import { buildBoxFill } from "./boxFill";
import { buildConduitFill } from "./conduitFill";
import { buildMotor } from "./motor";

const cases = [
  { name: "box fill", plugin: buildBoxFill(fixtures.boxFill), arbs: boxFillArbitraries() },
  { name: "conduit fill", plugin: buildConduitFill(fixtures.conduit), arbs: conduitArbitraries() },
  { name: "motor", plugin: buildMotor(fixtures.motor), arbs: motorArbitraries() },
];

describe("Property 1: Calculators are deterministic", () => {
  for (const { name, plugin, arbs } of cases) {
    it(`${name}: two calls on equal fields return deeply equal results`, () => {
      fc.assert(
        fc.property(fc.oneof(arbs.valid, arbs.boundary), (fields) => {
          const copy = JSON.parse(JSON.stringify(fields));
          const first = plugin.calculate(fields);
          const second = plugin.calculate(copy);
          expect(second).toEqual(first);
        }),
        { numRuns: 100 },
      );
    });
  }
});
