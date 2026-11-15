// Feature: dead-circuit-check, Property 8: Nameplate changes nothing but the nameplate panel
// **Validates: Requirements 8.6, 8.7, 8.8, 11.8, 11.9, 11.17, 11.18**

import * as fc from "fast-check";
import { describe, it, expect } from "vitest";
import { fixtures, motorArbitraries } from "../../test/support/arbitraries";
import { buildMotor } from "./calc/motor";
import { motorNotes, toDiagramVM } from "./diagramModel";
import type { Fields } from "./fields";

const ds = fixtures.motor;
const plugin = buildMotor(ds);
const arbs = motorArbitraries();
const arbFields = fc.oneof(arbs.valid, arbs.boundary);
const nameMax = ds.ranges.nameplate?.max ?? 500;
const nameMin = Math.max(0, ds.ranges.nameplate?.min ?? 0);
const arbNameplate = fc.oneof(
  fc.constant<number | null>(null),
  fc.integer({ min: nameMin * 10, max: nameMax * 10 }).map((n) => n / 10),
);

function withNameplate(fields: Fields, nameplate: number | null): Fields {
  const { nameplate: _drop, ...rest } = fields as Record<string, string | number>;
  return nameplate === null ? rest : { ...rest, nameplate };
}

const view = { kind: "motor" as const, calcLabel: "Motor branch circuit" };

describe("Property 8: Nameplate changes nothing but the nameplate panel", () => {
  it("two nameplate values give deeply equal CalcResult and DiagramVM", () => {
    fc.assert(
      fc.property(arbFields, arbNameplate, arbNameplate, (fields, n1, n2) => {
        const a = plugin.calculate(withNameplate(fields, n1));
        const b = plugin.calculate(withNameplate(fields, n2));
        expect(a.kind).toBe("ok");
        expect(a).toEqual(b);
        if (a.kind !== "ok" || b.kind !== "ok") return;
        expect(toDiagramVM(a, view)).toEqual(toDiagramVM(b, view));
      }),
      { numRuns: 100 },
    );
  });

  it("the nameplate panel shows if and only if a nameplate value is entered", () => {
    fc.assert(
      fc.property(arbNameplate, (n) => {
        expect(motorNotes(ds, n).showNameplatePanel).toBe(n !== null);
      }),
      { numRuns: 100 },
    );
  });

  it("the notes view data is the same with and without a nameplate", () => {
    fc.assert(
      fc.property(arbNameplate, (n) => {
        const { showNameplatePanel: _a, ...withN } = motorNotes(ds, n);
        const { showNameplatePanel: _b, ...without } = motorNotes(ds, null);
        expect(withN).toEqual(without);
      }),
      { numRuns: 100 },
    );
  });
});
