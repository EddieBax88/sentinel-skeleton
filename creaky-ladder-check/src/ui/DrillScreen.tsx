import { RungView, staticFrame, useRungSweep, type TickSource } from "@sentinel/trail-rung";
import { BookMap } from "@sentinel/book-map";
import { GhostSays, type GhostMood } from "@sentinel/ghost-voltage";
import { useEffect, useMemo, useRef, useState } from "react";
import { FIXED, READER } from "../copy/strings";
import type { LadderDrill } from "../data/ladderDrills";
import { SASS_MS } from "../logic/ghostRun";
import { wrongPickLine } from "../logic/wrongPickLine";
import { CONTACT_COUNT, bookMarkers, contactsFor, isMatched, isRightPick, optionsAt } from "../logic/pack";
import { stepsFor } from "./rungSteps";
import { systemTicker } from "./ticker";
import { useGhostRun } from "./useGhostRun";
import { useReducedMotion } from "./useReducedMotion";

export interface DrillScreenProps {
  readonly drill: LadderDrill;
  readonly onBack: () => void;
  readonly ticker?: TickSource;
  /** True while Ghost Voltage's run is on. Without it the person works the drill by hand. */
  readonly running?: boolean;
  /** Called once when the run is over: it finished, or the viewer stopped it. */
  readonly onRunOver?: () => void;
}

export function DrillScreen({ drill, onBack, ticker = systemTicker, running = false, onRunOver }: DrillScreenProps) {
  const [picks, setPicks] = useState<readonly string[]>([]);
  const picksRef = useRef<readonly string[]>([]);
  const [wrong, setWrong] = useState<string | null>(null);
  const [sass, setSass] = useState(false);
  const sassTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const runButton = useRef<HTMLButtonElement>(null);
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

  const clearSass = () => {
    if (sassTimer.current !== null) clearTimeout(sassTimer.current);
    sassTimer.current = null;
    setSass(false);
  };
  useEffect(
    () => () => {
      if (sassTimer.current !== null) clearTimeout(sassTimer.current);
    },
    [],
  );

  const steps = stepsFor(contacts);

  const meter = done
    ? { reading: FIXED.meterLitReading, stateWord: FIXED.meterLitWord }
    : { reading: FIXED.meterOpenReading };

  function pick(value: string) {
    const current = picksRef.current;
    if (isRightPick(drill, current, value)) {
      const next = [...current, value];
      picksRef.current = next;
      setPicks(next);
      setWrong(null);
      clearSass();
    } else {
      setWrong(wrongPickLine({}));
      // Ghost Voltage is sassy for a moment after a wrong pick.
      if (sassTimer.current !== null) clearTimeout(sassTimer.current);
      setSass(true);
      sassTimer.current = setTimeout(() => {
        sassTimer.current = null;
        setSass(false);
      }, SASS_MS);
    }
  }

  const run = useGhostRun({
    drill,
    active: running,
    lit: frame.lightLit,
    pick,
    onOver: onRunOver ?? (() => {}),
  });
  // The run button takes focus when the run starts, so Enter and Space stop the run and every other key stops it too.
  useEffect(() => {
    if (running) runButton.current?.focus();
  }, [running]);

  const mood: GhostMood = sass ? "sass" : running ? "happy" : done && frame.lightLit ? "proud" : "idle";
  const said = run.startLine ? FIXED.ghostRunStart : done ? FIXED.ghostRunEnd : FIXED.ghostHello;

  const position = picks.length;

  return (
    <main className="clc-page">
      <h1 className="font-label text-2xl font-bold text-ink md:text-3xl">{drill.def.label}</h1>
      <p>{drill.question}</p>
      {drill.owner_checked ? null : <p className="clc-draft">{FIXED.draftLine}</p>}

      <div className="clc-ghost-row">
        <GhostSays name={FIXED.ghostName} mood={mood} line={said} className="clc-ghost">
          <p data-testid="ghost-bubble" className="clc-bubble">
            {said}
          </p>
        </GhostSays>
        {running ? (
          <button type="button" data-run="running" ref={runButton} className="clc-watch" onClick={run.stop}>
            {FIXED.letMeTryButton}
          </button>
        ) : null}
      </div>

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
              <button
                key={o.value}
                type="button"
                className="clc-button"
                data-ghost-aim={run.aim === o.value ? "" : undefined}
                onClick={() => pick(o.value)}
              >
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

      <p className="clc-back">
        <button type="button" className="clc-button" onClick={onBack}>
          {FIXED.backButton}
        </button>
      </p>
    </main>
  );
}
