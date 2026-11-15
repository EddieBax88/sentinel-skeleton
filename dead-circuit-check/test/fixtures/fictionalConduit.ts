// FICTIONAL FIXTURES. Not real NEC content.
// Every name, number, and source below is made up for tests and matches no NEC value.
// No production file imports this file.

import { makeTableValue } from "@sentinel/skeleton-core";
import type { ConduitFillDataSet } from "../../src/data/types";

const S = "FICTIONAL fixture table CF-A";
const tv = (n: number) => makeTableValue(n, S, false);

export const fictionalConduit: ConduitFillDataSet = {
  calcId: "fixture-conduit-fill",
  calcLabel: "Fixture conduit fill",
  founder_checked: false,
  trails: {
    // No Index route. The Table of Contents trail has no part step.
    toc: {
      keyword: "Fixture tubes",
      legs: [
        [
          { level: "chapter", value: "Chapter 6 Fixture Chapter" },
          { level: "article", value: "Article 6601 Fixture Article" },
          { level: "section", value: "6601.2 Fixture heading" },
        ],
      ],
    },
  },
  hint: "Fictional hint: add the wire areas, then compare to the allowed area of the tube.",
  citation: "FICTIONAL fixture table CF-A",
  ranges: {
    conductors: { min: 0, max: 30 },
  },
  fieldUnits: { area: "fictional units" },
  stages: {
    lookUp: [
      {
        id: "conductor-area",
        prompt: "Fixture: pick the wire size",
        group: "conductors",
        usedKeyOutput: "conductor",
      },
      {
        id: "conduit-area",
        prompt: "Fixture: pick the tube",
        group: "conduits",
        usedKeyOutput: "conduit",
      },
    ],
    doMath: {
      targetOutput: "totalArea",
      targetLabel: "Fixture total area",
      precision: { decimals: 3, words: "three decimal places (fictional)" },
    },
    pickSize: [
      {
        id: "pick-tube",
        prompt: "Fixture: pick the smallest tube that fits",
        candidatesOutput: "conduit",
        direction: "min",
      },
    ],
  },
  extraOptions: {
    keyword: ["Fixture pipes", "Fixture hoses"],
  },
  conduits: {
    "fixture-tube-1": {
      label: "Fixture tube 1",
      conduitType: "fixture-type",
      tradeSize: "F1",
      rank: tv(1),
      areas: { oneWire: tv(5), twoWires: tv(4), overTwo: tv(3) },
    },
    "fixture-tube-2": {
      label: "Fixture tube 2",
      conduitType: "fixture-type",
      tradeSize: "F2",
      rank: tv(2),
      areas: { oneWire: tv(10), twoWires: tv(8), overTwo: tv(6) },
    },
    "fixture-tube-3": {
      label: "Fixture tube 3",
      conduitType: "fixture-type",
      tradeSize: "F3",
      rank: tv(3),
      areas: { oneWire: tv(20), twoWires: tv(16), overTwo: tv(12) },
    },
    "fixture-tube-4": {
      label: "Fixture tube 4",
      conduitType: "fixture-type",
      tradeSize: "F4",
      rank: tv(4),
      areas: { oneWire: tv(40), twoWires: tv(32), overTwo: tv(24) },
    },
    "fixture-tube-5": {
      label: "Fixture tube 5",
      conduitType: "fixture-type",
      tradeSize: "F5",
      rank: tv(5),
      areas: { oneWire: tv(80), twoWires: tv(64), overTwo: tv(48) },
    },
  },
  conductors: {
    "fixture-wire-1": { label: "Fixture wire 1", area: tv(1), rank: tv(1) },
    "fixture-wire-2": { label: "Fixture wire 2", area: tv(2), rank: tv(2) },
    "fixture-wire-3": { label: "Fixture wire 3", area: tv(3), rank: tv(3) },
    "fixture-wire-4": { label: "Fixture wire 4", area: tv(4), rank: tv(4) },
  },
  rules: {
    maxTotalCount: tv(30),
    roundUp: {
      threshold: tv(0.5),
      note: "Fictional note about rounding up.",
      citation: "FICTIONAL fixture rule CF-1",
    },
  },
  presets: {
    "fixture-preset": {
      label: "Fixture preset",
      conduit: "fixture-tube-2",
      conductors: { "fixture-wire-1": 3 },
    },
  },
};
