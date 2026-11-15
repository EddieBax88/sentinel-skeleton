// Founder-entered motor branch circuit values. Every value was read in the NFPA 2026 source (nfpa_checked true).
// founder_checked stays false, so this calculator is Draft.
// Hint, standing note, breaker explanation, and any "why" wording are founder wording and are left empty or absent.

import { makeTableValue } from "@sentinel/skeleton-core";
import { makeChecked } from "./types";
import type { MotorDataSet, TableCurrentRow } from "./types";

const CURRENT_SRC = "Table 430.250";
const COND_SRC = "Table 310.16, copper, 75 C column";
const BRK_SRC = "Table 240.6(A)";
const cur = (n: number) => makeTableValue(n, CURRENT_SRC, true);
const amp = (n: number) => makeTableValue(n, COND_SRC, true);
const rating = (n: number) => makeTableValue(n, BRK_SRC, true);
const row = (motor: string, voltage: string, current: number): TableCurrentRow => ({
  motor,
  voltage,
  phase: "three-phase",
  current: cur(current),
});

const BREAKER_RATINGS = [15, 20, 25, 30, 35, 40, 45, 50, 60, 70, 80, 90, 100] as const;

export const motorData: MotorDataSet = {
  calcId: "motor-branch-circuit",
  calcLabel: "Motor branch circuit",
  founder_checked: false,
  trails: {
    index: {
      keyword: "Full-load current motors",
      legs: [
        [
          { level: "index", value: "Alternating current, three-phase" },
          { level: "table", value: "Table 430.250" },
        ],
      ],
    },
    toc: {
      keyword: "motors",
      legs: [
        [
          { level: "chapter", value: "Chapter 4" },
          { level: "article", value: "Article 430" },
          { level: "part", value: "Part XIV" },
          { level: "table", value: "Table 430.250" },
        ],
      ],
    },
  },
  hint: "",
  citation: "Article 430",
  // Input limit for this app. It is not an NEC value.
  ranges: { nameplate: { min: 0, max: 500 } },
  stages: {
    lookUp: [
      { id: "table-current", prompt: "Look up the table current row", group: "tableCurrents", usedKeyOutput: "tableRow" },
    ],
    doMath: {
      targetOutput: "minAmpacity",
      targetLabel: "Minimum conductor ampacity (A)",
      precision: { decimals: 1, words: "one decimal place" },
    },
    pickSize: [
      {
        id: "pick-conductor",
        prompt: "Pick the smallest conductor that passes",
        candidatesOutput: "conductor",
        direction: "min",
      },
      {
        id: "pick-breaker",
        prompt: "Pick the largest breaker allowed",
        candidatesOutput: "breaker",
        direction: "max",
      },
    ],
  },
  motors: {
    "3-hp": { label: "3 HP" },
    "5-hp": { label: "5 HP" },
    "7-1-2-hp": { label: "7-1/2 HP" },
  },
  voltages: {
    "208-v": { label: "208 V" },
    "230-v": { label: "230 V" },
    "460-v": { label: "460 V" },
  },
  phases: { "three-phase": { label: "Three-phase" } },
  tableCurrents: [
    row("3-hp", "208-v", 10.6),
    row("3-hp", "230-v", 9.6),
    row("3-hp", "460-v", 4.8),
    row("5-hp", "208-v", 16.7),
    row("5-hp", "230-v", 15.2),
    row("5-hp", "460-v", 7.6),
    row("7-1-2-hp", "208-v", 24.2),
    row("7-1-2-hp", "230-v", 22),
    row("7-1-2-hp", "460-v", 11),
  ],
  conductors: {
    "14-awg": { label: "14 AWG", ampacity: amp(20), rank: amp(1) },
    "12-awg": { label: "12 AWG", ampacity: amp(25), rank: amp(2) },
    "10-awg": { label: "10 AWG", ampacity: amp(35), rank: amp(3) },
    "8-awg": { label: "8 AWG", ampacity: amp(50), rank: amp(4) },
    "6-awg": { label: "6 AWG", ampacity: amp(65), rank: amp(5) },
  },
  breakerSizes: Object.fromEntries(
    BREAKER_RATINGS.map((r) => [`${r}-a`, { label: `${r} A`, rating: rating(r) }]),
  ),
  rules: {
    conductorFactor: makeTableValue(1.25, "430.22", true),
    breakerFactor: makeTableValue(2.5, "Table 430.52(C)(1)", true),
    breakerType: "Inverse time breaker",
    betweenSizes: makeChecked<"down" | "up">("up", "430.52(C)(1)(a)", true),
    breakerScopeMax: makeTableValue(100, "Table 240.6(A)", true),
  },
  presets: {
    "five-hp-motor": {
      label: "5 HP motor",
      motor: "5-hp",
      voltage: "230-v",
      phase: "three-phase",
    },
  },
};
