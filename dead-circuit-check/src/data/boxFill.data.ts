// STRUCTURE ONLY. The founder supplies every value in this Data_Set.
// Nothing here is verified: every entry map is empty, rules are absent, and
// founder_checked is false until the founder confirms the values against the
// founder's NFPA 2026 source.

import type { BoxFillDataSet } from "./types";

export const boxFillData: BoxFillDataSet = {
  calcId: "box-fill",
  calcLabel: "Box fill",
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
  boxes: {},
  conductorSizes: {},
  presets: {},
};
