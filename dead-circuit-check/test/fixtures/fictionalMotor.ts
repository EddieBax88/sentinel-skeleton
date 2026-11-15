// FICTIONAL FIXTURES. Not real NEC content.
// Every name, number, and source below is made up for tests and matches no NEC value.
// No production file imports this file.

import { makeTableValue } from "@sentinel/skeleton-core";
import { makeChecked, type MotorDataSet } from "../../src/data/types";

const S = "FICTIONAL fixture table MO-A";
const tv = (n: number) => makeTableValue(n, S, false);

export const fictionalMotor: MotorDataSet = {
  calcId: "fixture-motor",
  calcLabel: "Fixture motor circuit",
  founder_checked: false,
  trails: {
    // Index route present, so both methods are offered.
    index: {
      keyword: "Fixture engines",
      legs: [
        [
          { level: "index", value: "Fixture engines, circuits 5501" },
          { level: "section", value: "5501.1 Fixture heading" },
        ],
      ],
    },
    // Table of Contents route with a part step.
    toc: {
      keyword: "Fixture engines",
      legs: [
        [
          { level: "chapter", value: "Chapter 4 Fixture Chapter" },
          { level: "article", value: "Article 5501 Fixture Article" },
          { level: "part", value: "Part III Fixture Part" },
          { level: "section", value: "5501.1 Fixture heading" },
        ],
      ],
    },
  },
  hint: "Fictional hint: use the table current, not the nameplate, for the sizing math.",
  citation: "FICTIONAL fixture table MO-A",
  ranges: {
    nameplate: { min: 0, max: 500 },
  },
  fieldUnits: { nameplate: "fictional amps" },
  stages: {
    lookUp: [
      {
        id: "table-current",
        prompt: "Fixture: pick the table current row",
        group: "tableCurrents",
        usedKeyOutput: "tableRow",
      },
    ],
    doMath: {
      targetOutput: "minAmpacity",
      targetLabel: "Fixture minimum ampacity",
      precision: { decimals: 1, words: "one decimal place (fictional)" },
    },
    pickSize: [
      {
        id: "pick-conductor",
        prompt: "Fixture: pick the smallest conductor that fits",
        candidatesOutput: "conductor",
        direction: "min",
      },
      {
        id: "pick-breaker",
        prompt: "Fixture: pick the largest breaker allowed",
        candidatesOutput: "breaker",
        direction: "max",
      },
    ],
  },
  extraOptions: {
    keyword: ["Fixture motors", "Fixture drives"],
  },
  motors: {
    "fixture-motor-a": { label: "Fixture motor A" },
    "fixture-motor-b": { label: "Fixture motor B" },
    "fixture-motor-c": { label: "Fixture motor C" },
    "fixture-motor-d": { label: "Fixture motor D" },
  },
  voltages: {
    "fixture-volt-a": { label: "Fixture volts A" },
    "fixture-volt-b": { label: "Fixture volts B" },
  },
  phases: {
    "fixture-phase-a": { label: "Fixture phase A" },
    "fixture-phase-b": { label: "Fixture phase B" },
  },
  tableCurrents: [
    { motor: "fixture-motor-a", voltage: "fixture-volt-a", phase: "fixture-phase-a", current: tv(10) },
    { motor: "fixture-motor-b", voltage: "fixture-volt-a", phase: "fixture-phase-a", current: tv(20) },
    { motor: "fixture-motor-c", voltage: "fixture-volt-a", phase: "fixture-phase-a", current: tv(30) },
    { motor: "fixture-motor-d", voltage: "fixture-volt-a", phase: "fixture-phase-a", current: tv(40) },
    { motor: "fixture-motor-a", voltage: "fixture-volt-b", phase: "fixture-phase-b", current: tv(5) },
  ],
  conductors: {
    "fixture-cond-1": { label: "Fixture conductor 1", ampacity: tv(15), rank: tv(1) },
    "fixture-cond-2": { label: "Fixture conductor 2", ampacity: tv(25), rank: tv(2) },
    "fixture-cond-3": { label: "Fixture conductor 3", ampacity: tv(35), rank: tv(3) },
    "fixture-cond-4": { label: "Fixture conductor 4", ampacity: tv(45), rank: tv(4) },
    "fixture-cond-5": { label: "Fixture conductor 5", ampacity: tv(60), rank: tv(5) },
  },
  breakerSizes: {
    "fixture-brk-1": { label: "Fixture breaker 1", rating: tv(10) },
    "fixture-brk-2": { label: "Fixture breaker 2", rating: tv(20) },
    "fixture-brk-3": { label: "Fixture breaker 3", rating: tv(30) },
    "fixture-brk-4": { label: "Fixture breaker 4", rating: tv(40) },
    "fixture-brk-5": { label: "Fixture breaker 5", rating: tv(50) },
  },
  rules: {
    conductorFactor: tv(1.5),
    breakerFactor: tv(2),
    breakerType: "fixture breaker type",
    betweenSizes: makeChecked<"down" | "up">("down", "FICTIONAL fixture rule MO-1"),
    breakerScopeMax: tv(50),
  },
  standingNote: {
    text: "Fictional standing note.",
    citations: ["FICTIONAL fixture rule MO-2"],
  },
  breakerExplanation: {
    text: "Fictional breaker explanation.",
    citations: ["FICTIONAL fixture rule MO-3"],
  },
  presets: {
    "fixture-preset": {
      label: "Fixture preset",
      motor: "fixture-motor-a",
      voltage: "fixture-volt-a",
      phase: "fixture-phase-a",
      sampleNameplate: 11,
    },
  },
};
