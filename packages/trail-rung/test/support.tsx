import type { RungProps, RungStep, StepState, TickSource } from "../src/types";
import { staticFrame, sweepFrame, sweepLastTick } from "../src/sweep";

export const WORDS: Record<StepState, string> = {
  closed: "Word closed",
  open: "Word open",
  fault: "Word fault",
  unpowered: "Word dead",
};

export interface FakeTicker extends TickSource {
  advance(ms: number): void;
  /** Number of intervals started, and the number still running. */
  readonly started: number[];
  active(): number;
}

/** A time source that never waits in real time. */
export function createFakeTicker(): FakeTicker {
  let now = 0;
  const started: number[] = [];
  const entries: { cb: () => void; every: number; due: number; live: boolean }[] = [];
  return {
    started,
    active: () => entries.filter((e) => e.live).length,
    setInterval(cb, ms) {
      started.push(ms);
      const entry = { cb, every: ms, due: now + ms, live: true };
      entries.push(entry);
      return () => {
        entry.live = false;
      };
    },
    advance(ms) {
      const target = now + ms;
      for (;;) {
        const next = entries
          .filter((e) => e.live && e.due <= target)
          .sort((a, b) => a.due - b.due)[0];
        if (!next) break;
        now = next.due;
        next.due += next.every;
        next.cb();
      }
      now = target;
    },
  };
}

export function stepsFor(states: readonly StepState[], extra?: Partial<RungStep>): RungStep[] {
  return states.map((state, i) => ({
    key: `k${i}`,
    label: `Label ${String.fromCharCode(65 + i)}`,
    position: i + 1,
    state,
    stateWord: WORDS[state],
    pick: `Pick ${String.fromCharCode(97 + i)}`,
    ...extra,
  }));
}

/** Props for a finished (or swept) picture of the given states. */
export function propsFor(
  states: readonly StepState[],
  lit: boolean,
  tick?: number,
): RungProps {
  const input = { states, lit };
  const frame =
    tick === undefined ? staticFrame(input, true) : sweepFrame(input, Math.min(tick, sweepLastTick(input)));
  return {
    steps: stepsFor(states),
    railTags: ["Tag one", "Tag two"],
    light: { label: "Light label", unlitWord: "Light unlit" },
    meter: lit ? { reading: "Read high", stateWord: "Word lit" } : { reading: "Read low", stateWord: "Word broken" },
    meterPending: { reading: "Read low" },
    frame,
  };
}
