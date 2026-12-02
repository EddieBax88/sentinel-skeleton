import { GhostSays, useAudio, type GhostMood } from "@sentinel/ghost-voltage";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { FormEvent } from "react";
import { FIXED, PROSE } from "../copy/strings";
import { buildOptions } from "../logic/options";
import type { Pools } from "../logic/options";
import { minimumAnswer } from "../logic/minimumAnswer";
import { STAGE_NAMES, STAGE_ORDER, stageSize } from "../logic/stageEngine";
import type { Feedback, StageId, StepContext, StepEvent, StepState } from "../logic/stageEngine";
import { trailFor, trailRows } from "../logic/trailSets";
import { wrongPickLine } from "../logic/wrongPickLine";
import { useAnnouncer } from "./providers";
import { GAP_CLASS, TARGET_CLASS } from "./layout";

// Copy local to this component. The task did not list these for src/copy/strings.ts,
// so they are kept here for the orchestrator to move if wanted.
const COPY = {
  correct: "Correct.",
  check: "Check",
  numberLabel: "Your number",
  progressLabel: "Stages",
  accepted: "accepted",
  open: "open",
  notYet: "not yet open",
  keywordName: "Keyword",
  noOptions: "No options are available for this pick.",
} as const;

export interface StepStageProps {
  state: StepState;
  ctx: StepContext;
  /** Pools built with `buildPools` for the current Data_Set. */
  pools: Pools;
  dispatch: (event: StepEvent) => void;
  /** Label for a choice in "Look up the value", so no Data_Set key is shown. */
  lookUpLabel: (group: string, key: string) => string;
  /** The Preset's count inputs, shown in Do the math (founder change of Dec 1, 2026, item 16). */
  mathInputs?: readonly { readonly label: string; readonly value: string }[];
  /** The accessible name of that list: the Preset label. */
  mathInputsLabel?: string;
  /**
   * Focus the heading of the first Stage when the screen opens. Default true. A page opened by a
   * link turns it off, so the page loads at the top with no ring on the heading. Later Stages
   * always take focus.
   */
  focusFirst?: boolean;
  /**
   * The judge demo's ring, typed number, and the run line for the bubble. While set, per-pick speech is
   * off and the number box is read-only. A run line in the bubble replaces the Stage text until it is
   * finished.
   */
  demo?: { aim: { pickId: string; value: string } | null; typed: string | null; line?: string | null };
}

type PickView = {
  pickId: string;
  prompt: string;
  correct: string;
  pool: ReturnType<Pools["keyword"]>;
  labelOf: (value: string) => string;
};

const levelName = (level: string): string => level.charAt(0).toUpperCase() + level.slice(1);

/** First key the calculator used for one used-key output (exact entry, else `<output>:<key>`). */
function correctUsedKey(ctx: StepContext, output: string): string {
  const used = ctx.result.usedKeys;
  const exact = used[output];
  if (exact !== undefined) return exact;
  const hit = Object.keys(used).find((k) => k.startsWith(`${output}:`));
  return hit === undefined ? "" : (used[hit] as string);
}

/** Describes the open pick of a pick-style Stage, or null for Do the math. */
function currentPick(
  state: StepState,
  ctx: StepContext,
  pools: Pools,
  lookUpLabelOf: (group: string, key: string) => string,
): PickView | null {
  const i = state.within.length;
  const same = (v: string) => v;
  switch (state.stage) {
    case "findRule": {
      const row = trailRows(trailFor(ctx.trails, state.method))[i];
      if (row === undefined) return null;
      if (row.kind === "keyword") {
        return { pickId: "keyword", prompt: COPY.keywordName, correct: row.answer, pool: pools.keyword(state.method), labelOf: same };
      }
      return {
        pickId: row.level,
        prompt: levelName(row.level),
        correct: row.answer,
        pool: pools.step(row.level),
        labelOf: same,
      };
    }
    case "lookUp": {
      const item = ctx.stages.lookUp[i];
      if (item === undefined) return null;
      return {
        pickId: item.id,
        prompt: item.prompt,
        correct: correctUsedKey(ctx, item.usedKeyOutput),
        pool: pools.lookUp(item.group),
        labelOf: (v) => lookUpLabelOf(item.group, v),
      };
    }
    case "pickSize": {
      const item = ctx.stages.pickSize[i];
      if (item === undefined) return null;
      const cands = ctx.result.candidates[item.candidatesOutput] ?? [];
      const best = minimumAnswer(cands, item.direction);
      const labels = new Map(cands.map((c) => [c.key, c.label] as const));
      return {
        pickId: item.id,
        prompt: item.prompt,
        correct: best?.key ?? "",
        pool: pools.pickSize(cands),
        labelOf: (v) => labels.get(v) ?? v,
      };
    }
    default:
      return null;
  }
}

function feedbackText(f: Feedback): string | null {
  switch (f.kind) {
    case "none":
      return null;
    case "correct":
      return f.why !== undefined && f.why.length > 0 ? `${COPY.correct} ${f.why}` : COPY.correct;
    default:
      return f.message;
  }
}

/** Content of the open Stage: heading, options or number input, verdict text, and progress. */
export function StepStage({ state, ctx, pools, dispatch, lookUpLabel, mathInputs = [], mathInputsLabel, focusFirst = true, demo }: StepStageProps) {
  const announce = useAnnouncer();
  const { say } = useAudio();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const headingId = useId();
  const precisionId = useId();
  const errorId = useId();
  const [text, setText] = useState("");
  const stage = state.stage;

  // Focus the Stage heading when a Stage opens (immediately, well inside 100 ms).
  // The page never jumps for it: the focus call does not scroll (changed Dec 2026).
  const firstStage = useRef(stage);
  useEffect(() => {
    if (!focusFirst && stage === firstStage.current) return;
    headingRef.current?.focus({ preventScroll: true });
    // focusFirst is read only for the first Stage.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage]);

  // Clear the typed number when the open Stage changes.
  useEffect(() => {
    setText("");
  }, [stage]);

  // Announce each judged pick through the app's one polite live region.
  const message = feedbackText(state.feedback);
  // Only a wrong pick gets the short playful line. The same feedback object keeps the same line.
  const extra = state.feedback.kind === "wrong" ? wrongPickLine(state.feedback) : "";
  const spoken = message !== null && extra !== "" ? `${message} ${extra}` : message;
  useEffect(() => {
    if (spoken !== null) announce(spoken);
    // Ghost Voltage says a short line while Audio is On. An unreadable number says nothing.
    // When a Stage is finished, Ghost Voltage also says the founder's why line that the bubble shows
    // (founder change of Dec 1, 2026); the last one is left to the end screen, whose own line would cut it off.
    // The judge demo says only its own lines.
    if (demo !== undefined) return;
    if (state.feedback.kind === "correct") say(state.stage === "done" || message === null ? COPY.correct : message);
    else if (state.feedback.kind === "wrong" && message !== null) say(message);
    // Feedback is a new object per judged pick, so a repeated message announces again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.feedback]);

  const mood: GhostMood =
    state.feedback.kind === "correct" ? "happy" : state.feedback.kind === "wrong" ? "sass" : "idle";
  // A new number for each new feedback object, so the ghost bobs once for each judged pick.
  const seen = useRef(new WeakMap<object, number>());
  const counter = useRef(0);
  let line = seen.current.get(state.feedback);
  if (line === undefined) {
    counter.current += 1;
    line = counter.current;
    seen.current.set(state.feedback, line);
  }

  const pick = useMemo(() => currentPick(state, ctx, pools, lookUpLabel), [state, ctx, pools, lookUpLabel]);
  const options = useMemo(() => {
    if (pick === null) return null;
    const seed = `${state.calcId}|${state.presetKey}|${state.method}|${pick.pickId}`;
    return buildOptions(pick.correct, pick.pool, seed);
  }, [pick, state.calcId, state.presetKey, state.method]);

  if (stage === "done") return null;

  const visibleStages = STAGE_ORDER.filter((id) => stageSize(id, state, ctx) > 0);
  const currentIndex = STAGE_ORDER.indexOf(stage);
  const stageStatus = (id: StageId): "accepted" | "open" | "notYet" =>
    state.accepted[id] !== undefined ? "accepted" : id === stage ? "open" : "notYet";

  const isDoMath = stage === "doMath";
  const rejected = state.feedback.kind === "rejected";

  function submit(e: FormEvent) {
    e.preventDefault();
    dispatch({ type: "submitNumber", text });
  }

  const verdictClass = state.feedback.kind === "correct" ? "text-ink" : "font-semibold text-ink";

  return (
    <section aria-labelledby={headingId} className="dcc-stage flex flex-col gap-4">
      <nav aria-label={COPY.progressLabel}>
        <ol className={`dcc-chips flex flex-wrap ${GAP_CLASS}`}>
          {visibleStages.map((id) => {
            const status = stageStatus(id);
            const marker = status === "accepted" ? "\u2713" : status === "open" ? "\u25B6" : "\u25CB";
            return (
              <li
                key={id}
                data-testid="stage-progress"
                data-status={status}
                aria-current={status === "open" ? "step" : undefined}
                className={`flex items-center gap-1 rounded-md border-2 px-2 py-1 text-ink ${
                  status === "open" ? "border-ink" : "border-muted"
                }`}
              >
                <span aria-hidden="true" data-testid="stage-marker">
                  {marker}
                </span>
                <span>{STAGE_NAMES[id]}</span>
                <span className="sr-only">{`, ${COPY[status]}`}</span>
              </li>
            );
          })}
        </ol>
      </nav>

      <h2
        id={headingId}
        ref={headingRef}
        tabIndex={-1}
        data-stage-index={currentIndex}
        className="text-xl font-semibold text-ink focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        {STAGE_NAMES[stage]}
      </h2>

      <GhostSays name={FIXED.ghostName} mood={mood} line={line} className="dcc-say">
        {demo?.line ? (
          <p data-testid="step-ghost-run-line" className="dcc-bubble text-ink">
            {demo.line}
          </p>
        ) : message !== null ? (
          <p data-testid="stage-verdict" data-kind={state.feedback.kind} className={`dcc-bubble ${verdictClass}`}>
            {message}
            {extra !== "" ? " " : null}
            <span data-testid="wrong-pick-extra" className="block min-h-5 text-sm leading-5 font-normal text-muted">
              {extra}
            </span>
          </p>
        ) : (
          <p className="dcc-bubble text-ink" data-testid="step-ghost-intro">
            {PROSE.ghostIntro}
          </p>
        )}
      </GhostSays>

      {isDoMath ? (
        <form onSubmit={submit} className="flex flex-col gap-2" noValidate>
          {mathInputs.length > 0 ? (
            <ul
              data-testid="math-inputs"
              aria-label={mathInputsLabel}
              className="flex flex-col gap-1 self-start rounded-md border-2 border-edge bg-glass px-4 py-3 text-ink"
            >
              {mathInputs.map((item) => (
                <li key={item.label} className="flex justify-between gap-6">
                  <span>{item.label}</span>
                  <span className="font-mono font-semibold">{item.value}</span>
                </li>
              ))}
            </ul>
          ) : null}
          <label htmlFor={`${headingId}-number`} className="font-semibold text-ink">
            {ctx.stages.doMath.targetLabel}
          </label>
          <p id={precisionId} data-testid="precision-words" className="text-sm text-muted">
            {ctx.stages.doMath.precision.words}
          </p>
          <input
            id={`${headingId}-number`}
            type="text"
            inputMode="decimal"
            autoComplete="off"
            aria-describedby={rejected ? `${precisionId} ${errorId}` : precisionId}
            aria-invalid={rejected ? true : undefined}
            value={demo?.typed ?? text}
            readOnly={demo !== undefined}
            onChange={(e) => setText(e.target.value)}
            className={`${TARGET_CLASS} rounded-md border-2 border-muted bg-panel px-3 text-ink focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary`}
          />
          {rejected ? (
            <p id={errorId} data-testid="number-error" className="font-semibold text-ink">
              {state.feedback.kind === "rejected" ? state.feedback.message : ""}
            </p>
          ) : null}
          <button
            type="submit"
            className={`${TARGET_CLASS} self-start rounded-md border-2 border-primary bg-panel px-4 font-semibold text-ink focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary`}
          >
            {COPY.check}
          </button>
        </form>
      ) : pick !== null && options !== null ? (
        <div role="group" aria-labelledby={`${headingId}-prompt`} className="flex flex-col gap-2">
          <p id={`${headingId}-prompt`} className="font-semibold text-ink">
            {pick.prompt}
          </p>
          {options.values.length === 0 ? (
            <p className="text-muted">{COPY.noOptions}</p>
          ) : (
            <ul className="dcc-options flex flex-col gap-2">
              {options.values.map((value) => (
                <li key={value}>
                  <button
                    type="button"
                    data-ghost-aim={demo?.aim?.pickId === pick.pickId && demo.aim.value === value ? "" : undefined}
                    onClick={() => dispatch({ type: "pick", pickId: pick.pickId, value })}
                    className={`${TARGET_CLASS} w-full rounded-md border-2 border-muted bg-panel px-4 py-2 text-left font-semibold text-ink focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary`}
                  >
                    {pick.labelOf(value)}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}
    </section>
  );
}

export default StepStage;
