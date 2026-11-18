import type { TermPack } from "./types.js";

/** Typed identity function: returns the same object reference it receives. */
export function defineTermPack(def: TermPack): TermPack {
  return def;
}
