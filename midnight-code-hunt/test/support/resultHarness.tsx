// Renders ResultScreen (or any screen) with a fake clock, a fake sound engine, and an announcer spy.
// Uses fictional fixtures only. Not real NEC content.
import { act, render } from "@testing-library/react";
import { useEffect, type ReactElement } from "react";
import { vi } from "vitest";
import type { ResultModel } from "../../src/logic/grading";
import type { RungContext } from "../../src/logic/rung";
import type { SoundCue, SoundEngine } from "../../src/logic/soundCues";
import type { SubmitOutcome } from "../../src/logic/bestTimes";
import { AnnouncerContext, ClockContext } from "../../src/ui/providers";
import { ResultScreen } from "../../src/ui/ResultScreen";
import { SoundProvider, useSound } from "../../src/ui/SoundProvider";
import { createFakeClock, type FakeClock } from "./fakeClock";

export interface ActiveClock extends FakeClock {
  /** Number of intervals started and not yet cancelled. */
  active(): number;
  started: number[];
}

/** A fake clock that counts its running intervals. */
export function countingClock(): ActiveClock {
  const base = createFakeClock(0);
  const live = new Set<object>();
  const started: number[] = [];
  const clock: ActiveClock = {
    nowMs: () => base.nowMs(),
    advance: (ms) => base.advance(ms),
    started,
    active: () => live.size,
    setInterval(cb, ms) {
      started.push(ms);
      const token = {};
      live.add(token);
      const cancel = base.setInterval(cb, ms);
      return () => {
        live.delete(token);
        cancel();
      };
    },
  };
  return clock;
}

export interface FakeSound {
  engine: SoundEngine;
  calls: string[];
  cues(): SoundCue[];
}

export function fakeSound(): FakeSound {
  const calls: string[] = [];
  return {
    calls,
    cues: () => calls.filter((c) => c !== "unlock") as SoundCue[],
    engine: { unlock: () => void calls.push("unlock"), play: (c) => void calls.push(c) },
  };
}

export interface ResultOptions {
  context?: RungContext;
  outcome?: SubmitOutcome;
  storageUnavailable?: boolean;
  clock?: ActiveClock;
  sound?: FakeSound;
  /** Turns Sound On before the screen mounts. */
  soundOn?: boolean;
}

/** Renders a ResultScreen. Sound is switched on through the provider, which the screen reads. */
export function renderResult(model: ResultModel, options: ResultOptions = {}) {
  const clock = options.clock ?? countingClock();
  const sound = options.sound ?? fakeSound();
  const announce = vi.fn<(message: string) => void>();
  const onTryAgain = vi.fn();
  const onBack = vi.fn();
  const ui = (): ReactElement => (
    <ClockContext.Provider value={clock}>
      <AnnouncerContext.Provider value={announce}>
        <SoundProvider engine={sound.engine}>
          <SoundOnSwitch on={options.soundOn === true} />
          <h1>Heading</h1>
          <ResultScreen
            model={model}
            context={options.context}
            outcome={options.outcome}
            storageUnavailable={options.storageUnavailable}
            onTryAgain={onTryAgain}
            onBack={onBack}
          />
        </SoundProvider>
      </AnnouncerContext.Provider>
    </ClockContext.Provider>
  );
  const view = render(ui());
  return { ...view, clock, sound, announce, onTryAgain, onBack, advance: (ms: number) => act(() => clock.advance(ms)) };
}


function SoundOnSwitch({ on }: { on: boolean }) {
  const { setOn } = useSound();
  useEffect(() => {
    if (on) setOn(true);
    // Runs once on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}
