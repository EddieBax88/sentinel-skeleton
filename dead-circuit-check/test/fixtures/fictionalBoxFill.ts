// FICTIONAL FIXTURES. Not real NEC content.
// Every name, number, and source below is made up for tests and matches no NEC value.
// No production file imports this file.

import { makeTableValue } from "@sentinel/skeleton-core";
import type { BoxFillDataSet } from "../../src/data/types";

const S = "FICTIONAL fixture table BF-A";
const tv = (n: number) => makeTableValue(n, S, false);

export const fictionalBoxFill: BoxFillDataSet = {
  calcId: "fixture-box-fill",
  calcLabel: "Fixture box fill",
  founder_checked: false,
  trails: {
    // Index route present. Path: index entry, then section.
    index: {
      keyword: "Fixture widgets",
      legs: [
        [
          { level: "index", value: "Fixture widgets, volume 7701" },
          { level: "section", value: "7701.1 Fixture heading" },
        ],
      ],
    },
    // Table of Contents route with a part step.
    toc: {
      keyword: "Fixture widgets",
      legs: [
        [
          { level: "chapter", value: "Chapter 7 Fixture Chapter" },
          { level: "article", value: "Article 7701 Fixture Article" },
          { level: "part", value: "Part II Fixture Part" },
          { level: "section", value: "7701.1 Fixture heading" },
        ],
      ],
    },
  },
  hint: "Fictional hint: count each item once, then compare the total to the box volume.",
  citation: "FICTIONAL fixture table BF-A",
  ranges: {
    conductors: { min: 0, max: 20 },
    devices: { min: 0, max: 5 },
    grounds: { min: 0, max: 10 },
  },
  fieldUnits: { volume: "fictional units" },
  stages: {
    lookUp: [
      {
        id: "box-volume",
        prompt: "Fixture: pick the box",
        group: "boxes",
        usedKeyOutput: "box",
      },
      {
        id: "conductor-allowance",
        prompt: "Fixture: pick the conductor size",
        group: "conductorSizes",
        usedKeyOutput: "conductor",
      },
    ],
    doMath: {
      targetOutput: "needed",
      targetLabel: "Fixture total",
      precision: { decimals: 2, words: "two decimal places (fictional)" },
    },
    pickSize: [
      {
        id: "pick-box",
        prompt: "Fixture: pick the smallest box that fits",
        candidatesOutput: "box",
        direction: "min",
      },
    ],
  },
  extraOptions: {
    keyword: ["Fixture gadgets", "Fixture gizmos"],
  },
  boxes: {
    "fixture-box-a": { label: "Fixture box A", volume: tv(10), rank: tv(1) },
    "fixture-box-b": { label: "Fixture box B", volume: tv(20), rank: tv(2) },
    "fixture-box-c": { label: "Fixture box C", volume: tv(30), rank: tv(3) },
    "fixture-box-d": { label: "Fixture box D", volume: tv(40), rank: tv(4) },
    "fixture-box-e": { label: "Fixture box E", volume: tv(50), rank: tv(5) },
  },
  conductorSizes: {
    "fixture-wire-1": { label: "Fixture wire 1", allowance: tv(1), rank: tv(1) },
    "fixture-wire-2": { label: "Fixture wire 2", allowance: tv(2), rank: tv(2) },
    "fixture-wire-3": { label: "Fixture wire 3", allowance: tv(3), rank: tv(3) },
    "fixture-wire-4": { label: "Fixture wire 4", allowance: tv(4), rank: tv(4) },
  },
  rules: {
    conductors: { allowancesEach: tv(1), citation: "FICTIONAL fixture rule BF-1" },
    clamps: { allowancesTotal: tv(1), citation: "FICTIONAL fixture rule BF-2" },
    devices: { allowancesEach: tv(2), citation: "FICTIONAL fixture rule BF-3" },
    grounds: {
      thresholdCount: tv(4),
      allowancesUpToThreshold: tv(1),
      fractionPerExtra: tv(0.25),
      citation: "FICTIONAL fixture rule BF-4",
    },
  },
  presets: {
    "fixture-preset": {
      label: "Fixture preset",
      box: "fixture-box-a",
      clamps: "none",
      conductors: { "fixture-wire-1": 2 },
      devices: { "fixture-wire-1": 1 },
      grounds: { "fixture-wire-1": 1 },
      why: { findRule: "Fictional reason for the rule step." },
    },
  },
};
