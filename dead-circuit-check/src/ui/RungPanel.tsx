import { BookMap } from "@sentinel/book-map";
import { useAudio } from "@sentinel/ghost-voltage";
import { RungView, staticFrame, useRungSweep, type RungStep, type StepState, type SweepCue, type SweepFrame } from "@sentinel/trail-rung";
import { useCallback, useMemo, useRef } from "react";
import { FIXED, PROSE } from "../copy/strings";
import { bookMarkers } from "../logic/bookMarkers";
import type { RungModel } from "../logic/rungModel";
import { useTickSource } from "./providers";
import { useReducedMotion } from "./useReducedMotion";

export interface RungPanelProps {
  readonly model: RungModel;
  /** null: draw the final state at once. A number: play the sweep; a new number replays it. */
  readonly sweepId: number | null;
  /** Draw the Book map directly below the rung, from the same frame. */
  readonly bookMap?: boolean;
  /** Play the sweep's sound cues while Audio is On. Used at the end of "Work it step by step" only. */
  readonly sound?: boolean;
  /** Called when the sweep lights the Light. */
  readonly onEnergize?: () => void;
}

/** The sound cue for each cue of the sweep. */
const CUE_SOUND = { close: "relay", energize: "tone", halt: "drop" } as const;

const STATE_WORDS: Readonly<Record<StepState, string>> = {
  closed: FIXED.contactClosed,
  open: FIXED.contactOpen,
  fault: FIXED.contactFault,
  unpowered: FIXED.contactNoPower,
};

/** The Rung_Model and the copy as the props of the shared view, with the frame to draw. */
function DrawnRung({ model, frame, bookMap }: { model: RungModel; frame: SweepFrame; bookMap: boolean }) {
  const steps = useMemo<RungStep[]>(
    () =>
      model.contacts.map((c, i) => ({
        key: c.key,
        label: c.label,
        position: i + 1,
        state: c.state,
        stateWord: STATE_WORDS[c.state],
        pick: c.pick,
      })),
    [model.contacts],
  );
  // The words are final from the first render: the pending reading equals the final one.
  const rung = (
    <RungView
      steps={steps}
      railTags={[FIXED.railOneTag, FIXED.railTwoTag]}
      light={{ label: FIXED.lightLabel, unlitWord: model.unlitWord }}
      meter={model.meter}
      meterPending={model.meter}
      frame={frame}
    />
  );
  if (!bookMap) return rung;
  // The markers come from the same frame the rung draws; no second sweep and no state.
  return (
    <>
      {rung}
      <div className="book-map-slot" data-steps={steps.length}>
        <BookMap label={FIXED.bookMapLabel} note={PROSE.bookMapNote} markers={bookMarkers(model.contacts, frame)} />
      </div>
    </>
  );
}

interface SweptRungProps {
  model: RungModel;
  bookMap: boolean;
  sound: boolean;
  onEnergize: (() => void) | undefined;
}

/** Plays the sweep. The cues play only when `sound` is set and Audio is On. */
function SweptRung({ model, bookMap, sound, onEnergize }: SweptRungProps) {
  const ticker = useTickSource();
  const reducedMotion = useReducedMotion();
  const { play } = useAudio();
  const energizeRef = useRef(onEnergize);
  energizeRef.current = onEnergize;
  const onCue = useCallback(
    (cue: SweepCue) => {
      if (sound) play(CUE_SOUND[cue]);
      if (cue === "energize") energizeRef.current?.();
    },
    [play, sound],
  );
  const frame = useRungSweep(model.sweepInput, { ticker, reducedMotion, onCue });
  return <DrawnRung model={model} frame={frame} bookMap={bookMap} />;
}

/** Adapter for the shared view. A null `sweepId` draws the final state at once; a number plays the sweep. */
export function RungPanel({ model, sweepId, bookMap = false, sound = false, onEnergize }: RungPanelProps) {
  if (sweepId === null) return <DrawnRung model={model} frame={staticFrame(model.sweepInput, true)} bookMap={bookMap} />;
  // The key replays the sweep when the same Preset is activated twice.
  return <SweptRung key={sweepId} model={model} bookMap={bookMap} sound={sound} onEnergize={onEnergize} />;
}

export default RungPanel;
