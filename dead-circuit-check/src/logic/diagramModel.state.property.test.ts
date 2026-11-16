// Feature: dead-circuit-check, Property 17: Diagram red state follows the status, per part
// **Validates: Requirements 11.4, 11.5, 11.6, 11.7, 11.10, 11.15**

import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { toDiagramVM, type CalcOk, type DiagramKind, type PartVM } from "./diagramModel";
import type { Status } from "./calc/result";
import { statusWord, type StatusRule } from "./statusWords";

const status = fc.constantFrom<Status>("within", "over");
const count = fc.integer({ min: 0, max: 500 });

function okResult(parts: CalcOk["parts"], numbers: Record<string, number>): CalcOk {
  return { kind: "ok", calcId: "x", overall: null, parts, numbers, usedKeys: {}, candidates: {} };
}

function checkPart(vm: PartVM, expected: Status, rule: StatusRule = "limit") {
  expect(vm.state === "over").toBe(expected === "over");
  expect(vm.stateText.toLowerCase()).toContain(statusWord(rule, expected).toLowerCase());
  if (expected === "over") {
    expect(vm.marker).toBe("hatch");
  } else {
    expect(vm.state).toBe("within");
    expect(vm.marker).toBe("check");
  }
}

describe("Property 17: diagram red state follows the status, per part", () => {
  for (const kind of ["box", "conduit"] as const satisfies readonly DiagramKind[]) {
    it(`${kind}: the fill part is over iff its status is over`, () => {
      fc.assert(
        fc.property(status, count, count, (s, a, b) => {
          const numbers: Record<string, number> =
            kind === "box"
              ? { needed: a, boxVolume: b, remaining: b - a }
              : { totalArea: a, allowedArea: b, remaining: b - a };
          const vm = toDiagramVM(okResult([{ id: "fill", label: "Fill", status: s }], numbers), {
            kind,
            calcLabel: "Calc",
          });
          expect(vm.parts).toHaveLength(1);
          checkPart(vm.parts[0], s);
          expect(vm.overflowText !== undefined).toBe(s === "over");
        }),
        { numRuns: 100 },
      );
    });
  }

  it("motor: conductors and breaker are over independently; motor part stays idle", () => {
    fc.assert(
      fc.property(status, status, count, (c, br, n) => {
        const vm = toDiagramVM(
          okResult(
            [
              { id: "conductors", label: "Conductors", status: c },
              { id: "breaker", label: "Breaker", status: br },
            ],
            { tableCurrent: n, minAmpacity: n, maxBreaker: n },
          ),
          { kind: "motor", calcLabel: "Motor" },
        );
        const byId = (id: string) => vm.parts.find((p) => p.id === id)!;
        expect(byId("motor").state).toBe("idle");
        expect(byId("motor").marker).toBe("none");
        checkPart(byId("conductors"), c, "min");
        checkPart(byId("breaker"), br, "max");
      }),
      { numRuns: 100 },
    );
  });
});
