import { GhostSays, type GhostMood } from "@sentinel/ghost-voltage";
import { Fragment, useId, useLayoutEffect, useRef } from "react";
import { FIXED, PROSE } from "../copy/strings";
import type { GuidedView } from "../logic/guided";
import { wrongPickLine } from "../logic/wrongPickLine";
import type { ClickView, StepLabel, StepView } from "../logic/stepEngine";
import { TermText } from "./SpanishTerms";

export interface GuidedStepFlowProps {
  view: GuidedView;
  /** Called with the open click's depth and the option value that was activated. */
  onPick: (depth: number, value: string) => void;
  /**
   * A line for Ghost Voltage's bubble in place of the verdict line: a tip or a line of its run
   * (founder change of Dec 1, 2026).
   */
  note?: { readonly text: string; readonly mood: GhostMood; readonly key: string | number };
  /**
   * The Option Ghost Voltage is about to pick in its run (founder change of Dec 1, 2026). It
   * carries data-ghost-aim, which index.css draws as a still ring.
   */
  aim?: { readonly depth: number; readonly value: string };
}

const HEADINGS: Readonly<Record<StepLabel, string>> = {
  keyword: FIXED.stepKeyword,
  index: FIXED.stepIndex,
  chapter: FIXED.stepChapter,
  article: FIXED.stepArticle,
  part: FIXED.stepPart,
  section: FIXED.stepSection,
  table: FIXED.stepTable,
};

/** Visible caption above an Index group. Hidden from assistive tech: the group's name says the same words. */
function GroupCaption({ text }: { text: string }) {
  return (
    <p aria-hidden="true" className="font-label text-sm font-semibold uppercase tracking-wider text-muted">
      {text}
    </p>
  );
}

const FOCUS_RING =
  "focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary";

/** Check mark and "correct" text for an answered click, with its reason as plain text. */
function AnsweredClick(props: {
  click: ClickView;
  why: string | undefined;
  groupLabel: string;
  groupRef?: (el: HTMLDivElement | null) => void;
}) {
  const { click, why, groupLabel, groupRef } = props;
  const picked = click.options.find((o) => o.value === click.selected);
  return (
    <div
      role="group"
      aria-label={groupLabel}
      tabIndex={-1}
      ref={groupRef}
      className={`flex flex-col gap-1 ${FOCUS_RING}`}
    >
      <p className="text-live">
        <span aria-hidden="true">
          {"\u2713 "}
        </span>
        <span>
          <TermText text={picked?.text ?? click.selected ?? ""} />
        </span>
        <span>{` \u2013 ${FIXED.verdictCorrect}`}</span>
      </p>
      {why !== undefined && why !== "" ? <p className="text-ink">{why}</p> : null}
    </div>
  );
}

function OpenClick(props: {
  click: ClickView;
  groupLabel: string;
  triedValue: string | undefined;
  aimValue: string | undefined;
  groupRef?: (el: HTMLDivElement | null) => void;
  onPick: GuidedStepFlowProps["onPick"];
}) {
  const { click, groupLabel, triedValue, aimValue, groupRef, onPick } = props;
  return (
    <div
      role="group"
      aria-label={groupLabel}
      tabIndex={-1}
      ref={groupRef}
      className={`flex flex-wrap gap-2 ${FOCUS_RING}`}
    >
      {click.options.map((o) => {
        const tried = triedValue !== undefined && o.value === triedValue;
        const aimed = aimValue !== undefined && o.value === aimValue;
        return (
          <button
            key={o.value}
            type="button"
            data-ghost-aim={aimed ? "" : undefined}
            onClick={() => onPick(click.depth, o.value)}
            className={`inline-flex min-h-[44px] min-w-[44px] items-center gap-2 rounded-md border-2 px-4 py-2 text-left text-ink ${FOCUS_RING} ${
              tried ? "border-ink bg-plate" : "border-muted bg-night"
            }`}
          >
            <span>
              <TermText text={o.text} />
            </span>
            {tried ? <span>{`(${FIXED.verdictIncorrect})`}</span> : null}
          </button>
        );
      })}
    </div>
  );
}

/** Guided code-path trail: one section and h2 per step, answered clicks show only the accepted pick. */
export function GuidedStepFlow({ view, onPick, note, aim }: GuidedStepFlowProps) {
  const baseId = useId();
  const headingRefs = useRef<Array<HTMLHeadingElement | null>>([]);
  const secondIndexGroup = useRef<HTMLDivElement | null>(null);
  const previousClicks = useRef<number | null>(null);

  const { flow } = view;
  const clickTotal = flow.steps.reduce((n, s) => n + s.clicks.length, 0);

  // Same commit as the new click (Req 14.5): new step heading, or the second Index group.
  // An incorrect pick adds no click, so focus stays on the Option that was activated.
  useLayoutEffect(() => {
    const before = previousClicks.current;
    previousClicks.current = clickTotal;
    if (before === null || clickTotal <= before) return;
    const last = flow.steps[flow.steps.length - 1];
    if (last === undefined) return;
    const stepsBefore = flow.steps.slice(0, -1).reduce((n, s) => n + s.clicks.length, 0);
    if (last.label === "index" && last.clicks.length === 2 && before > stepsBefore) {
      secondIndexGroup.current?.focus();
      return;
    }
    headingRefs.current[flow.steps.length - 1]?.focus();
  }, [clickTotal, flow.steps]);

  function renderClick(step: StepView, click: ClickView, c: number) {
    const isIndex = step.label === "index";
    const groupLabel = isIndex
      ? c === 0
        ? FIXED.indexEntryGroup
        : FIXED.indexNumberGroup
      : HEADINGS[step.label];
    const groupRef =
      isIndex && c === 1
        ? (el: HTMLDivElement | null) => {
            secondIndexGroup.current = el;
          }
        : undefined;
    const group =
      click.selected !== undefined ? (
        <AnsweredClick
          click={click}
          why={view.whys[click.depth]}
          groupLabel={groupLabel}
          groupRef={groupRef}
        />
      ) : (
        <OpenClick
          click={click}
          groupLabel={groupLabel}
          triedValue={view.triedValue}
          aimValue={aim !== undefined && aim.depth === click.depth ? aim.value : undefined}
          groupRef={groupRef}
          onPick={onPick}
        />
      );
    if (!isIndex) return <Fragment key={click.depth}>{group}</Fragment>;
    return (
      <Fragment key={click.depth}>
        <GroupCaption text={groupLabel} />
        {group}
      </Fragment>
    );
  }

  function renderStep(step: StepView, i: number) {
    const headingId = `${baseId}-h-${i}`;
    return (
      <section key={`${step.label}-${i}`} aria-labelledby={headingId} className="flex flex-col gap-2">
        <h2
          id={headingId}
          tabIndex={-1}
          ref={(el) => {
            headingRefs.current[i] = el;
          }}
          className={`font-label text-lg font-semibold text-ink ${FOCUS_RING}`}
        >
          {HEADINGS[step.label]}
        </h2>
        {step.clicks.map((click, c) => renderClick(step, click, c))}
      </section>
    );
  }

  const fb = view.feedback;
  // Counts the feedback objects, so Ghost Voltage bobs once for each new pick.
  const feedbackCount = useRef(0);
  const lastFeedback = useRef<object | undefined>(undefined);
  if (fb !== undefined && fb !== lastFeedback.current) {
    lastFeedback.current = fb;
    feedbackCount.current += 1;
  }
  const verdictLine =
    fb === undefined
      ? null
      : fb.kind === "correct"
        ? `\u2713 ${FIXED.verdictCorrect}. ${view.pathEnded ? PROSE.guidedPathComplete : PROSE.guidedCorrectLine}`
        : `\u2717 ${FIXED.verdictIncorrect}. ${PROSE.guidedPickAgain}`;

  const extra = fb !== undefined && fb.kind === "incorrect" ? wrongPickLine(fb) : "";

  return (
    <div className="flex flex-col gap-4">
      {flow.steps.map(renderStep)}
      {flow.showRowNote ? (
        <section aria-labelledby={`${baseId}-row`} className="flex flex-col gap-2">
          <h2 id={`${baseId}-row`} className="font-label text-lg font-semibold text-ink">
            {FIXED.stepRow}
          </h2>
          <p className="text-ink">{PROSE.rowLineIntro}</p>
        </section>
      ) : null}
      {note !== undefined ? (
        // A tip or a line of Ghost Voltage's run. The screen posts each note to the live region itself.
        <GhostSays name={FIXED.ghostName} mood={note.mood} line={`note-${note.key}`}>
          <p data-testid="ghost-note" className="mch-bubble text-ink">
            {note.text}
          </p>
        </GhostSays>
      ) : verdictLine !== null ? (
        <GhostSays name={FIXED.ghostName} mood={fb !== undefined && fb.kind === "incorrect" ? "sass" : view.pathEnded ? "proud" : "happy"} line={feedbackCount.current}>
          <p role="status" className="mch-bubble text-ink">
            {verdictLine}
            {extra !== "" ? " " : null}
            <span data-testid="wrong-pick-extra" className="mch-quip block min-h-5 text-sm leading-5 text-muted">
              {extra}
            </span>
          </p>
        </GhostSays>
      ) : null}
    </div>
  );
}

export default GuidedStepFlow;
