import { GhostSays } from "@sentinel/ghost-voltage";
import { useEffect, useRef, type ReactNode } from "react";
import { FIXED, PROSE, SENTINEL_URL } from "../copy/strings";
import { STAGE_NAMES, STAGE_ORDER, type StageId } from "../logic/stageEngine";
import { TARGET_CLASS } from "./layout";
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
}

/** End screen for "Work it step by step": path, answer, citation, hint, Sentinel link, back button. */
export function StepEndScreen({ accepted, why, answer, citation, hint, onBackToLive, rung, lit = false, onReplay }: StepEndScreenProps) {
  const reducedMotion = useReducedMotion();
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const id = window.setTimeout(() => headingRef.current?.focus(), FOCUS_DELAY_MS);
    return () => window.clearTimeout(id);
  }, []);

  return (
    <section aria-labelledby="step-end-heading" className="flex w-full flex-col gap-4" data-testid="step-end-screen">
      <PageColumn>
        <h2 id="step-end-heading" ref={headingRef} tabIndex={-1} className="text-lg font-semibold text-ink">
          {END_COPY.heading}
        </h2>
      </PageColumn>
      {rung !== undefined && rung !== null ? <RungBand>{rung}</RungBand> : null}
      {lit || (onReplay !== undefined && !reducedMotion) ? (
        <PageColumn>
          {lit ? (
            <GhostSays name={FIXED.ghostName} mood="proud" line={1} className="dcc-say">
              <p className="dcc-bubble" data-testid="step-end-ghost">
                {PROSE.ghostEnd}
              </p>
            </GhostSays>
          ) : null}
          {onReplay !== undefined && !reducedMotion ? (
            <button
              type="button"
              onClick={onReplay}
              data-testid="step-end-replay"
              className={`${TARGET_CLASS} self-start rounded-md border-2 border-muted bg-panel px-4 font-semibold text-ink`}
            >
              {FIXED.replayPathButton}
            </button>
          ) : null}
        </PageColumn>
      ) : null}
      <PageColumn>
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
      </PageColumn>
    </section>
  );
}

export default StepEndScreen;
