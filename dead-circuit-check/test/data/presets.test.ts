import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { shippedEntries } from "../../src/App";
import { FIXED } from "../../src/copy/strings";
import { boxFillData } from "../../src/data/boxFill.data";
import { conduitFillData } from "../../src/data/conduitFill.data";
import { motorData } from "../../src/data/motor.data";
import { presetItems } from "../../src/ui/LiveCalculator";
import { APP_ROOT, read, sourceFiles } from "../support/files";

// Validates: Requirements 5.1, 5.3, 5.10, 5.11, 5.12, 12.10 (D11)

const entries = shippedEntries();
const allItems = entries.flatMap((e) => presetItems(e.dataSet));
const byId = (id: string) => allItems.find((i) => i.id === id);
const calcOf = (id: string) => {
  const entry = entries.find((e) => e.plugin.id === id);
  if (!entry) throw new Error(`no plugin ${id}`);
  return entry.plugin;
};

describe("the five Presets", () => {
  it("are offered with their labels in this order across the Registry", () => {
    expect(allItems.map((i) => i.label)).toEqual([
      FIXED.presetFourInchSquareBox,
      FIXED.presetOverfilledBox,
      FIXED.presetTwelveAwgInHalfInchEmt,
      FIXED.presetFiveHpMotor,
      FIXED.presetUndersizedConductor,
    ]);
    expect(allItems.map((i) => i.label)).toEqual([
      "4-inch square box",
      "Overfilled box",
      "#12 in 1/2-inch EMT",
      "5 HP motor",
      "Undersized conductor",
    ]);
  });

  it("each label has one literal, in strings.ts", () => {
    const strings = join(APP_ROOT, "src", "copy", "strings.ts");
    for (const label of Object.values({
      a: FIXED.presetFourInchSquareBox,
      b: FIXED.presetOverfilledBox,
      c: FIXED.presetTwelveAwgInHalfInchEmt,
      d: FIXED.presetFiveHpMotor,
      e: FIXED.presetUndersizedConductor,
    })) {
      const holders = sourceFiles().filter((f) => read(f).includes(`"${label}"`));
      expect(holders, label).toEqual([strings]);
    }
  });

  it("only the two new Presets are liveOnly", () => {
    const flagged = allItems.filter((i) => i.liveOnly === true).map((i) => i.label);
    expect(flagged).toEqual([FIXED.presetOverfilledBox, FIXED.presetUndersizedConductor]);
    for (const i of allItems) {
      if (!flagged.includes(i.label)) expect(i.liveOnly).toBeUndefined();
    }
  });

  it("the two new Presets have no why", () => {
    expect(boxFillData.presets["overfilled-box"].why).toBeUndefined();
    expect(motorData.presets["undersized-conductor"].why).toBeUndefined();
    expect(boxFillData.presets["four-inch-square-box"].why).toBeDefined();
    expect(conduitFillData.presets["twelve-awg-in-half-inch-emt"].why).toBeDefined();
    expect(motorData.presets["five-hp-motor"].why).toBeDefined();
  });

  it("the two new Presets point to entries that exist", () => {
    const box = boxFillData.presets["overfilled-box"];
    expect(box.box in boxFillData.boxes).toBe(true);
    for (const key of Object.keys(box.conductors)) expect(key in boxFillData.conductorSizes).toBe(true);
    const motor = motorData.presets["undersized-conductor"];
    expect(motor.motor in motorData.motors).toBe(true);
    expect(motor.voltage in motorData.voltages).toBe(true);
    expect(motor.phase in motorData.phases).toBe(true);
    expect(motor.chosenConductor !== undefined && motor.chosenConductor in motorData.conductors).toBe(true);
    expect(motor.chosenBreaker !== undefined && motor.chosenBreaker in motorData.breakerSizes).toBe(true);
    expect(byId("overfilled-box")?.fields).not.toBeNull();
    expect(byId("undersized-conductor")?.fields).not.toBeNull();
  });

  it("Overfilled box reads over on the fill check", () => {
    const item = byId("overfilled-box");
    const result = calcOf(boxFillData.calcId).calculate(item?.fields ?? {});
    expect(result.kind).toBe("ok");
    if (result.kind === "ok") {
      expect(result.overall).toBe("over");
      expect(result.parts.map((p) => p.status)).toEqual(["over"]);
    }
  });

  it("4-inch square box reads within on the fill check", () => {
    const result = calcOf(boxFillData.calcId).calculate(byId("four-inch-square-box")?.fields ?? {});
    expect(result.kind === "ok" && result.parts.map((p) => p.status)).toEqual(["within"]);
  });

  it("Undersized conductor reads over on the conductor and within on the breaker", () => {
    const result = calcOf(motorData.calcId).calculate(byId("undersized-conductor")?.fields ?? {});
    expect(result.kind).toBe("ok");
    if (result.kind === "ok") {
      expect(result.parts.map((p) => p.status)).toEqual(["over", "within"]);
    }
  });

  it("5 HP motor keeps no chosen size", () => {
    const preset = motorData.presets["five-hp-motor"];
    expect(preset.chosenConductor).toBeUndefined();
    expect(preset.chosenBreaker).toBeUndefined();
    const fields = byId("five-hp-motor")?.fields ?? {};
    expect(fields.chosenConductor).toBe("");
    expect(fields.chosenBreaker).toBe("");
    const result = calcOf(motorData.calcId).calculate(fields);
    expect(result.kind === "ok" && result.parts.map((p) => p.status)).toEqual([null, null]);
  });
});
