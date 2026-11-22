import { RungView, staticFrame, type RungStep, type StepState } from "@sentinel/trail-rung";
import { useMemo } from "react";
import { FIXED } from "../copy/strings";
import type { RungModel } from "../logic/rungModel";

export interface RungPanelProps {
  readonly model: RungModel;
  /** null: draw the final state at once. A number: play the sweep; a new number replays it. */
  readonly sweepId: number | null;
}

const STATE_WORDS: Readonly<Record<StepState, string>> = {
  closed: FIXED.contactClosed,
  open: FIXED.contactOpen,
  fault: FIXED.contactFault,
  unpowered: FIXED.contactNoPower,
};

/** Adapter: the Rung_Model and the copy become the props of the shared view. */
export function RungPanel({ model }: RungPanelProps) {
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
  // The sweep arrives with the sweep task: every frame is the final state for now.
  const frame = staticFrame(model.sweepInput, true);

  return (
    <RungView
      steps={steps}
      railTags={[FIXED.railOneTag, FIXED.railTwoTag]}
      light={{ label: FIXED.lightLabel, unlitWord: model.unlitWord }}
      meter={model.meter}
      meterPending={model.meter}
      frame={frame}
    />
  );
}

export default RungPanel;
