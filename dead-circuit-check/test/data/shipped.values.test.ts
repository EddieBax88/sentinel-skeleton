import { describe, expect, it } from "vitest";
import { boxFillData } from "../../src/data/boxFill.data";
import { conduitFillData } from "../../src/data/conduitFill.data";
import { motorData } from "../../src/data/motor.data";
import { buildBoxFill } from "../../src/logic/calc/boxFill";
import { buildConduitFill, evaluateConduit } from "../../src/logic/calc/conduitFill";
import { buildMotor } from "../../src/logic/calc/motor";
import type { CalcResult } from "../../src/logic/calc/result";

// Arithmetic on the real, founder-entered Data_Sets, run through the real calculators.

type Ok = Extract<CalcResult, { kind: "ok" }>;
function ok(r: CalcResult): Ok {
  if (r.kind !== "ok") throw new Error(`expected ok, got invalid: ${r.message}`);
  return r;
}

describe("box fill, real data", () => {
  const plugin = buildBoxFill(boxFillData);
  const preset = boxFillData.presets["four-inch-square-box"]!;
  const run = (box: string) =>
    ok(plugin.calculate({ box, clamps: "none", "conductors.12-awg": 13 }));

  it("the Preset needs 29.25 and fits the 4 x 2-1/8 box", () => {
    expect(preset.box).toBe("sq-4-2-1-8");
    const r = run(preset.box);
    expect(r.numbers.needed).toBeCloseTo(29.25, 9);
    expect(r.overall).toBe("within");
  });

  it("the 4 x 2-1/8 box is the smallest that fits", () => {
    const r = run(preset.box);
    const candidates = r.candidates.box!;
    const fitting = candidates.filter((c) => c.status === "within").sort((a, b) => a.order - b.order);
    expect(fitting[0]!.key).toBe("sq-4-2-1-8");
    expect(candidates.filter((c) => c.status === "over").map((c) => c.key).sort()).toEqual([
      "sq-4-1-1-2",
      "sq-4-1-1-4",
    ]);
  });
});

describe("conduit fill, real data", () => {
  const plugin = buildConduitFill(conduitFillData);
  const status = (conduit: string, size: string, n: number) =>
    ok(plugin.calculate({ conduit, [`conductors.${size}`]: n })).overall;

  it("the Preset: 9 of 12 AWG in 1/2 EMT is within, 10 is over", () => {
    const preset = conduitFillData.presets["twelve-awg-in-half-inch-emt"]!;
    expect(preset.conduit).toBe("emt-1-2");
    expect(preset.conductors).toEqual({ "12-awg": 9 });
    expect(status("emt-1-2", "12-awg", 9)).toBe("within");
    expect(status("emt-1-2", "12-awg", 10)).toBe("over");
  });

  it("rounds up at the same size: 22 of 14 AWG in 3/4 EMT is within, 23 is over", () => {
    expect(status("emt-3-4", "14-awg", 22)).toBe("within");
    expect(status("emt-3-4", "14-awg", 23)).toBe("over");
  });

  it("does not round up below the threshold: 9 of 12 AWG is the most 1/2 EMT holds", () => {
    const ev = evaluateConduit(conduitFillData, "emt-1-2", { "12-awg": 9 });
    expect(ev.kind).toBe("ok");
    if (ev.kind === "ok") expect(ev.holdCount).toBe(9);
    // 10 wires would fit by area alone only if rounded; the plain area is over.
    expect(status("emt-1-2", "12-awg", 10)).toBe("over");
  });

  it("one wire uses the oneWire column and two wires use the twoWires column", () => {
    const one = evaluateConduit(conduitFillData, "emt-1-2", { "12-awg": 1 });
    const two = evaluateConduit(conduitFillData, "emt-1-2", { "12-awg": 2 });
    if (one.kind !== "ok" || two.kind !== "ok") throw new Error("expected ok");
    expect(one.column).toBe("oneWire");
    expect(one.allowedArea).toBeCloseTo(0.161, 9);
    expect(two.column).toBe("twoWires");
    expect(two.allowedArea).toBeCloseTo(0.094, 9);
  });

  it("mixed sizes compare the summed area to the overTwo column with no round-up", () => {
    // 21 of 14 AWG plus 1 of 12 AWG: 0.2037 + 0.0133 = 0.2170 against 0.213 in 3/4 EMT.
    const over = evaluateConduit(conduitFillData, "emt-3-4", { "14-awg": 21, "12-awg": 1 });
    if (over.kind !== "ok") throw new Error("expected ok");
    expect(over.column).toBe("overTwo");
    expect(over.holdCount).toBeUndefined();
    expect(over.totalArea).toBeCloseTo(0.217, 9);
    expect(over.allowedArea).toBeCloseTo(0.213, 9);
    expect(over.status).toBe("over");
    // 4 of 14 AWG plus 4 of 12 AWG: 0.0388 + 0.0532 = 0.0920 against 0.122 in 1/2 EMT.
    const within = evaluateConduit(conduitFillData, "emt-1-2", { "14-awg": 4, "12-awg": 4 });
    if (within.kind !== "ok") throw new Error("expected ok");
    expect(within.totalArea).toBeCloseTo(0.092, 9);
    expect(within.allowedArea).toBeCloseTo(0.122, 9);
    expect(within.status).toBe("within");
  });
});

describe("motor branch circuit, real data", () => {
  const plugin = buildMotor(motorData);
  const run = (motor: string, voltage: string) =>
    ok(plugin.calculate({ motor, voltage, phase: "three-phase" }));

  it("the Preset, 5 HP at 230 V", () => {
    const preset = motorData.presets["five-hp-motor"]!;
    expect(preset).toMatchObject({ motor: "5-hp", voltage: "230-v", phase: "three-phase" });
    expect(preset.sampleNameplate).toBeUndefined();
    expect(preset.chosenConductor).toBeUndefined();
    expect(preset.chosenBreaker).toBeUndefined();
    const r = run("5-hp", "230-v");
    expect(r.numbers.tableCurrent).toBeCloseTo(15.2, 9);
    expect(r.numbers.minAmpacity).toBeCloseTo(19.0, 9);
    expect(r.usedKeys.smallestConductor).toBe("14-awg");
    expect(r.numbers.maxBreaker).toBeCloseTo(38, 9);
    expect(r.numbers.allowedBreaker).toBe(40);
  });

  it("5 HP at 208 V", () => {
    const r = run("5-hp", "208-v");
    expect(r.numbers.tableCurrent).toBeCloseTo(16.7, 9);
    expect(r.numbers.minAmpacity).toBeCloseTo(20.875, 9);
    expect(r.usedKeys.smallestConductor).toBe("12-awg");
  });

  it("7-1/2 HP at 208 V", () => {
    const r = run("7-1-2-hp", "208-v");
    expect(r.numbers.tableCurrent).toBeCloseTo(24.2, 9);
    expect(r.numbers.maxBreaker).toBeCloseTo(60.5, 9);
    expect(r.numbers.allowedBreaker).toBe(70);
  });
});
