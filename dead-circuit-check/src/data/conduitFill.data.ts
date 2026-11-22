// Founder-entered conduit fill values. Every value was read in the NFPA 2026 source (nfpa_checked true).
// The founder has checked this calculator (founder_checked true).
// The hint, the round-up note, and the preset "why" lines are founder wording, entered as written.

import { makeTableValue } from "@sentinel/skeleton-core";
import { FIXED } from "../copy/strings";
import type { ConduitFillDataSet } from "./types";

const EMT_SRC = "Chapter 9, Table 4, Electrical Metallic Tubing (EMT)";
const WIRE_SRC = "Chapter 9, Table 5, THHN, THWN, THWN-2";
const emt = (n: number) => makeTableValue(n, EMT_SRC, true);
const wire = (n: number) => makeTableValue(n, WIRE_SRC, true);

export const conduitFillData: ConduitFillDataSet = {
  calcId: "conduit-fill",
  calcLabel: "Conduit fill",
  founder_checked: true,
  trails: {
    // Table of Contents only. Copied from conduitFillTrail in midnight-code-hunt/src/data/drillLibrary.ts.
    toc: {
      keyword: "conduit fill",
      legs: [
        [
          { level: "chapter", value: "Chapter 9" },
          { level: "table", value: "Tables 4 and 5" },
        ],
      ],
    },
  },
  hint:
    "Add up the conductor areas from Table 5. Compare the total to the Table 4 column that matches your count. The columns are 1 wire, 2 wires, and over 2 wires.",
  citation: "Chapter 9, Tables 1, 4, and 5",
  // Input limit for this app. It is not an NEC value.
  ranges: { conductors: { min: 0, max: 60 } },
  stages: {
    lookUp: [
      {
        id: "conductor-area",
        prompt: "Look up the conductor area",
        group: "conductors",
        usedKeyOutput: "conductor",
      },
      { id: "conduit-area", prompt: "Look up the conduit area", group: "conduits", usedKeyOutput: "conduit" },
    ],
    doMath: {
      targetOutput: "totalArea",
      targetLabel: "Total conductor area (sq in.)",
      precision: { decimals: 4, words: "four decimal places" },
    },
    pickSize: [
      {
        id: "pick-tube",
        prompt: "Pick the smallest trade size that fits",
        candidatesOutput: "conduit",
        direction: "min",
      },
    ],
  },
  conduits: {
    "emt-1-2": {
      label: "1/2 EMT",
      conduitType: "EMT",
      tradeSize: "1/2",
      rank: emt(1),
      areas: { oneWire: emt(0.161), twoWires: emt(0.094), overTwo: emt(0.122) },
    },
    "emt-3-4": {
      label: "3/4 EMT",
      conduitType: "EMT",
      tradeSize: "3/4",
      rank: emt(2),
      areas: { oneWire: emt(0.283), twoWires: emt(0.165), overTwo: emt(0.213) },
    },
    "emt-1": {
      label: "1 EMT",
      conduitType: "EMT",
      tradeSize: "1",
      rank: emt(3),
      areas: { oneWire: emt(0.458), twoWires: emt(0.268), overTwo: emt(0.346) },
    },
  },
  conductors: {
    "14-awg": { label: "14 AWG", area: wire(0.0097), rank: wire(1) },
    "12-awg": { label: "12 AWG", area: wire(0.0133), rank: wire(2) },
    "10-awg": { label: "10 AWG", area: wire(0.0211), rank: wire(3) },
  },
  rules: {
    maxTotalCount: makeTableValue(60, "App input limit, not an NEC value", true),
    roundUp: {
      threshold: makeTableValue(0.8, "Chapter 9, Notes to Tables, Note (7)", true),
      note:
        "When every conductor is the same size, a count ending in 0.8 or more rounds up. With mixed sizes there is no rounding. Add the areas instead.",
      citation: "Chapter 9, Notes to Tables, Note (7)",
    },
  },
  presets: {
    "twelve-awg-in-half-inch-emt": {
      label: FIXED.presetTwelveAwgInHalfInchEmt,
      conduit: "emt-1-2",
      conductors: { "12-awg": 9 },
      why: {
        findRule: "For conduit fill, use Table of Contents Lookup. Go to Chapter 9 and use Tables 4 and 5.",
        lookUp:
          "Table 5 gives the area of one 12 AWG conductor. Table 4 gives the area you may fill in 1/2 EMT. Use its column for more than two conductors.",
        doMath: "Nine conductors at 0.0133 sq in. each is 0.1197 sq in.",
        pickSize:
          "1/2 EMT is the smallest size listed that covers 0.1197 sq in. Its over-2-wires area is 0.122 sq in.",
      },
    },
  },
};
