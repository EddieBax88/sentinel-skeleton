// Founder-entered conduit fill values. Every value was read in the NFPA 2026 source (nfpa_checked true).
// founder_checked stays false, so this calculator is Draft.
// Hint, round-up note, and any "why" wording are founder wording and are left empty or absent.

import { makeTableValue } from "@sentinel/skeleton-core";
import type { ConduitFillDataSet } from "./types";

const EMT_SRC = "Chapter 9, Table 4, Electrical Metallic Tubing (EMT)";
const WIRE_SRC = "Chapter 9, Table 5, THHN, THWN, THWN-2";
const emt = (n: number) => makeTableValue(n, EMT_SRC, true);
const wire = (n: number) => makeTableValue(n, WIRE_SRC, true);

export const conduitFillData: ConduitFillDataSet = {
  calcId: "conduit-fill",
  calcLabel: "Conduit fill",
  founder_checked: false,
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
  hint: "",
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
      note: "",
      citation: "Chapter 9, Notes to Tables, Note (7)",
    },
  },
  presets: {
    "twelve-awg-in-half-inch-emt": {
      label: "#12 in 1/2-inch EMT",
      conduit: "emt-1-2",
      conductors: { "12-awg": 9 },
    },
  },
};
