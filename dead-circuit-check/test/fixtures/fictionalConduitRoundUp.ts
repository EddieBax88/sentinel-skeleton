// FICTIONAL FIXTURES. Not real NEC content.
// A copy of the fictional conduit Data_Set where one conduit holds 2.5 of the 2-unit wire.
// Three of that wire total 6 against 5 allowed, and the round-up rule lets the count stand.
// No production file imports this file.

import { makeTableValue } from "@sentinel/skeleton-core";
import type { ConduitFillDataSet } from "../../src/data/types";
import { fictionalConduit } from "./fictionalConduit";

const S = "FICTIONAL fixture table CF-ROUNDUP";
const tv = (n: number) => makeTableValue(n, S, false);

export const ROUND_UP_CONDUIT_KEY = "fixture-tube-2";
export const ROUND_UP_WIRE_KEY = "fixture-wire-1";

export const fictionalConduitRoundUp: ConduitFillDataSet = {
  ...fictionalConduit,
  calcId: "fixture-conduit-round-up",
  conductors: {
    ...fictionalConduit.conductors,
    [ROUND_UP_WIRE_KEY]: { ...fictionalConduit.conductors[ROUND_UP_WIRE_KEY], area: tv(2) },
  },
  rules: {
    ...fictionalConduit.rules!,
    roundUp: { ...fictionalConduit.rules!.roundUp, note: "" },
  },
  conduits: {
    ...fictionalConduit.conduits,
    [ROUND_UP_CONDUIT_KEY]: {
      ...fictionalConduit.conduits[ROUND_UP_CONDUIT_KEY],
      areas: { oneWire: tv(5), twoWires: tv(5), overTwo: tv(5) },
    },
  },
};

/** Same data with a founder note, to show the note beside the citation. */
export const fictionalConduitRoundUpWithNote: ConduitFillDataSet = {
  ...fictionalConduitRoundUp,
  calcId: "fixture-conduit-round-up-note",
  rules: {
    ...fictionalConduitRoundUp.rules!,
    roundUp: { ...fictionalConduitRoundUp.rules!.roundUp, note: "Fictional founder note." },
  },
};

/** Areas that add up with floating-point noise (0.1 + 0.2 and similar). */
export const fictionalConduitNoisy: ConduitFillDataSet = {
  ...fictionalConduit,
  calcId: "fixture-conduit-noisy",
  conductors: {
    ...fictionalConduit.conductors,
    "fixture-wire-1": { ...fictionalConduit.conductors["fixture-wire-1"], area: tv(0.1) },
    "fixture-wire-2": { ...fictionalConduit.conductors["fixture-wire-2"], area: tv(0.2) },
    "fixture-wire-3": { ...fictionalConduit.conductors["fixture-wire-3"], area: tv(0.7) },
  },
  conduits: {
    ...fictionalConduit.conduits,
    "fixture-tube-2": {
      ...fictionalConduit.conduits["fixture-tube-2"],
      areas: { oneWire: tv(1.1), twoWires: tv(1.1), overTwo: tv(1.1) },
    },
  },
};
