import type { StepState, SweepFrame, SweepInput } from "./types";

/** Length of one tick. Every tick uses this one value. */
export const SWEEP_TICK_MS = 150;

function closedIndexes(states: readonly StepState[]): number[] {
  const out: number[] = [];
  states.forEach((s, i) => {
    if (s === "closed") out.push(i);
  });
  return out;
}

/** The last tick: closed steps plus one, or 0 when there are no steps. */
export function sweepLastTick(input: SweepInput): number {
  if (input.states.length === 0) return 0;
  return closedIndexes(input.states).length + 1;
}

/** The light ends lit only when there is a step and every step is closed. */
function endsLit(input: SweepInput): boolean {
  return input.lit && input.states.length > 0 && input.states.every((s) => s === "closed");
}

/** The frame at one tick. A tick below 0 or above the last tick is clamped. */
export function sweepFrame(input: SweepInput, tick: number): SweepFrame {
  const lastTick = sweepLastTick(input);
  const t = Math.min(lastTick, Math.max(0, Math.floor(tick)));
  const closed = closedIndexes(input.states);
  const done = t === lastTick;
  const lit = done && endsLit(input);
  let drawn: StepState[];
  if (done) {
    drawn = [...input.states];
  } else {
    const shut = new Set(closed.slice(0, t));
    drawn = input.states.map((_, i) => (shut.has(i) ? "closed" : "unpowered"));
  }
  const liveSegments = t === 0 ? 0 : Math.min(t, closed.length) + 1;
  let cue: SweepFrame["cue"];
  if (t >= 1 && !done) cue = "close";
  else if (t >= 1 && done) cue = lit ? "energize" : "halt";
  return {
    tick: t,
    lastTick,
    done,
    drawn,
    liveSegments,
    railOneLive: t > 0,
    railTwoLive: lit,
    lightLit: lit,
    cue,
  };
}

/** A picture with no sweep: every step drawn in its own state. */
export function staticFrame(input: SweepInput, powered: boolean): SweepFrame {
  const lastTick = sweepLastTick(input);
  if (powered) return sweepFrame(input, lastTick);
  return {
    tick: lastTick,
    lastTick,
    done: true,
    drawn: [...input.states],
    liveSegments: 0,
    railOneLive: false,
    railTwoLive: false,
    lightLit: false,
  };
}
