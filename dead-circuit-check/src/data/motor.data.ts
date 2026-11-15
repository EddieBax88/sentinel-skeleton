// STRUCTURE ONLY. The founder supplies every value in this Data_Set.
// Nothing here is verified: every entry map is empty, rules are absent, and
// founder_checked is false until the founder confirms the values against the
// founder's NFPA 2026 source.

import type { MotorDataSet } from "./types";

export const motorData: MotorDataSet = {
  calcId: "motor-branch-circuit",
  calcLabel: "Motor branch circuit",
  founder_checked: false,
  trails: { toc: { keyword: "", legs: [[{ level: "section", value: "" }]] } },
  hint: "",
  citation: "",
  ranges: {},
  stages: {
    lookUp: [],
    doMath: { targetOutput: "", targetLabel: "", precision: { decimals: 0, words: "" } },
    pickSize: [],
  },
  motors: {},
  voltages: {},
  phases: {},
  tableCurrents: [],
  conductors: {},
  breakerSizes: {},
  presets: {},
};
