import { useAudio } from "@sentinel/ghost-voltage";
import { useEffect, useMemo, useReducer, useRef, useState } from "react";
import { FIXED, PROSE } from "../copy/strings";
import { bestTimeToSubmit, createAttemptReducer } from "../logic/attempt";
import type { AttemptState } from "../logic/attempt";
import type { SubmitOutcome } from "../logic/bestTimes";
import type { BuildMode, DrillEntry } from "../logic/filterDrills";
import { pendingContacts } from "../logic/rung";
import { canCheck, treeFor, viewFlow } from "../logic/stepEngine";
import { availableMethods } from "../model/methods";
import type { MethodId } from "../model/types";
import { STACK_CLASS, TARGET_CLASS } from "./layout";
import { MethodSelector } from "./MethodSelector";
import { useBestTimes, useClock, useNames } from "./providers";
import { ResultScreen } from "./ResultScreen";
import { RungPanel } from "./RungPanel";
import { SpanishTermsIndicator } from "./SpanishTerms";
import { StepFlow } from "./StepFlow";
import { labelOfLevel, openGroup } from "./stepLabels";
import { TimerDisplay } from "./TimerDisplay";

export interface DrillScreenProps {
  /** Id of the drill to run. */
  drillId: string;
  /** The filtered drill entries (the same list the picker shows). */
  entries: readonly DrillEntry[];
  buildMode: BuildMode;
  /** Leave the drill and return to the picker. */
  onBack: () => void;
  /** Start the attempt with this Method when the drill offers it. */
  initialMethod?: MethodId;
}

function BackButton({ onBack }: { onBack: () => void }) {
  return (
    <button
      type="button"
      onClick={onBack}
      className={`${TARGET_CLASS} self-start rounded border-2 border-muted px-4 py-2`}
    >
      {FIXED.backButton}
    </button>
  );
}

/**
 * One drill attempt: question, countdown, method choice, and the step flow while
 * running; the result screen once checked or expired. The wrapping Shell (and its
 * <h1>) is supplied by App.
 */
export function DrillScreen({
  drillId,
  entries,
  buildMode,
  onBack,
  initialMethod,
}: DrillScreenProps) {
  const entry = entries.find((e) => e.drill.def.id === drillId);
  if (entry === undefined) {
    return (
      <section className={STACK_CLASS}>
        <p role="alert">{PROSE.drillUnavailable}</p>
        <BackButton onBack={onBack} />
      </section>
    );
  }
  return (
    <ActiveDrill
      entry={entry}
      buildMode={buildMode}
      onBack={onBack}
      initialMethod={initialMethod}
    />
  );
}

function ActiveDrill({
  entry,
  buildMode,
  onBack,
  initialMethod,
}: {
  entry: DrillEntry;
  buildMode: BuildMode;
  onBack: () => void;
  initialMethod?: MethodId;
}) {
  const { drill, draft } = entry;
  const names = useNames();
  const clock = useClock();
  const store = useBestTimes();
  const voice = useAudio();

  const reducer = useMemo(() => createAttemptReducer(names), [names]);
  const [state, dispatch] = useReducer(
    reducer,
    undefined,
    (): AttemptState => {
      const started = reducer({ phase: "picker" }, { type: "START", drill, nowMs: clock.nowMs() });
      if (initialMethod !== undefined && availableMethods(drill).includes(initialMethod)) {
        return reducer(started, { type: "SELECT_METHOD", method: initialMethod });
      }
      return started;
    },
  );

  // Submit the best time once per checked attempt; the ref also guards a repeated effect run.
  const submittedFor = useRef<AttemptState | null>(null);
  const [submitted, setSubmitted] = useState<{
    state: AttemptState;
    outcome: SubmitOutcome;
  } | null>(null);
  useEffect(() => {
    if (submittedFor.current === state) return;
    const submission = bestTimeToSubmit(state);
    if (submission === null) return;
    submittedFor.current = state;
    const outcome = store.submit(
      submission.drillId,
      submission.method,
      submission.elapsedSeconds,
    );
    setSubmitted({ state, outcome });
  }, [state, store]);

  // Voice, when On: the question and the first group once, then each group as it opens. The ref
  // keeps the depth last spoken, so an effect that runs again says nothing.
  const spokenDepth = useRef<number | null>(null);
  const open =
    state.phase === "running"
      ? openGroup(viewFlow(treeFor(state.drill, state.method), state.picks, names))
      : undefined;
  // With no open group the key is -1 and the path-end line is said once.
  const spokenKey = open === undefined ? -1 : open.depth;
  useEffect(() => {
    if (state.phase !== "running") return;
    if (spokenDepth.current === spokenKey) return;
    const line = open === undefined ? PROSE.timedPathEnd : open.label;
    voice.say(spokenDepth.current === null ? [state.drill.question, line] : [line]);
    spokenDepth.current = spokenKey;
    // Runs when the open group's depth changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.phase, spokenKey]);

  const back = () => {
    dispatch({ type: "LEAVE" });
    onBack();
  };

  if (state.phase === "checked" || state.phase === "expired") {
    const outcome = submitted !== null && submitted.state === state ? submitted.outcome : undefined;
    return (
      <ResultScreen
        model={state.result}
        outcome={outcome}
        storageUnavailable={!store.persistent}
        context={{ drill: state.drill, method: state.method, names, picks: state.picks }}
        onTryAgain={() => dispatch({ type: "RESTART", nowMs: clock.nowMs() })}
        onBack={back}
      />
    );
  }

  if (state.phase !== "running") {
    // After LEAVE the parent switches screens; render nothing meanwhile.
    return null;
  }

  const tree = treeFor(state.drill, state.method);
  const view = viewFlow(tree, state.picks, names);
  const checkable = canCheck(tree, state.picks);
  const showDraft = buildMode !== "production" && draft;
  // No group waits for a pick: a full path or a dead end. The line says nothing about which.
  const pathDone = checkable && open === undefined;

  return (
    <section className={STACK_CLASS} aria-label={drill.def.label}>
      <SpanishTermsIndicator />
      {showDraft ? <p>{FIXED.draftBadge}</p> : null}
      <p className="text-lg">{state.drill.question}</p>
      <TimerDisplay
        key={state.startedAtMs}
        startedAtMs={state.startedAtMs}
        active
        onTick={(nowMs) => dispatch({ type: "TICK", nowMs })}
      />
      <MethodSelector
        available={availableMethods(state.drill)}
        selected={state.method}
        onSelect={(method) => dispatch({ type: "SELECT_METHOD", method })}
      />
      <StepFlow
        view={view}
        onPick={(depth, value) => dispatch({ type: "PICK", depth, value })}
      />
      <RungPanel
        contacts={pendingContacts(
          view,
          "timed",
          (click) => labelOfLevel(click.level),
          (click) => click.options.find((o) => o.selected)?.text,
        )}
        lit={false}
        mode="pending"
      />
      {pathDone ? <p className="text-ink">{PROSE.timedPathEnd}</p> : null}
      <button
        type="button"
        disabled={!checkable}
        onClick={() => dispatch({ type: "CHECK", nowMs: clock.nowMs() })}
        className={`${TARGET_CLASS} self-start rounded bg-primary px-4 py-2 font-label font-semibold text-night disabled:cursor-not-allowed disabled:opacity-60${pathDone ? " mch-check-ready" : ""}`}
      >
        {FIXED.checkButton}
      </button>
      <BackButton onBack={back} />
    </section>
  );
}

export default DrillScreen;
