import { gradeTrail, validateCodeTrail, type CodeTrail, type UserPick } from "@sentinel/skeleton-core";
import { describe, expect, it } from "vitest";
import { validateDataSet, type DataIssue } from "../../src/data/validateDataSet";
import { brokenFixtures } from "../fixtures/brokenData";
import { fictionalBoxFill } from "../fixtures/fictionalBoxFill";
import { fictionalConduit } from "../fixtures/fictionalConduit";
import { fictionalMotor } from "../fixtures/fictionalMotor";

// Requirements 4.7, 4.8, 4.9, 9.3, 9.4, 12.4, 13.17, 21.10. All data here is fictional.

const fixtures = [
  { name: "fictionalBoxFill", ds: fictionalBoxFill },
  { name: "fictionalConduit", ds: fictionalConduit },
  { name: "fictionalMotor", ds: fictionalMotor },
];
const ALL = fixtures.map((f) => f.ds);

const validate = (ds: (typeof ALL)[number]): DataIssue[] => validateDataSet(ds, ALL);

// What each defect must be reported as: the entry and a message fragment.
const expected: Record<string, { entry: RegExp; message: RegExp }> = {
  "empty source": { entry: /^boxes\.fixture-box-a\.volume$/, message: /source is empty/ },
  "NaN value": { entry: /^conductors\.fixture-wire-1\.area$/, message: /not a finite number/ },
  "missing nfpa_checked": { entry: /^conductors\.fixture-cond-1\.ampacity$/, message: /nfpa_checked is missing/ },
  "duplicate key": { entry: /^tableCurrents\[\d+\]$/, message: /duplicate key/ },
  "dangling preset key": { entry: /^presets\.fixture-preset\.box$/, message: /missing key/ },
  "tied orders in one candidate list": { entry: /^boxes\.fixture-box-/, message: /tied order/ },
  "breaker rating above breakerScopeMax": { entry: /^breakerSizes\..*\.rating$/, message: /above breakerScopeMax/ },
  "round-up threshold out of range": { entry: /^rules\.roundUp\.threshold$/, message: /round-up threshold/ },
  // validateDataSet checks pickSize only when candidatesOutput names a keyed group, and the fixtures use
  // "box", so the defect shows up on the lookUp pick. Its wrong options come from other Data_Sets, so
  // this one is validated alone (see `alone` below).
  "pick with no wrong option": { entry: /^stages\.lookUp\./, message: /short pick/ },
  "trail that fails validateCodeTrail": { entry: /^trails\.toc$/, message: /validateCodeTrail/ },
};

const stepsOf = (t: CodeTrail) => t.legs.flat();
const picksOf = (t: CodeTrail): UserPick[] => stepsOf(t).map((s) => ({ level: s.level, value: s.value }));

describe("fictional fixtures", () => {
  it.each(fixtures)("validateDataSet reports nothing for $name", ({ ds }) => {
    expect(validate(ds)).toEqual([]);
  });

  it.each(fixtures)("every trail of $name passes validateCodeTrail", ({ ds }) => {
    const trails = Object.values(ds.trails).filter((t) => t !== undefined) as CodeTrail[];
    expect(trails.length).toBeGreaterThan(0);
    for (const t of trails) expect(validateCodeTrail(t).ok).toBe(true);
  });

  it.each(fixtures)("gradeTrail returns matched for picks built from each trail of $name", ({ ds }) => {
    const trails = Object.values(ds.trails).filter((t) => t !== undefined) as CodeTrail[];
    for (const t of trails) {
      const result = gradeTrail({ trails: [t] }, picksOf(t));
      expect(result.matched).toBe(true);
      expect(result.stepResults.every((r) => r.verdict === "correct")).toBe(true);
    }
  });

  it("every Preset key resolves in the fixtures", () => {
    const has = (group: object, key: unknown) => typeof key === "string" && key in group;
    const hasAll = (group: object, map: object | undefined) =>
      Object.keys(map ?? {}).every((k) => has(group, k));

    for (const p of Object.values(fictionalBoxFill.presets)) {
      expect(has(fictionalBoxFill.boxes, p.box)).toBe(true);
      expect(hasAll(fictionalBoxFill.conductorSizes, p.conductors)).toBe(true);
      expect(hasAll(fictionalBoxFill.conductorSizes, p.devices)).toBe(true);
      expect(hasAll(fictionalBoxFill.conductorSizes, p.grounds)).toBe(true);
    }
    for (const p of Object.values(fictionalConduit.presets)) {
      expect(has(fictionalConduit.conduits, p.conduit)).toBe(true);
      expect(hasAll(fictionalConduit.conductors, p.conductors)).toBe(true);
    }
    for (const p of Object.values(fictionalMotor.presets)) {
      expect(has(fictionalMotor.motors, p.motor)).toBe(true);
      expect(has(fictionalMotor.voltages, p.voltage)).toBe(true);
      expect(has(fictionalMotor.phases, p.phase)).toBe(true);
      if (p.chosenConductor !== undefined) expect(has(fictionalMotor.conductors, p.chosenConductor)).toBe(true);
      if (p.chosenBreaker !== undefined) expect(has(fictionalMotor.breakerSizes, p.chosenBreaker)).toBe(true);
    }
  });

  it("no pick is short of wrong options", () => {
    for (const { ds } of fixtures) {
      expect(validate(ds).filter((i) => i.message.includes("short pick"))).toEqual([]);
    }
  });
});

describe("broken fixtures", () => {
  it("has an expectation for every broken fixture", () => {
    expect(brokenFixtures.map((b) => b.label).sort()).toEqual(Object.keys(expected).sort());
  });

  it.each(brokenFixtures.map((b) => [b.label, b] as const))("%s is reported", (label, broken) => {
    const want = expected[label];
    const alone = label === "pick with no wrong option";
    const issues = alone ? validateDataSet(broken.dataSet, [broken.dataSet]) : validate(broken.dataSet);
    expect(issues.some((i) => want.entry.test(i.entry) && want.message.test(i.message))).toBe(true);
  });
});
