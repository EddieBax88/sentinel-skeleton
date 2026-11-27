import { RungView, staticFrame, useRungSweep, type RungStep, type StepState, type TickSource } from "@sentinel/trail-rung";
import { BookMap } from "@sentinel/book-map";
import { useEffect, useMemo, useRef, useState } from "react";
import { FIXED, READER } from "../copy/strings";
import type { LadderDrill } from "../data/ladderDrills";
import { wrongPickLine } from "../logic/wrongPickLine";
import { CONTACT_COUNT, bookMarkers, contactsFor, isMatched, isRightPick, optionsAt } from "../logic/pack";
import { systemTicker } from "./ticker";
import { useReducedMotion } from "./useReducedMotion";

export interface DrillScreenProps {
  readonly drill: LadderDrill;
  readonly onBack: () => void;
  readonly ticker?: TickSource;
}

const STATE_WORDS: Readonly<Record<StepState, string>> = {
  closed: FIXED.stateClosed,
  open: FIXED.stateOpen,
  fault: FIXED.stateFault,
  unpowered: FIXED.stateNoPower,
};

export function DrillScreen({ drill, onBack, ticker = systemTicker }: DrillScreenProps) {
  const [picks, setPicks] = useState<readonly string[]>([]);
  const [wrong, setWrong] = useState<string | null>(null);
  const reducedMotion = useReducedMotion();
  const resultRef = useRef<HTMLElement>(null);

  const done = isMatched(drill, picks);
  const contacts = useMemo(() => contactsFor(picks), [picks]);
  const input = useMemo(() => ({ states: contacts.map((c) => c.state), lit: done }), [contacts, done]);

  // The sweep runs only once the drill is done. While it is open the rung is a still picture.
  const swept = useRungSweep(done ? input : null, { ticker, reducedMotion });
  const frame = done ? swept : staticFrame(input, false);

  useEffect(() => {
    if (done) resultRef.current?.focus();
  }, [done]);

  const steps: RungStep[] = contacts.map((c) => ({
    key: `c${c.position}`,
    label: c.label,
    position: c.position,
    state: c.state,
    stateWord: STATE_WORDS[c.state],
    ...(c.pickText !== undefined ? { pick: c.pickText } : {}),
  }));

  const meter = done
    ? { reading: FIXED.meterLitReading, stateWord: FIXED.meterLitWord }
    : { reading: FIXED.meterOpenReading };

  function pick(value: string) {
    if (isRightPick(drill, picks, value)) {
      setPicks([...picks, value]);
      setWrong(null);
    } else {
      setWrong(wrongPickLine({}));
    }
  }

  const position = picks.length;

  return (
    <main className="clc-page">
      <h1 className="font-label text-2xl font-bold text-ink md:text-3xl">{drill.def.label}</h1>
      <p>{drill.question}</p>
      {drill.owner_checked ? null : <p className="clc-draft">{FIXED.draftLine}</p>}

      {done ? (
        <section className="clc-result" aria-label={READER.result} tabIndex={-1} ref={resultRef}>
          <dl>
            <dt>{FIXED.resultAnswerLabel}</dt>
            <dd>{drill.answer}</dd>
            <dt>{FIXED.resultRuleLabel}</dt>
            <dd>{drill.citation}</dd>
            <dt>{FIXED.resultHintLabel}</dt>
            <dd>{drill.def.hint}</dd>
            <dt>{FIXED.resultEditionLabel}</dt>
            <dd>{drill.def.editionNote}</dd>
          </dl>
          <p>
            <a href={drill.sources.ruleText} target="_blank" rel="noopener noreferrer">
              {FIXED.ruleLinkText}
            </a>
          </p>
        </section>
      ) : (
        <div className="clc-pick">
          <p className="clc-contact-label">{contacts[position]?.label}</p>
          <div className="clc-row" role="group" aria-label={contacts[position]?.label}>
            {optionsAt(drill, position).map((o) => (
              <button key={o.value} type="button" className="clc-button" onClick={() => pick(o.value)}>
                {o.value}
                {o.note !== undefined ? (
                  <>
                    {" "}
                    <span className="clc-note">{o.note}</span>
                  </>
                ) : null}
              </button>
            ))}
          </div>
          <p role="status" className="clc-wrong">
            {wrong !== null ? `${FIXED.wrongPick} ` : ""}
            <span className="clc-wrong-extra">{wrong ?? ""}</span>
          </p>
        </div>
      )}

      <RungView
        steps={steps}
        railTags={[FIXED.railOneTag, FIXED.railTwoTag]}
        light={{ label: FIXED.lightLabel, unlitWord: FIXED.lightUnlitWord }}
        meter={meter}
        meterPending={{ reading: FIXED.meterOpenReading }}
        frame={frame}
      />
      <div className="book-map-slot" data-steps={CONTACT_COUNT}>
        <BookMap label={FIXED.bookMapLabel} note={FIXED.bookMapNote} markers={bookMarkers(contacts, frame)} />
      </div>

      <p>
        <button type="button" className="clc-button" onClick={onBack}>
          {FIXED.backButton}
        </button>
      </p>
    </main>
  );
}
