import type { RungStep, StepState } from "@sentinel/trail-rung";
import { FIXED } from "../copy/strings";
import type { Contact } from "../logic/pack";

/** The word shown for each state of a contact. */
export const STATE_WORDS: Readonly<Record<StepState, string>> = {
  closed: FIXED.stateClosed,
  open: FIXED.stateOpen,
  fault: FIXED.stateFault,
  unpowered: FIXED.stateNoPower,
};

/** The steps of the rung view, one for each contact. */
export function stepsFor(contacts: readonly Contact[]): RungStep[] {
  return contacts.map((c) => ({
    key: `c${c.position}`,
    label: c.label,
    position: c.position,
    state: c.state,
    stateWord: STATE_WORDS[c.state],
    ...(c.pickText !== undefined ? { pick: c.pickText } : {}),
  }));
}
