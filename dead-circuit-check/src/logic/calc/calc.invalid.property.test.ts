// FICTIONAL FIXTURES: every value below comes from test fixtures, not from the NEC.
import { describe, expect, it } from "vitest";
import * as fc from "fast-check";
import { buildBoxFill } from "./boxFill";
import { buildConduitFill } from "./conduitFill";
import { buildMotor } from "./motor";
import { toFields as motorToFields } from "./motor";
import type { CalcResult } from "./result";
import {
  boxFillArbitraries,
  conduitArbitraries,
  fixtures,
  motorArbitraries,
} from "../../../test/support/arbitraries";

const RUNS = { numRuns: 100 };

const expectInvalid = (run: () => CalcResult) => {
  let result: CalcResult | undefined;
  expect(() => {
    result = run();
  }).not.toThrow();
  expect(result?.kind).toBe("invalid");
  if (result?.kind === "invalid") expect(result.message.length).toBeGreaterThan(0);
};

describe("calc invalid input", () => {
  // Feature: dead-circuit-check, Property 2: Invalid input returns an invalid result and never throws
  // **Validates: Requirements 3.9, 6.10, 7.3, 7.12, 8.10, 15.5**
  it("box fill returns an invalid result and never throws", () => {
    const plugin = buildBoxFill(fixtures.boxFill);
    fc.assert(
      fc.property(boxFillArbitraries().invalid, (fields) => {
        expectInvalid(() => plugin.calculate(fields));
      }),
      RUNS,
    );
  });

  // Feature: dead-circuit-check, Property 2: Invalid input returns an invalid result and never throws
  it("conduit fill returns an invalid result and never throws", () => {
    const plugin = buildConduitFill(fixtures.conduit);
    fc.assert(
      fc.property(conduitArbitraries().invalid, (fields) => {
        expectInvalid(() => plugin.calculate(fields));
      }),
      RUNS,
    );
  });

  // Feature: dead-circuit-check, Property 2: Invalid input returns an invalid result and never throws
  it("motor returns an invalid result and never throws", () => {
    const plugin = buildMotor(fixtures.motor);
    fc.assert(
      fc.property(motorArbitraries().invalid, (fields) => {
        expectInvalid(() => plugin.calculate(fields));
      }),
      RUNS,
    );
  });

  // Feature: dead-circuit-check, Property 2: Invalid input returns an invalid result and never throws
  it("motor with no table row for the combination is invalid", () => {
    const ds = fixtures.motor;
    const plugin = buildMotor(ds);
    const motors = [...new Set(ds.tableCurrents.map((r) => r.motor))];
    const voltages = [...new Set(ds.tableCurrents.map((r) => r.voltage))];
    const phases = [...new Set(ds.tableCurrents.map((r) => r.phase))];
    const combos = motors.flatMap((motor) =>
      voltages.flatMap((voltage) =>
        phases
          .filter(
            (phase) =>
              !ds.tableCurrents.some(
                (r) => r.motor === motor && r.voltage === voltage && r.phase === phase,
              ),
          )
          .map((phase) => ({ motor, voltage, phase })),
      ),
    );
    if (combos.length === 0) return; // every combination has a row in this fixture
    fc.assert(
      fc.property(fc.constantFrom(...combos), (combo) => {
        const fields = motorToFields({
          ...combo,
          nameplate: null,
          chosenConductor: null,
          chosenBreaker: null,
        });
        expectInvalid(() => plugin.calculate(fields));
      }),
      RUNS,
    );
  });
});
