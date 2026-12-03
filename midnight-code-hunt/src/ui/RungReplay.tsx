import { useEffect, useRef, useState, type ReactNode } from "react";
import type { RungContact } from "../logic/rung";
import { GAP_CLASS, TARGET_CLASS } from "./layout";
import { useClock } from "./providers";
import { RungPanel } from "./RungPanel";
import { useReducedMotion } from "./useReducedMotion";

/** Time between two contacts closing in the replay. The injected clock drives it. */
export const REPLAY_STEP_MS = 750;

export interface RungReplayProps {
  /** The finished path: one closed contact for each pick, in order. */
  readonly contacts: readonly RungContact[];
  /** Play the replay once on mount. Otherwise the rung rests lit until Replay is pressed. */
  readonly autoplay: boolean;
  /** The Replay button's text. Left out, the rung has no Replay button (the first screen's demo has one voiced trigger). */
  readonly replayLabel?: string;
  /** Called when the Replay button starts a new run. */
  readonly onReplay?: () => void;
  /** Called on mount and each time the rung goes lit or unlit. */
  readonly onLit?: (lit: boolean) => void;
  /** Called when the light comes on, as the shared rung reports it. */
  readonly onEnergize?: () => void;
  /** Buttons that sit after the Replay button. */
  readonly actions?: ReactNode;
}

/**
 * Plays a finished path on the rung: the contacts close one at a time, then the shared sweep
 * lights the answer. Counting uses the injected clock only. Under reduced motion the rung rests
 * lit at once and there is no Replay button.
 */
export function RungReplay({ contacts, autoplay, replayLabel, onReplay, onLit, onEnergize, actions }: RungReplayProps) {
  const clock = useClock();
  const reducedMotion = useReducedMotion();
  const total = contacts.length;
  const [step, setStep] = useState(() => (autoplay && !reducedMotion ? 0 : total + 1));
  const [run, setRun] = useState(0);
  const lit = step > total;

  useEffect(() => {
    if (lit || reducedMotion) return;
    return clock.setInterval(() => setStep((s) => s + 1), REPLAY_STEP_MS);
  }, [lit, reducedMotion, clock, run]);

  const litRef = useRef(onLit);
  litRef.current = onLit;
  useEffect(() => {
    litRef.current?.(lit);
  }, [lit]);

  if (total === 0) return null;

  const replay = () => {
    setStep(0);
    setRun((r) => r + 1);
    onReplay?.();
  };

  const shown: readonly RungContact[] = contacts.map((c, i) =>
    i < step ? c : { position: c.position, stepLabel: c.stepLabel, state: "open" as const },
  );
  const hasActions = actions !== undefined && actions !== null && actions !== false;

  return (
    <div className="mch-replay">
      {lit ? (
        <RungPanel key={run} contacts={contacts} lit mode="end" onEnergize={onEnergize} />
      ) : (
        <RungPanel contacts={shown} lit={false} mode="pending" />
      )}
      {(!reducedMotion && replayLabel !== undefined) || hasActions ? (
        <div className={`mch-replay-actions flex flex-row flex-wrap ${GAP_CLASS}`}>
          {reducedMotion || replayLabel === undefined ? null : (
            <button
              type="button"
              onClick={replay}
              className={`mch-replay-button ${TARGET_CLASS} rounded border-2 border-muted px-4 py-2`}
            >
              {replayLabel}
            </button>
          )}
          {actions}
        </div>
      ) : null}
    </div>
  );
}

export default RungReplay;
