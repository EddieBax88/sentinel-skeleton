// Property test: conduit circles never overlap and always sit inside the conduit wall.
// Fictional fixtures only. No NEC values.

import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { conduitArbitraries, fixtures } from "../../../test/support/arbitraries";
import { buildConduitFill, parseFields } from "../../logic/calc/conduitFill";
import { CONDUIT_GEOMETRY, conductorDots, conductorTotal, type ConduitConductor } from "./ConduitDiagram";

const ds = fixtures.conduit;
const plugin = buildConduitFill(ds);
const { cx, cy, outerR } = CONDUIT_GEOMETRY;

function expectClean(dots: ReturnType<typeof conductorDots>) {
  for (const d of dots) expect(Math.hypot(d.x - cx, d.y - cy) + d.r).toBeLessThanOrEqual(outerR);
  for (let i = 0; i < dots.length; i++) {
    for (let j = i + 1; j < dots.length; j++) {
      const gap = Math.hypot(dots[i].x - dots[j].x, dots[i].y - dots[j].y) - dots[i].r - dots[j].r;
      expect(gap).toBeGreaterThan(0);
    }
  }
}

describe("conduit diagram layout", () => {
  it("draws no overlapping circles for the within-the-limit fixture cases, all inside the wall", () => {
    const arb = conduitArbitraries();
    let within = 0;
    fc.assert(
      fc.property(fc.oneof(arb.valid, arb.boundary), (fields) => {
        const r = plugin.calculate(fields);
        if (r.kind !== "ok" || r.overall !== "within") return;
        within++;
        const parsed = parseFields(ds, fields);
        if (!parsed.ok) return;
        const conductors: ConduitConductor[] = Object.entries(ds.conductors).map(([key, c]) => ({
          key,
          label: c.label,
          count: parsed.value.counts[key] ?? 0,
          area: c.area.value,
        }));
        const dots = conductorDots(conductors, r.numbers.allowedArea);
        expectClean(dots);
        expect(dots.length).toBeLessThanOrEqual(conductorTotal(conductors));
      }),
      { numRuns: 300 },
    );
    expect(within).toBeGreaterThan(0);
  });

  it("draws every conductor when the count is small", () => {
    const conductors: ConduitConductor[] = [
      { key: "a", label: "A", count: 3, area: 10 },
      { key: "b", label: "B", count: 2, area: 20 },
    ];
    const dots = conductorDots(conductors, 200);
    expect(dots).toHaveLength(5);
    expectClean(dots);
  });

  it("draws only the circles that fit cleanly when the count is too high", () => {
    const conductors: ConduitConductor[] = [{ key: "a", label: "A", count: 100, area: 10 }];
    const dots = conductorDots(conductors, 200);
    expect(dots.length).toBeGreaterThan(0);
    expect(dots.length).toBeLessThan(100);
    expectClean(dots);
  });
});
