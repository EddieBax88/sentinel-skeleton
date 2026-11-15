// Founder-entered box fill values. Every value was read in the NFPA 2026 source (nfpa_checked true).
// founder_checked stays false, so this calculator is Draft.
// Hint and any "why" wording are founder wording and are left empty or absent.

import { makeTableValue } from "@sentinel/skeleton-core";
import type { BoxFillDataSet } from "./types";

const BOX_SRC = "Table 314.16(A) Metal Boxes";
const WIRE_SRC = "Table 314.16(B)(4)";
const box = (n: number) => makeTableValue(n, BOX_SRC, true);
const wire = (n: number) => makeTableValue(n, WIRE_SRC, true);
const rule = (n: number, source: string) => makeTableValue(n, source, true);
const rank = (n: number, source: string) => makeTableValue(n, source, true);

export const boxFillData: BoxFillDataSet = {
  calcId: "box-fill",
  calcLabel: "Box fill",
  founder_checked: false,
  trails: {
    // Copied from boxFillIndexTrail in midnight-code-hunt/src/data/drillLibrary.ts.
    index: {
      keyword: "Boxes (outlet, device, pull, and junction)",
      legs: [
        [
          { level: "index", value: "Conductors, number in box" },
          { level: "section", value: "314.16" },
          { level: "table", value: "Table 314.16(A)" },
        ],
      ],
    },
    // Copied from boxFillTrail in midnight-code-hunt/src/data/drillLibrary.ts.
    toc: {
      keyword: "box fill",
      legs: [
        [
          { level: "chapter", value: "Chapter 3" },
          { level: "article", value: "Article 314" },
          { level: "part", value: "Part II" },
          { level: "table", value: "Table 314.16(A)" },
        ],
      ],
    },
  },
  hint: "",
  citation: "314.16(B)",
  // Input limits for this app. They are not NEC values.
  ranges: {
    conductors: { min: 0, max: 30 },
    devices: { min: 0, max: 10 },
    grounds: { min: 0, max: 20 },
  },
  stages: {
    lookUp: [
      { id: "box-volume", prompt: "Look up the box volume", group: "boxes", usedKeyOutput: "box" },
      {
        id: "conductor-allowance",
        prompt: "Look up the conductor allowance",
        group: "conductorSizes",
        usedKeyOutput: "conductor",
      },
    ],
    doMath: {
      targetOutput: "needed",
      targetLabel: "Total volume needed (cu in.)",
      precision: { decimals: 2, words: "two decimal places" },
    },
    pickSize: [
      {
        id: "pick-box",
        prompt: "Pick the smallest box that fits",
        candidatesOutput: "box",
        direction: "min",
      },
    ],
  },
  boxes: {
    "sq-4-1-1-4": { label: "4 x 1-1/4 in. square", volume: box(18.0), rank: rank(1, BOX_SRC) },
    "sq-4-1-1-2": { label: "4 x 1-1/2 in. square", volume: box(21.0), rank: rank(2, BOX_SRC) },
    "sq-4-2-1-8": { label: "4 x 2-1/8 in. square", volume: box(30.3), rank: rank(3, BOX_SRC) },
  },
  conductorSizes: {
    "14-awg": { label: "14 AWG", allowance: wire(2.0), rank: rank(1, WIRE_SRC) },
    "12-awg": { label: "12 AWG", allowance: wire(2.25), rank: rank(2, WIRE_SRC) },
    "10-awg": { label: "10 AWG", allowance: wire(2.5), rank: rank(3, WIRE_SRC) },
  },
  rules: {
    conductors: { allowancesEach: rule(1, "314.16(B)(1)"), citation: "314.16(B)(1)" },
    clamps: { allowancesTotal: rule(1, "314.16(B)(2)"), citation: "314.16(B)(2)" },
    devices: { allowancesEach: rule(2, "314.16(B)(4)"), citation: "314.16(B)(4)" },
    grounds: {
      thresholdCount: rule(4, "314.16(B)(5)"),
      allowancesUpToThreshold: rule(1, "314.16(B)(5)"),
      fractionPerExtra: rule(0.25, "314.16(B)(5)"),
      citation: "314.16(B)(5)",
    },
  },
  presets: {
    "four-inch-square-box": {
      label: "4-inch square box",
      box: "sq-4-2-1-8",
      clamps: "none",
      conductors: { "12-awg": 13 },
      devices: {},
      grounds: {},
    },
  },
};
