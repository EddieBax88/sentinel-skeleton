import { act, renderHook } from "@testing-library/react";
import { StrictMode, type ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { createFakeTicker } from "../test/support";
import { SWEEP_TICK_MS } from "./sweep";
import { useRungSweep } from "./useRungSweep";
import type { StepState, SweepCue, SweepInput } from "./types";

function run(input: SweepInput | null, opts: { reducedMotion?: boolean; strict?: boolean } = {}) {
  const ticker = createFakeTicker();
  const cues: SweepCue[] = [];
  const wrapper = opts.strict
    ? ({ children }: { children: ReactNode }) => <StrictMode>{children}</StrictMode>
    : undefined;
  const hook = renderHook(
    () => useRungSweep(input, { ticker, reducedMotion: opts.reducedMotion ?? false, onCue: (c) => cues.push(c) }),
    { wrapper },
  );
  return { ticker, cues, ...hook };
}

const lit: SweepInput = { states: ["closed", "closed", "closed"], lit: true };
const broken: SweepInput = { states: ["closed", "closed", "fault", "unpowered"], lit: false };
const faultFirst: SweepInput = { states: ["fault", "unpowered"], lit: false };
const empty: SweepInput = { states: [], lit: false };

function tickBy(r: ReturnType<typeof run>, n: number) {
  for (let i = 0; i < n; i += 1) act(() => r.ticker.advance(SWEEP_TICK_MS));
}

describe("TR-D6: the sweep driver", () => {
  it("starts one interval with the tick length, inside 120 to 180 milliseconds", () => {
    const r = run(lit);
    expect(r.ticker.started).toEqual([SWEEP_TICK_MS]);
    expect(SWEEP_TICK_MS).toBeGreaterThanOrEqual(120);
    expect(SWEEP_TICK_MS).toBeLessThanOrEqual(180);
  });

  it("runs a lit rung tick by tick and stops at the last tick", () => {
    const r = run(lit);
    expect(r.result.current.tick).toBe(0);
    expect(r.result.current.lightLit).toBe(false);
    const seen: number[] = [];
    for (let i = 0; i < 4; i += 1) {
      tickBy(r, 1);
      seen.push(r.result.current.tick);
    }
    expect(seen).toEqual([1, 2, 3, 4]);
    expect(r.result.current.done).toBe(true);
    expect(r.result.current.lightLit).toBe(true);
    expect(r.ticker.active()).toBe(0);
    tickBy(r, 5);
    expect(r.result.current.tick).toBe(4);
    expect(r.cues).toEqual(["close", "close", "close", "energize"]);
  });

  it("halts at a fault at position 3 and raises the halt cue", () => {
    const r = run(broken);
    tickBy(r, 3);
    expect(r.result.current.done).toBe(true);
    expect(r.result.current.drawn).toEqual<StepState[]>(["closed", "closed", "fault", "unpowered"]);
    expect(r.result.current.lightLit).toBe(false);
    expect(r.cues).toEqual(["close", "close", "halt"]);
    expect(r.ticker.active()).toBe(0);
  });

  it("has one tick for a fault at position 1", () => {
    const r = run(faultFirst);
    expect(r.result.current.tick).toBe(0);
    tickBy(r, 1);
    expect(r.result.current.done).toBe(true);
    expect(r.cues).toEqual(["halt"]);
  });

  it("has no sweep for an empty rung", () => {
    const r = run(empty);
    expect(r.result.current.done).toBe(true);
    expect(r.ticker.started).toEqual([]);
    expect(r.cues).toEqual([]);
  });

  it("cancels the interval on unmount and changes nothing after", () => {
    const r = run(lit);
    tickBy(r, 1);
    r.unmount();
    expect(r.ticker.active()).toBe(0);
    r.ticker.advance(SWEEP_TICK_MS * 10);
    expect(r.cues).toEqual(["close"]);
  });

  it("under reduced motion starts on the last tick, starts no interval, and raises only the final cue", () => {
    const lastRun = run(lit, { reducedMotion: true });
    expect(lastRun.result.current.done).toBe(true);
    expect(lastRun.result.current.lightLit).toBe(true);
    expect(lastRun.ticker.started).toEqual([]);
    expect(lastRun.cues).toEqual(["energize"]);
    const fault = run(broken, { reducedMotion: true });
    expect(fault.result.current.done).toBe(true);
    expect(fault.cues).toEqual(["halt"]);
  });

  it("raises each cue once even when every effect runs twice", () => {
    const r = run(lit, { strict: true });
    tickBy(r, 4);
    expect(r.cues).toEqual(["close", "close", "close", "energize"]);
    const reduced = run(broken, { strict: true, reducedMotion: true });
    expect(reduced.cues).toEqual(["halt"]);
  });

  it("keeps every cue when several ticks land in one render", () => {
    const r = run(lit);
    act(() => r.ticker.advance(SWEEP_TICK_MS * 4));
    expect(r.result.current.done).toBe(true);
    expect(r.cues).toEqual(["close", "close", "close", "energize"]);
  });

  it("restarts from tick 0 when the input changes", () => {
    const ticker = createFakeTicker();
    const { result, rerender } = renderHook(
      ({ input }: { input: SweepInput }) => useRungSweep(input, { ticker, reducedMotion: false }),
      { initialProps: { input: lit } },
    );
    act(() => ticker.advance(SWEEP_TICK_MS * 2));
    expect(result.current.tick).toBe(2);
    rerender({ input: broken });
    expect(result.current.tick).toBe(0);
  });
});
