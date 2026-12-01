import { useAudio } from "@sentinel/ghost-voltage";
import { useEffect, useMemo } from "react";
import { ANNOUNCE, FIXED, PROSE, SENTINEL_URL } from "../copy/strings";
import type { SubmitOutcome } from "../logic/bestTimes";
import type { ResultModel } from "../logic/grading";
import { buildRungModel, type RungContext } from "../logic/rung";
import { formatTime } from "../logic/timer";
import { GAP_CLASS, STACK_CLASS, TARGET_CLASS } from "./layout";
import { useAnnouncer } from "./providers";
import { useLights } from "./lights";
import { RungPanel } from "./RungPanel";
import { SpanishTermsIndicator, TermText } from "./SpanishTerms";
import { fill, labelOfRow } from "./stepLabels";

export interface ResultScreenProps {
  model: ResultModel;
  /** Outcome of the best-times submit; present only for a correct, checked result. */
  outcome?: SubmitOutcome;
  /** True when best times cannot be saved (storage unavailable). */
  storageUnavailable?: boolean;
  /** The drill data that lets the rung show the right pick. With none, there is no right pick. */
  context?: RungContext;
  onTryAgain: () => void;
  onBack: () => void;
}

/** The "{pick}" slot of the right-pick line splits it into the lead and the closing period. */
function splitPickLine(template: string): { lead: string; suffix: string } {
  const at = template.indexOf("{pick}");
  if (at < 0) return { lead: template, suffix: "" };
  return { lead: template.slice(0, at), suffix: template.slice(at + "{pick}".length) };
}

export function ResultScreen({
  model,
  outcome,
  storageUnavailable = false,
  context,
  onTryAgain,
  onBack,
}: ResultScreenProps) {
  const announce = useAnnouncer();
  const lights = useLights();
  const voice = useAudio();
  const correct = model.overall === "correct";
  const elapsed = formatTime(model.elapsedSeconds);

  useEffect(() => {
    const heading = document.querySelector("h1");
    if (heading instanceof HTMLElement) {
      heading.tabIndex = -1;
      heading.focus();
    }
    const line = ANNOUNCE.result(correct, model.timeUp, elapsed);
    announce(line);
    voice.say(line);
    // Runs once on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The page's lights go out when this screen goes away.
  useEffect(() => () => lights.set(false), [lights]);

  const drill = context?.drill;
  const method = context?.method;
  const names = context?.names;
  const picks = context?.picks;
  const rung = useMemo(
    () => buildRungModel(model, labelOfRow, drill && method && names && picks ? { drill, method, names, picks } : undefined),
    [model, drill, method, names, picks],
  );
  const rowLine = model.rows.find((r) => r.kind === "row-line");

  const showBest = correct && outcome !== undefined;
  const showNewBest = showBest && outcome.isNewBest && !model.timeUp;
  const { lead, suffix } = splitPickLine(FIXED.rightPickLine);

  return (
    <section className={STACK_CLASS} aria-label={FIXED.resultHeading}>
      <SpanishTermsIndicator />
      <div className={STACK_CLASS} data-tone={rung.lit ? "lit" : "broken"}>
        <p
          className={`font-label text-2xl font-bold uppercase tracking-wide ${
            rung.lit ? "text-live" : "text-fault"
          }`}
        >
          {correct ? FIXED.overallCorrect : FIXED.overallIncorrect}
        </p>
        {rung.lit ? (
          <p>{FIXED.bannerCorrectLine}</p>
        ) : rung.fault !== undefined ? (
          <p>
            {fill(FIXED.bannerIncorrectLine, {
              n: rung.fault.position,
              "step label": rung.fault.stepLabel,
            })}
          </p>
        ) : null}
      </div>
      {model.timeUp ? <p>{PROSE.timeRanOut}</p> : null}
      <p className="font-mono font-medium">
        {FIXED.elapsedLabel}: {elapsed}
      </p>
      {showBest ? (
        <p className="font-mono font-medium">
          {FIXED.bestTimeLabel}: {formatTime(outcome.best)}
        </p>
      ) : null}
      {showNewBest ? <p>{PROSE.newBest}</p> : null}
      {storageUnavailable ? <p>{PROSE.storageNote}</p> : null}

      <RungPanel
        contacts={rung.contacts}
        lit={rung.lit}
        mode="result"
        fault={rung.fault}
        onEnergize={() => lights.set(true)}
        trailing={
          rowLine !== undefined && rowLine.kind === "row-line" ? (
            <>
              <span className="font-semibold">{FIXED.rowLineLabel}</span>
              <span>{PROSE.rowLineIntro}</span>
              <span>
                {FIXED.tableWalkColumn}: {rowLine.tableWalk.column}
              </span>
              <span>
                {FIXED.tableWalkRow}: {rowLine.tableWalk.row}
              </span>
              <span>
                {FIXED.tableWalkValue}: {rowLine.tableWalk.value}
              </span>
            </>
          ) : undefined
        }
      />

      {rung.rightPick !== undefined && rung.fault !== undefined ? (
        <div className={STACK_CLASS}>
          <p className="font-label font-semibold uppercase tracking-wide text-fault">
            {fill(FIXED.fixLabel, { n: rung.fault.position, "step label": rung.fault.stepLabel })}
          </p>
          <p>
            {lead}
            <span>
              <TermText text={rung.rightPick.text} suffix={suffix} />
            </span>
            {rung.rightPick.why !== undefined ? ` ${rung.rightPick.why}` : null}
          </p>
        </div>
      ) : null}

      {model.matchedMovedFrom ? (
        <div className={STACK_CLASS}>
          <p>{PROSE.movedArticle}</p>
          <p>{PROSE.verdictsAgainst2023}</p>
          {model.editionNote !== undefined ? <p>{model.editionNote}</p> : null}
        </div>
      ) : null}

      <dl className={STACK_CLASS}>
        <div>
          <dt className="font-label font-semibold">{FIXED.answerLabel}</dt>
          <dd>{model.answer}</dd>
        </div>
        <div>
          <dt className="font-label font-semibold">{FIXED.citationLabel}</dt>
          <dd>{model.citation}</dd>
        </div>
        <div>
          <dt className="font-label font-semibold">{FIXED.hintLabel}</dt>
          <dd>{model.hint}</dd>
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
          onClick={onTryAgain}
          className={`${TARGET_CLASS} rounded bg-primary px-4 py-2 font-label font-semibold text-night`}
        >
          {FIXED.tryAgainButton}
        </button>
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

export default ResultScreen;
