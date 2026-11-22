import { useEffect, useRef, useState } from "react";
import { SWEEP_TICK_MS, staticFrame, sweepFrame, sweepLastTick } from "./sweep";
import type { SweepFrame, SweepInput, SweepOptions } from "./types";

const EMPTY: SweepInput = { states: [], lit: false };

function keyOf(input: SweepInput | null): string {
  return input === null ? "" : `${input.lit ? 1 : 0}|${input.states.join(",")}`;
}

/** Starts at tick 0 (or the last tick under reduced motion) and advances one tick each SWEEP_TICK_MS. */
export function useRungSweep(input: SweepInput | null, options: SweepOptions): SweepFrame {
  const { ticker, reducedMotion } = options;
  const key = keyOf(input);
  const last = input === null ? 0 : sweepLastTick(input);
  const start = reducedMotion ? last : 0;
  const [state, setState] = useState({ key, tick: start });
  let current = state;
  if (state.key !== key) {
    current = { key, tick: start };
    setState(current);
  }
  const tick = current.tick;
  const tickRef = useRef(tick);
  tickRef.current = tick;
  const cueRef = useRef(options.onCue);
  cueRef.current = options.onCue;
  const cued = useRef(new Set<string>());

  /** Raises the cue of one tick, once. Several ticks that land in one render each keep their cue. */
  const raise = (cueKey: string, cue: SweepFrame["cue"]) => {
    if (cue === undefined || cued.current.has(cueKey)) return;
    cued.current.add(cueKey);
    cueRef.current?.(cue);
  };

  useEffect(() => {
    if (input === null || reducedMotion || tickRef.current >= last) return;
    let t = tickRef.current;
    const cancel = ticker.setInterval(() => {
      t += 1;
      raise(`${key}:${t}`, sweepFrame(input, t).cue);
      setState({ key, tick: t });
      if (t >= last) cancel();
    }, SWEEP_TICK_MS);
    return cancel;
    // The input is read through `key`, which holds everything the sweep depends on.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, last, reducedMotion, ticker]);

  const frame = input === null ? staticFrame(EMPTY, false) : sweepFrame(input, tick);

  useEffect(() => {
    if (input === null) return;
    raise(`${key}:${frame.tick}`, frame.cue);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, frame.tick, frame.cue]);

  return frame;
}
