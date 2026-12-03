import { GhostSays, useAudio } from "@sentinel/ghost-voltage";
import { useEffect, useMemo, useState } from "react";
import { ANNOUNCE, FIXED, PROSE, SENTINEL_URL } from "../copy/strings";
import { guidedPathRows } from "../logic/guided";
import type { PathRow } from "../logic/guided";
import { pathContacts } from "../logic/rung";
import type { DrillRecord, MethodId } from "../model/types";
import { GAP_CLASS, STACK_CLASS, TARGET_CLASS } from "./layout";
import { useAnnouncer, useNames } from "./providers";
import { useLights } from "./lights";
import { RungReplay } from "./RungReplay";
import { SpanishTermsIndicator, TermText } from "./SpanishTerms";
import { labelOfPathRow } from "./stepLabels";

export interface GuidedEndScreenProps {
  drill: DrillRecord;
  method: MethodId;
  /** Accepted picks in click order, from the finished Guided state. */
  picks: readonly string[];
  onRunTimed: () => void;
  /** Open the next listed drill, Guided. Left out, there is no Next Drill button. */
  onNext?: (() => void) | undefined;
  onBack: () => void;
}

function RowItem({ row }: { row: PathRow }) {
  const box = `flex flex-col ${GAP_CLASS} rounded border border-muted bg-plate px-3 py-2`;
  if (row.kind === "row-line") {
    const walk = row.tableWalk;
    return (
      <li className={box}>
        <span className="font-semibold">{FIXED.rowLineLabel}</span>
        <span>
          {FIXED.tableWalkColumn}: {walk.column}
        </span>
        <span>
          {FIXED.tableWalkRow}: {walk.row}
        </span>
        <span>
          {FIXED.tableWalkValue}: {walk.value}
        </span>
      </li>
    );
  }
  const title = labelOfPathRow(row);
  return (
    <li className={box}>
      <span className="font-semibold">{title}</span>
      <span>
        <TermText text={row.pickText} />
      </span>
      {row.why !== undefined && row.why !== "" ? (
        <span className="text-muted">{row.why}</span>
      ) : null}
    </li>
  );
}

/**
 * Closing screen of a Guided run: the full path with the reasons the founder wrote, the
 * answer, the citation, the hint, the Sentinel link, then Run Timed and Back. It shows no
 * timer, no overall result, and does not touch best times. The wrapping Shell (and its
 * <h1>) is supplied by App; that heading takes focus on mount.
 */
export function GuidedEndScreen({ drill, method, picks, onRunTimed, onNext, onBack }: GuidedEndScreenProps) {
  const announce = useAnnouncer();
  const lights = useLights();
  const voice = useAudio();
  const [lit, setLit] = useState(false);
  const names = useNames();
  const rows = useMemo(() => guidedPathRows(drill, method, picks, names), [drill, method, picks, names]);
  const contacts = useMemo(() => pathContacts(rows, labelOfPathRow), [rows]);
  // The whole path, one line for each contact, then the answer and the citation.
  const narration = useMemo(
    () => [
      ...contacts.map((c) => `${c.stepLabel}. ${c.pickText ?? ""}`),
      `${FIXED.answerLabel}. ${drill.answer}`,
      `${FIXED.citationLabel}. ${drill.citation}`,
    ],
    [contacts, drill],
  );

  useEffect(() => {
    const heading = document.querySelector("h1");
    if (heading instanceof HTMLElement) {
      heading.tabIndex = -1;
      heading.focus();
    }
    announce(ANNOUNCE.guidedDone);
    voice.say(PROSE.endBubble);
    // Runs once on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The page's lights go out when this screen goes away.
  useEffect(() => () => lights.set(false), [lights]);

  return (
    <section className={STACK_CLASS} aria-label={FIXED.guidedEndHeading}>
      <SpanishTermsIndicator />
      <GhostSays name={FIXED.ghostName} mood={lit ? "proud" : "idle"} line={lit ? 1 : 0}>
        <div className="mch-bubble">
          <p className="mch-bubble-line">{PROSE.endBubble}</p>
          <p>{PROSE.guidedEndIntro}</p>
        </div>
      </GhostSays>

      <RungReplay
        contacts={contacts}
        autoplay={false}
        replayLabel={FIXED.replayPathButton}
        onLit={setLit}
        onEnergize={() => lights.set(true)}
        onReplay={() => {
          lights.set(false);
          voice.say(narration);
        }}
        actions={
          voice.canSpeak ? (
            <button
              type="button"
              onClick={() => voice.say(narration, { force: true })}
              className={`mch-replay-button ${TARGET_CLASS} rounded border-2 border-muted px-4 py-2`}
            >
              {FIXED.listenPathButton}
            </button>
          ) : undefined
        }
      />

      <ol className={STACK_CLASS}>
        {rows.map((row, i) => (
          <RowItem key={i} row={row} />
        ))}
      </ol>

      <dl className={STACK_CLASS}>
        <div>
          <dt className="font-semibold">{FIXED.answerLabel}</dt>
          <dd>{drill.answer}</dd>
        </div>
        <div>
          <dt className="font-semibold">{FIXED.citationLabel}</dt>
          <dd>{drill.citation}</dd>
        </div>
        <div>
          <dt className="font-semibold">{FIXED.hintLabel}</dt>
          <dd>{drill.def.hint}</dd>
        </div>
      </dl>

      <a
        href={SENTINEL_URL}
        className={`${TARGET_CLASS} inline-flex items-center text-primary underline`}
      >
        {FIXED.sentinelLinkText}
      </a>

      <div className={`flex flex-col ${GAP_CLASS} md:flex-row`}>
        <button
          type="button"
          onClick={onRunTimed}
          className={`${TARGET_CLASS} rounded bg-primary px-4 py-2 font-label font-semibold text-night`}
        >
          {FIXED.runTimedButton}
        </button>
        {onNext !== undefined ? (
          <button
            type="button"
            onClick={onNext}
            className={`${TARGET_CLASS} rounded border-2 border-muted px-4 py-2`}
          >
            {FIXED.nextDrillButton}
          </button>
        ) : null}
        <button
          type="button"
          onClick={onBack}
          className={`${TARGET_CLASS} rounded border-2 border-muted px-4 py-2`}
        >
          {FIXED.backButton}
        </button>
      </div>
    </section>
  );
}

export default GuidedEndScreen;
