import { describe, expect, it } from "vitest";
import { createRegistry } from "@sentinel/skeleton-core";
import type { RegistryEntry } from "@sentinel/skeleton-core";
import { boxFillData } from "../data/boxFill.data";
import { conduitFillData } from "../data/conduitFill.data";
import { motorData } from "../data/motor.data";
import { buildBoxFill } from "./calc/boxFill";
import { buildConduitFill } from "./calc/conduitFill";
import { buildMotor } from "./calc/motor";
import { createCalcRegistry, dataSetFor, eraseCalc, listCalculators } from "./registry";
import type { CalculatorEntry } from "./registry";

const entries = (): CalculatorEntry[] => [
  { plugin: buildBoxFill(boxFillData) as CalculatorEntry["plugin"], dataSet: boxFillData },
  { plugin: buildConduitFill(conduitFillData), dataSet: conduitFillData },
  { plugin: buildMotor(motorData) as CalculatorEntry["plugin"], dataSet: motorData },
];

describe("calculator registry", () => {
  it("holds all three Calculators, read through listCalculators", () => {
    const reg = createCalcRegistry(entries());
    const ids = listCalculators(reg).map((p) => p.id);
    expect(ids).toEqual([boxFillData.calcId, conduitFillData.calcId, motorData.calcId]);
    expect(new Set(ids).size).toBe(3);
  });

  it("keeps each Data_Set beside its Calculator id", () => {
    const reg = createCalcRegistry(entries());
    expect(dataSetFor(reg, boxFillData.calcId)).toBe(boxFillData);
    expect(dataSetFor(reg, conduitFillData.calcId)).toBe(conduitFillData);
    expect(dataSetFor(reg, motorData.calcId)).toBe(motorData);
    expect(dataSetFor(reg, "nope")).toBeUndefined();
  });

  it("throws on a duplicate id and reports the id", () => {
    const dup = [...entries(), entries()[0]];
    expect(() => createCalcRegistry(dup)).toThrow(boxFillData.calcId);
  });

  it("skips a non-Calculator entry without error", () => {
    const reg = createRegistry();
    for (const e of entries()) reg.register(eraseCalc(e.plugin));
    const trail = { id: "some-trail", label: "Trail" } as unknown as RegistryEntry;
    expect(() => reg.register(trail)).not.toThrow();
    expect(reg.list()).toHaveLength(4);
    expect(() => listCalculators(reg)).not.toThrow();
    expect(listCalculators(reg).map((p) => p.id)).not.toContain("some-trail");
    expect(listCalculators(reg)).toHaveLength(3);
  });
});
