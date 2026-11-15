import { describe, expect, it } from "vitest";
import { fictionalBoxFill } from "../../../test/fixtures/fictionalBoxFill";
import { buildBoxFill } from "./boxFill";
import type { CalcResult } from "./result";

const plugin = buildBoxFill(fictionalBoxFill);
const W1 = "fixture-wire-1";
const W2 = "fixture-wire-2";
const W3 = "fixture-wire-3";

type Ok = Extract<CalcResult, { kind: "ok" }>;
function ok(r: CalcResult): Ok {
  if (r.kind !== "ok") throw new Error(`expected ok, got invalid: ${r.message}`);
  return r;
}

describe("Box_Fill_Calculator examples (fictional fixture)", () => {
  it("clamps present with no conductor count gives an invalid result", () => {
    const r = plugin.calculate({ box: "fixture-box-a", clamps: "present" });
    expect(r.kind).toBe("invalid");
    if (r.kind === "invalid") expect(r.field).toBe("clamps");

    const withOtherItems = plugin.calculate({
      box: "fixture-box-a",
      clamps: "present",
      [`devices.${W1}`]: 1,
      [`grounds.${W1}`]: 1,
    });
    expect(withOtherItems.kind).toBe("invalid");
  });

  describe("ground count against the fixture threshold (4)", () => {
    const grounds = (n: number) =>
      ok(plugin.calculate({ box: "fixture-box-e", clamps: "none", [`grounds.${W1}`]: n }));

    it("below the threshold counts the flat allowance", () => {
      expect(grounds(3).breakdown?.grounds).toBe(1);
    });
    it("at the threshold counts the flat allowance", () => {
      expect(grounds(4).breakdown?.grounds).toBe(1);
    });
    it("above the threshold adds the fraction for each extra ground", () => {
      expect(grounds(5).breakdown?.grounds).toBeCloseTo(1.25, 9);
      expect(grounds(6).breakdown?.grounds).toBeCloseTo(1.5, 9);
    });
    it("zero grounds adds nothing", () => {
      expect(grounds(0).breakdown?.grounds).toBe(0);
    });
  });

  it("the largest conductor is decided by rank, not by count", () => {
    const r = ok(
      plugin.calculate({
        box: "fixture-box-e",
        clamps: "present",
        [`conductors.${W1}`]: 5,
        [`conductors.${W3}`]: 1,
        [`conductors.${W2}`]: 2,
      }),
    );
    expect(r.numbers.largestConductorRank).toBe(3);
    // Clamp allowance uses wire 3 (allowance 3) once.
    expect(r.breakdown?.clamps).toBe(3);
    // 5*1 + 2*2 + 1*3
    expect(r.breakdown?.conductors).toBe(12);
    expect(r.numbers.needed).toBe(15);
  });

  it("the largest ground is decided by rank", () => {
    const r = ok(
      plugin.calculate({
        box: "fixture-box-e",
        clamps: "none",
        [`grounds.${W1}`]: 2,
        [`grounds.${W3}`]: 1,
      }),
    );
    expect(r.breakdown?.grounds).toBe(3);
  });

  it("status at equal volume is within the limit, and one above is over", () => {
    // Box A holds 10; ten wire-1 conductors need exactly 10.
    const equal = ok(plugin.calculate({ box: "fixture-box-a", clamps: "none", [`conductors.${W1}`]: 10 }));
    expect(equal.numbers.needed).toBe(10);
    expect(equal.numbers.boxVolume).toBe(10);
    expect(equal.numbers.remaining).toBe(0);
    expect(equal.overall).toBe("within");

    const above = ok(plugin.calculate({ box: "fixture-box-a", clamps: "none", [`conductors.${W1}`]: 11 }));
    expect(above.overall).toBe("over");
  });
});
