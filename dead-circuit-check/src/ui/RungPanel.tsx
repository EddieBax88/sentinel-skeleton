import { BookMap } from "@sentinel/book-map";
import { RungView, staticFrame, useRungSweep, type RungStep, type StepState, type SweepFrame } from "@sentinel/trail-rung";
import { useMemo } from "react";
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
}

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

/** Plays the sweep. No sound: no cue handler is passed. */
function SweptRung({ model, bookMap }: { model: RungModel; bookMap: boolean }) {
  const ticker = useTickSource();
  const reducedMotion = useReducedMotion();
  const frame = useRungSweep(model.sweepInput, { ticker, reducedMotion });
  return <DrawnRung model={model} frame={frame} bookMap={bookMap} />;
}

/** Adapter for the shared view. A null `sweepId` draws the final state at once; a number plays the sweep. */
export function RungPanel({ model, sweepId, bookMap = false }: RungPanelProps) {
  if (sweepId === null) return <DrawnRung model={model} frame={staticFrame(model.sweepInput, true)} bookMap={bookMap} />;
  // The key replays the sweep when the same Preset is activated twice.
  return <SweptRung key={sweepId} model={model} bookMap={bookMap} />;
}

export default RungPanel;
