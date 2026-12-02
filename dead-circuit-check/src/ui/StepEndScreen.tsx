import { GhostSays } from "@sentinel/ghost-voltage";
import { useEffect, useRef, type ReactNode } from "react";
import { FIXED, PROSE, SENTINEL_URL } from "../copy/strings";
import { STAGE_NAMES, STAGE_ORDER, type StageId } from "../logic/stageEngine";
import { GAP_CLASS, TARGET_CLASS } from "./layout";
import { PageColumn } from "./PageColumn";
import { RungBand } from "./RungBand";
import { useReducedMotion } from "./useReducedMotion";

/** Screen-local generic copy. No NEC content, no step counts, no outcome promises. */
const END_COPY = {
  heading: "Your path",
  answerHeading: "Answer",
  citationLabel: "Citation",
  hintLabel: "Hint",
  backToLive: "Back to the Live calculator",
} as const;

/** Focus moves to the heading within this many milliseconds. */
const FOCUS_DELAY_MS = 50;

export interface StepEndScreenProps {
  /** Picks accepted in each Stage, in the order the user made them. */
  accepted: Partial<Record<StageId, readonly string[]>>;
  /** The Preset's Why_Sentences. A Stage with no sentence shows none. */
  why?: Partial<Record<StageId, string>>;
  /** The answer line for this Preset. */
  answer: string;
  citation: string;
  hint: string;
  /** Returns to the Live calculator with the same Preset. */
  onBackToLive: () => void;
  /** The rung of the End_Result, drawn in a full-width band between the heading and the path. */
  rung?: ReactNode;
  /** True once the rung has lit its Light. */
  lit?: boolean;
  /** Plays the rung again. */
  onReplay?: () => void;
  /**
   * Starts the same Preset fresh. Given only after a run (never after a learner's own finish); it is the
   * first button of the end row and the screen's one primary button.
   */
  onYourTurn?: () => void;
  /** The right column: the Preset choice and the picture. */
  aside?: ReactNode;
}

/**
 * End screen for "Work it step by step". Top to bottom: the heading, the rung, Ghost Voltage's end bubble
 * with the buttons in one row, then two columns, then one row with the Sentinel link and the back button.
 * LEFT: path, answer, citation, hint. RIGHT: the `aside`, which holds the picture first and then the Preset
 * choice. Below 64rem the columns stack in that order. The picture comes before the link and the back
 * button in reading order and on the screen.
 */
export function StepEndScreen({
  accepted,
  why,
  answer,
  citation,
  hint,
  onBackToLive,
  rung,
  lit = false,
  onReplay,
  onYourTurn,
  aside,
}: StepEndScreenProps) {
  const reducedMotion = useReducedMotion();
  const headingRef = useRef<HTMLHeadingElement>(null);

  // After a run the page follows Ghost Voltage by itself, so the heading takes focus without a jump.
  const afterRun = useRef(false);
  afterRun.current = onYourTurn !== undefined;
  useEffect(() => {
    const id = window.setTimeout(() => headingRef.current?.focus(afterRun.current ? { preventScroll: true } : undefined), FOCUS_DELAY_MS);
    return () => window.clearTimeout(id);
  }, []);

  const showReplay = onReplay !== undefined && !reducedMotion;
  const showRow = lit || showReplay || onYourTurn !== undefined;

  return (
    <section aria-labelledby="step-end-heading" className="flex w-full flex-col gap-2" data-testid="step-end-screen">
      <PageColumn>
        <h2 id="step-end-heading" ref={headingRef} tabIndex={-1} className="text-lg font-semibold text-ink">
          {END_COPY.heading}
        </h2>
      </PageColumn>
      {rung !== undefined && rung !== null ? <RungBand>{rung}</RungBand> : null}
      {showRow ? (
        <div className="mx-auto w-full max-w-6xl px-4 py-2">
          <div className={`dcc-end-row flex flex-wrap items-end ${GAP_CLASS} gap-x-4`} data-testid="step-end-ghost-row">
            {lit ? (
              <GhostSays name={FIXED.ghostName} mood="proud" line={1} className="dcc-say">
                <p className="dcc-bubble" data-testid="step-end-ghost">
                  {PROSE.ghostEnd}
                </p>
              </GhostSays>
            ) : null}
            {onYourTurn !== undefined || showReplay ? (
              <div className={`dcc-end-buttons flex flex-wrap items-center ${GAP_CLASS}`}>
                {onYourTurn !== undefined ? (
                  <button
                    type="button"
                    onClick={onYourTurn}
                    data-testid="step-end-your-turn"
                    className={`${TARGET_CLASS} rounded-md bg-primary px-4 font-semibold text-on-primary focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary`}
                  >
                    {FIXED.yourTurnButton}
                  </button>
                ) : null}
                {showReplay ? (
                  <button
                    type="button"
                    onClick={onReplay}
                    data-testid="step-end-replay"
                    className={`${TARGET_CLASS} rounded-md border-2 border-muted bg-panel px-4 font-semibold text-ink`}
                  >
                    {FIXED.replayPathButton}
                  </button>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
      <div className="dcc-end-cols mx-auto w-full max-w-6xl px-4 py-2">
        <div className="dcc-end-left flex min-w-0 flex-col gap-3">
          <ol className="flex flex-col gap-3" data-testid="step-end-path">
            {STAGE_ORDER.map((stage) => {
              const picks = accepted[stage];
              const sentence = why?.[stage];
              if (picks === undefined && sentence === undefined) return null;
              return (
                <li key={stage} data-testid="step-end-row">
                  <span className="font-semibold">{STAGE_NAMES[stage]}</span>
                  {picks !== undefined && picks.length > 0 ? (
                    <>
                      {": "}
                      <span data-testid="step-end-picks">{picks.join(" > ")}</span>
                    </>
                  ) : null}
                  {sentence ? (
                    <p data-testid="step-end-why" className="text-sm">
                      {sentence}
                    </p>
                  ) : null}
                </li>
              );
            })}
          </ol>

          <div>
            <h3 className="font-semibold">{END_COPY.answerHeading}</h3>
            <p data-testid="step-end-answer">{answer}</p>
          </div>
          <p data-testid="step-end-citation">
            <span className="font-semibold">{END_COPY.citationLabel}</span>
            {": "}
            {citation}
          </p>
          <p data-testid="step-end-hint">
            <span className="font-semibold">{END_COPY.hintLabel}</span>
            {": "}
            {hint}
          </p>
        </div>
        {aside !== undefined ? <div className="dcc-end-side flex min-w-0 flex-col gap-2">{aside}</div> : null}
      </div>
      <div className="dcc-end-foot mx-auto flex w-full max-w-6xl flex-col items-start gap-2 px-4 pb-2">
        <a
          href={SENTINEL_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center underline"
          data-testid="sentinel-link"
        >
          {FIXED.sentinelLinkText}
        </a>

        <button
          type="button"
          onClick={onBackToLive}
          className="min-h-11 min-w-11 self-start rounded border border-current px-4 py-2 font-semibold"
        >
          {END_COPY.backToLive}
        </button>
      </div>
    </section>
  );
}

export default StepEndScreen;
