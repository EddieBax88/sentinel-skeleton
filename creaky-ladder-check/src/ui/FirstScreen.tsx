import { RungView, staticFrame, useRungSweep, type TickSource } from "@sentinel/trail-rung";
import { GhostSays } from "@sentinel/ghost-voltage";
import { useMemo } from "react";
import { FIXED, READER } from "../copy/strings";
import type { LadderDrill } from "../data/ladderDrills";
import { CONTACT_COUNT, DRILLS, contactsFor, firstCheckedDrill, rightPicks } from "../logic/pack";
import { stepsFor } from "./rungSteps";
import { systemTicker } from "./ticker";
import { useReducedMotion } from "./useReducedMotion";

export interface FirstScreenProps {
  readonly onOpen: (id: string) => void;
  /** Starts Ghost Voltage's run on the first checked drill. */
  readonly onWatch?: () => void;
  /** A test passes its own ticker. The browser uses the system one. */
  readonly ticker?: TickSource;
}

/**
 * The right path of one checked drill, drawn lit from the drill's own data. It plays its sweep once when
 * the screen opens (drawn lit and still under reduced motion). It takes no input.
 */
function Preview({ drill, ticker }: { readonly drill: LadderDrill; readonly ticker: TickSource }) {
  const reducedMotion = useReducedMotion();
  const contacts = useMemo(() => contactsFor(rightPicks(drill)), [drill]);
  const input = useMemo(() => ({ states: contacts.map((c) => c.state), lit: true }), [contacts]);
  const swept = useRungSweep(input, { ticker, reducedMotion });
  const frame = reducedMotion ? staticFrame(input, true) : swept;
  return (
    <RungView
      steps={stepsFor(contacts)}
      railTags={[FIXED.railOneTag, FIXED.railTwoTag]}
      light={{ label: FIXED.lightLabel, unlitWord: FIXED.lightUnlitWord }}
      meter={{ reading: FIXED.meterLitReading, stateWord: FIXED.meterLitWord }}
      meterPending={{ reading: FIXED.meterOpenReading }}
      frame={frame}
    />
  );
}

export function FirstScreen({ onOpen, onWatch, ticker = systemTicker }: FirstScreenProps) {
  const checked = firstCheckedDrill();
  return (
    <>
      <main className="clc-page">
        <div className="clc-head">
          <div className="clc-headline">
            <h1 className="clc-title">{FIXED.firstHeadline}</h1>
            <p className="clc-lead">{FIXED.firstSentence}</p>
            <p className="clc-chip">{FIXED.methodName}</p>
          </div>
          {checked !== undefined && onWatch !== undefined ? (
            <div className="clc-ghost-row clc-ghost-first">
              <GhostSays name={FIXED.ghostName} mood="idle" line="hello" className="clc-ghost">
                <p data-testid="ghost-bubble" className="clc-bubble">
                  {FIXED.ghostHello}
                </p>
              </GhostSays>
              <button type="button" data-run="off" className="clc-watch" onClick={onWatch}>
                {FIXED.watchGhostButton}
              </button>
            </div>
          ) : null}
        </div>
        {checked !== undefined && CONTACT_COUNT === rightPicks(checked).length ? <Preview drill={checked} ticker={ticker} /> : null}
        <ul className="clc-rows" aria-label={READER.drillList}>
          {DRILLS.map((d) => (
            <li key={d.def.id}>
              <button type="button" className="clc-row-button" onClick={() => onOpen(d.def.id)}>
                {d.def.label}
              </button>
            </li>
          ))}
        </ul>
      </main>
      <footer className="clc-footer">{FIXED.footerLine}</footer>
    </>
  );
}
