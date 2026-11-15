// Tests for the calculator arbitraries and the invariant runner. FICTIONAL fixtures only.
// Validates: Requirements 15.2, 15.3

import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { buildBoxFill } from "../../src/logic/calc/boxFill";
import { buildConduitFill } from "../../src/logic/calc/conduitFill";
import { buildMotor } from "../../src/logic/calc/motor";
import { createCalcRegistry, listCalculators } from "../../src/logic/registry";
import type { CalcResult } from "../../src/logic/calc/result";
import type { Fields } from "../../src/logic/fields";
import {
  arbBoxFillDataSet,
  arbCalculatorEntries,
  arbConduitDataSet,
  arbMotorDataSet,
  boxFillArbitraries,
  conduitArbitraries,
  fixtures,
  motorArbitraries,
} from "./arbitraries";
import { runInvariants } from "./runInvariants";

const NUM_RUNS = 100;

const cases = [
  { name: "box fill", plugin: buildBoxFill(fixtures.boxFill), arbs: boxFillArbitraries() },
  { name: "conduit fill", plugin: buildConduitFill(fixtures.conduit), arbs: conduitArbitraries() },
  { name: "motor", plugin: buildMotor(fixtures.motor), arbs: motorArbitraries() },
];

describe.each(cases)("arbitraries: $name", ({ plugin, arbs }) => {
  it("every valid field set is accepted", () => {
    fc.assert(
      fc.property(arbs.valid, (fields) => plugin.calculate(fields).kind === "ok"),
      { numRuns: NUM_RUNS },
    );
  });

  it("every boundary field set is accepted", () => {
    fc.assert(
      fc.property(arbs.boundary, (fields) => plugin.calculate(fields).kind === "ok"),
      { numRuns: NUM_RUNS },
    );
  });

  it("every invalid field set is returned as invalid without throwing", () => {
    fc.assert(
      fc.property(arbs.invalid, (fields) => {
        const out: CalcResult = plugin.calculate(fields);
        return out.kind === "invalid" && out.message.length > 0;
      }),
      { numRuns: NUM_RUNS },
    );
  });

  it("passes every declared invariant on valid and boundary input", () => {
    const reports = runInvariants(plugin, fc.oneof(arbs.valid, arbs.boundary), { numRuns: 50 });
    expect(reports.length).toBe(plugin.invariants.length);
    for (const r of reports) expect(r).toMatchObject({ status: "pass", counterexample: null });
  });
});

describe("random Data_Sets and entry lists", () => {
  it("flag every Data_Set with booleans and keep the fixture shape", () => {
    fc.assert(
      fc.property(
        fc.tuple(arbBoxFillDataSet, arbConduitDataSet, arbMotorDataSet),
        ([box, conduit, motor]) =>
          typeof box.founder_checked === "boolean" &&
          typeof conduit.founder_checked === "boolean" &&
          typeof motor.founder_checked === "boolean" &&
          box.calcId === fixtures.boxFill.calcId &&
          conduit.calcId === fixtures.conduit.calcId &&
          motor.calcId === fixtures.motor.calcId,
      ),
      { numRuns: NUM_RUNS },
    );
  });

  it("builds entry lists with unique ids that register as calculators", () => {
    fc.assert(
      fc.property(arbCalculatorEntries, (entries) => {
        const registry = createCalcRegistry(entries);
        const ids = listCalculators(registry).map((p) => p.id);
        expect(ids).toEqual(entries.map((e) => e.plugin.id));
        expect(new Set(ids).size).toBe(ids.length);
      }),
      { numRuns: NUM_RUNS },
    );
  });
});

describe("runInvariants", () => {
  const plugin = buildBoxFill(fixtures.boxFill);
  const { valid } = boxFillArbitraries();

  it("reports a counterexample for a deliberately broken invariant", () => {
    const broken = {
      ...plugin,
      invariants: [
        { id: "always-fails", description: "broken on purpose", check: () => false },
      ],
    } as unknown as typeof plugin;
    const [report] = runInvariants(broken, valid, { numRuns: 10 });
    expect(report.invariantId).toBe("always-fails");
    expect(report.status).toBe("fail");
    expect(report.counterexample).toBeTruthy();
  });

  it("reports fail, not a throw, when a check throws", () => {
    const throwing = {
      ...plugin,
      invariants: [
        {
          id: "throws",
          description: "throws on purpose",
          check: (_i: Fields, _o: CalcResult) => {
            throw new Error("boom");
          },
        },
      ],
    } as unknown as typeof plugin;
    const [report] = runInvariants(throwing, valid, { numRuns: 10 });
    expect(report.status).toBe("fail");
    expect(report.counterexample).toContain("boom");
  });

  it("reports fail when no arbitrary is supplied for an invariant id", () => {
    const reports = runInvariants(plugin, {});
    expect(reports.length).toBe(plugin.invariants.length);
    for (const r of reports) {
      expect(r.status).toBe("fail");
      expect(r.counterexample).toBeTruthy();
    }
  });
});
