import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react";
import { createSoundEngine, type SoundCue, type SoundEngine } from "../logic/soundCues";

export interface SoundValue {
  readonly on: boolean;
  setOn(next: boolean): void;
  play(cue: SoundCue): void;
}

/** Without a provider (a screen rendered alone) Sound is Off and every call does nothing. */
const SILENT: SoundValue = { on: false, setOn: () => {}, play: () => {} };

const SoundContext = createContext<SoundValue>(SILENT);

export function useSound(): SoundValue {
  return useContext(SoundContext);
}

/**
 * Holds the Sound state in memory only: Off on every load, kept across screens because the
 * provider sits above them, and written nowhere. `engine` is a seam for tests.
 */
export function SoundProvider({ children, engine }: { children: ReactNode; engine?: SoundEngine }) {
  const [on, setOnState] = useState(false);
  const onRef = useRef(false);
  const own = useMemo(() => createSoundEngine(), []);
  const active = engine ?? own;

  const setOn = useCallback(
    (next: boolean) => {
      if (next) {
        try {
          active.unlock();
        } catch {
          // Stay silent.
        }
      }
      onRef.current = next;
      setOnState(next);
    },
    [active],
  );

  const play = useCallback(
    (cue: SoundCue) => {
      if (!onRef.current) return;
      try {
        active.play(cue);
      } catch {
        // Stay silent.
      }
    },
    [active],
  );

  const value = useMemo<SoundValue>(() => ({ on, setOn, play }), [on, setOn, play]);
  return <SoundContext.Provider value={value}>{children}</SoundContext.Provider>;
}
