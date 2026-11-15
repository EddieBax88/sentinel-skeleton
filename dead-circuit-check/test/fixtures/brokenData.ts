// FICTIONAL FIXTURES. Not real NEC content.
// Each export below is a copy of a fictional Data_Set with exactly one defect.
// Every name, number, and source is made up for tests and matches no NEC value.
// No production file imports this file.

import type { BoxFillDataSet, ConduitFillDataSet, MotorDataSet } from "../../src/data/types";
import { fictionalBoxFill } from "./fictionalBoxFill";
import { fictionalConduit } from "./fictionalConduit";
import { fictionalMotor } from "./fictionalMotor";

export type BrokenFixture = {
  /** Short name of the one defect. */
  readonly label: string;
  /** The Data_Set with that one defect. */
  readonly dataSet: BoxFillDataSet | ConduitFillDataSet | MotorDataSet;
};

const S = "FICTIONAL fixture table BROKEN-A";

// ---- Empty source (box fill) ----
export const brokenEmptySource: BrokenFixture = {
  label: "empty source",
  dataSet: {
    ...fictionalBoxFill,
    boxes: {
      ...fictionalBoxFill.boxes,
      "fixture-box-a": {
        ...fictionalBoxFill.boxes["fixture-box-a"],
        volume: { value: 10, source: "", nfpa_checked: false },
      },
    },
  } as BoxFillDataSet,
};

// ---- NaN value (conduit) ----
export const brokenNaNValue: BrokenFixture = {
  label: "NaN value",
  dataSet: {
    ...fictionalConduit,
    conductors: {
      ...fictionalConduit.conductors,
      "fixture-wire-1": {
        ...fictionalConduit.conductors["fixture-wire-1"],
        area: { value: Number.NaN, source: S, nfpa_checked: false },
      },
    },
  } as ConduitFillDataSet,
};

// ---- Missing nfpa_checked (motor) ----
export const brokenMissingNfpaChecked: BrokenFixture = {
  label: "missing nfpa_checked",
  dataSet: {
    ...fictionalMotor,
    conductors: {
      ...fictionalMotor.conductors,
      "fixture-cond-1": {
        ...fictionalMotor.conductors["fixture-cond-1"],
        ampacity: { value: 15, source: S },
      },
    },
  } as unknown as MotorDataSet,
};

// ---- Duplicate key (motor): the same motor, voltage, and phase appear in two table rows ----
export const brokenDuplicateKey: BrokenFixture = {
  label: "duplicate key",
  dataSet: {
    ...fictionalMotor,
    tableCurrents: [...fictionalMotor.tableCurrents, fictionalMotor.tableCurrents[0]],
  },
};

// ---- Dangling preset key (box fill) ----
export const brokenDanglingPreset: BrokenFixture = {
  label: "dangling preset key",
  dataSet: {
    ...fictionalBoxFill,
    presets: {
      "fixture-preset": {
        ...fictionalBoxFill.presets["fixture-preset"],
        box: "fixture-box-missing",
      },
    },
  },
};

// ---- Tied orders in one candidate list (box fill): two boxes share rank 2 ----
export const brokenTiedOrders: BrokenFixture = {
  label: "tied orders in one candidate list",
  dataSet: {
    ...fictionalBoxFill,
    boxes: {
      ...fictionalBoxFill.boxes,
      "fixture-box-c": {
        ...fictionalBoxFill.boxes["fixture-box-c"],
        rank: fictionalBoxFill.boxes["fixture-box-b"].rank,
      },
    },
  },
};

// ---- Breaker rating above breakerScopeMax (motor): scope ends below the 50 rating ----
export const brokenBreakerAboveScope: BrokenFixture = {
  label: "breaker rating above breakerScopeMax",
  dataSet: {
    ...fictionalMotor,
    rules: {
      ...fictionalMotor.rules!,
      breakerScopeMax: { value: 45, source: S, nfpa_checked: false },
    },
  },
};

// ---- Round-up threshold out of range (conduit): 1.5 is not below 1 ----
export const brokenRoundUpThreshold: BrokenFixture = {
  label: "round-up threshold out of range",
  dataSet: {
    ...fictionalConduit,
    rules: {
      ...fictionalConduit.rules!,
      roundUp: {
        ...fictionalConduit.rules!.roundUp,
        threshold: { value: 1.5, source: S, nfpa_checked: false },
      },
    },
  },
};

// ---- A pick with no wrong option (box fill): only one box, so "pick-box" has no wrong choice ----
export const brokenPickNoWrongOption: BrokenFixture = {
  label: "pick with no wrong option",
  dataSet: {
    ...fictionalBoxFill,
    boxes: { "fixture-box-a": fictionalBoxFill.boxes["fixture-box-a"] },
  },
};

// ---- A trail that fails validateCodeTrail (motor): the Table of Contents leg starts at a section ----
export const brokenTrail: BrokenFixture = {
  label: "trail that fails validateCodeTrail",
  dataSet: {
    ...fictionalMotor,
    trails: {
      ...fictionalMotor.trails,
      toc: {
        keyword: "Fixture engines",
        legs: [[{ level: "section", value: "5501.1 Fixture heading" }]],
      },
    },
  },
};

/** Every defect, each with its label. */
export const brokenFixtures: readonly BrokenFixture[] = [
  brokenEmptySource,
  brokenNaNValue,
  brokenMissingNfpaChecked,
  brokenDuplicateKey,
  brokenDanglingPreset,
  brokenTiedOrders,
  brokenBreakerAboveScope,
  brokenRoundUpThreshold,
  brokenPickNoWrongOption,
  brokenTrail,
];
