import {
  RungView,
  staticFrame,
  useRungSweep,
  type RungStep,
  type StepState,
  type SweepCue,
} from "@sentinel/trail-rung";
import { BookMap } from "@sentinel/book-map";
import { useAudio } from "@sentinel/ghost-voltage";
import { useCallback, useEffect, useMemo, useRef, type ReactNode } from "react";
import { FIXED, PROSE } from "../copy/strings";
import { bookMarkers } from "../logic/bookMarkers";
import type { RungContact } from "../logic/rung";
import { useClock } from "./providers";
import { TermText } from "./SpanishTerms";
import { fill } from "./stepLabels";
import { useReducedMotion } from "./useReducedMotion";

export interface RungPanelProps {
  readonly contacts: readonly RungContact[];
  readonly lit: boolean;
  /** "result" and "end" play the sweep. "pending" draws a still picture with no sweep: unlit, or lit once a Guided path is complete. */
  readonly mode: "result" | "end" | "pending";
  readonly fault?: { readonly position: number };
  /** One display-only list item after the last contact. */
  readonly trailing?: ReactNode;
  /** Draw the Book map directly below the rung, from the same frame. */
  readonly bookMap?: boolean;
  /** Called when the light comes on: after the energize cue, or at once under reduced motion. */
  readonly onEnergize?: () => void;
}

const STATE_WORDS: Readonly<Record<StepState, string>> = {
  closed: FIXED.contactClosed,
  open: FIXED.contactOpen,
  fault: FIXED.contactFault,
  unpowered: FIXED.contactNoPower,
};

const CUE_SOUND = { close: "relay", energize: "tone", halt: "drop" } as const;

/** Adapter: the rung model and the copy become the props of the shared view. */
export function RungPanel({ contacts, lit, mode, fault, trailing, bookMap = false, onEnergize }: RungPanelProps) {
  const clock = useClock();
  const reducedMotion = useReducedMotion();
  const { play } = useAudio();

  const steps = useMemo<RungStep[]>(
    () =>
      contacts.map((c) => {
        const pick: ReactNode =
          c.pickText !== undefined ? (
            <TermText text={c.pickText} />
          ) : mode === "pending" && c.state === "open"
            ? undefined
            : FIXED.noPickText;
        return {
          key: `c${c.position}`,
          label: c.stepLabel,
          position: c.position,
          state: c.state,
          stateWord: STATE_WORDS[c.state],
          pick,
          ...(c.forkSentence !== undefined ? { detail: c.forkSentence } : {}),
        };
      }),
    [contacts, mode],
  );

  const input = useMemo(() => ({ states: contacts.map((c) => c.state), lit }), [contacts, lit]);
  const energizeRef = useRef(onEnergize);
  energizeRef.current = onEnergize;
  const onCue = useCallback(
    (cue: SweepCue) => {
      play(CUE_SOUND[cue]);
      if (cue === "energize") energizeRef.current?.();
    },
    [play],
  );
  const swept = useRungSweep(mode === "pending" ? null : input, { ticker: clock, reducedMotion, onCue });
  const frame = mode === "pending" ? staticFrame(input, lit) : swept;

  // A still rung has no sweep, so the lights come on from here. The sweep raises its own
  // energize cue, also under reduced motion, so no other branch is needed.
  useEffect(() => {
    if (mode === "pending" && lit) energizeRef.current?.();
  }, [mode, lit]);

  const meter =
    mode === "pending" && !lit
      ? { reading: FIXED.meterOpenReading }
      : lit
        ? { reading: FIXED.meterLitReading, stateWord: FIXED.overallCorrect }
        : {
            reading: FIXED.meterOpenReading,
            ...(fault !== undefined ? { stateWord: fill(FIXED.meterOpenWord, { n: fault.position }) } : {}),
          };

  const rung = (
    <RungView
      steps={steps}
      railTags={[FIXED.railOneTag, FIXED.railTwoTag]}
      light={{ label: FIXED.lightLabel, unlitWord: FIXED.lightUnlitWord }}
      meter={meter}
      meterPending={{ reading: FIXED.meterOpenReading }}
      frame={frame}
      trailing={trailing}
    />
  );
  if (!bookMap) return rung;
  // The markers come from the same frame the rung draws; no second sweep and no state.
  return (
    <>
      {rung}
      <div className="book-map-slot" data-steps={steps.length}>
        <BookMap label={FIXED.bookMapLabel} note={PROSE.bookMapNote} markers={bookMarkers(contacts, frame)} />
      </div>
    </>
  );
}
