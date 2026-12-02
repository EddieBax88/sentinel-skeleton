import { useAudio, type GhostMood } from "@sentinel/ghost-voltage";
import { useEffect, useMemo, useReducer, useRef, useState } from "react";
import { ANNOUNCE, FIXED, PROSE } from "../copy/strings";
import { createGuidedReducer, viewGuided } from "../logic/guided";
import { RUN_AIM_MS, after, nextRightPick, waitAfter } from "../logic/ghostRun";
import { wrongPickLine } from "../logic/wrongPickLine";
import { pendingContacts } from "../logic/rung";
import type { GuidedState } from "../logic/guided";
import type { BuildMode, DrillEntry } from "../logic/filterDrills";
import { availableMethods, defaultMethod } from "../model/methods";
import type { MethodId } from "../model/types";
import { GuidedEndScreen } from "./GuidedEndScreen";
import { GuidedStepFlow } from "./GuidedStepFlow";
import { GAP_CLASS, STACK_CLASS, TARGET_CLASS } from "./layout";
import { useLights } from "./lights";
import { MethodSelector } from "./MethodSelector";
import { useAnnouncer, useClock, useNames } from "./providers";
import { RungPanel } from "./RungPanel";
import { SpanishTermsIndicator } from "./SpanishTerms";
import { labelOfLevel, openGroup, tipOfOpenGroup } from "./stepLabels";

export interface GuidedScreenProps {
  /** Id of the drill to run. */
  drillId: string;
  /** The filtered drill entries (the same list the picker shows). */
  entries: readonly DrillEntry[];
  buildMode: BuildMode;
  /** Leave the drill and return to the picker. */
  onBack: () => void;
  /** Run the same drill Timed, with the Method in use at the end of the Guided run. */
  onRunTimed: (method: MethodId) => void;
  /** Reports the run's phase whenever it changes (App uses it to title the Shell). */
  onPhaseChange?: (phase: GuidedState["phase"]) => void;
  /**
   * Start Ghost Voltage's run as the screen opens: the first screen's "Watch Ghost run it"
   * (founder change of Dec 1, 2026).
   */
  watch?: boolean;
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
 * One Guided run: Draft rule, question, method choice, and the step flow with an
 * immediate verdict after each pick; the full-path screen once the user asks for it.
 * No countdown, no Check button, and no best times. The wrapping Shell (and its <h1>)
 * is supplied by App.
 */
export function GuidedScreen({
  drillId,
  entries,
  buildMode,
  onBack,
  onRunTimed,
  onPhaseChange,
  watch,
}: GuidedScreenProps) {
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
    <ActiveGuided
      entry={entry}
      buildMode={buildMode}
      onBack={onBack}
      onRunTimed={onRunTimed}
      onPhaseChange={onPhaseChange}
      watch={watch === true}
    />
  );
}

/** Whether Ghost Voltage's run is off, working the drill, or done with the path lit. */
type RunPhase = "off" | "running" | "done";

/** A line for Ghost Voltage's bubble in place of the verdict line; the key makes a new line bob once. */
interface Note {
  readonly text: string;
  readonly mood: GhostMood;
  readonly key: number;
}

function ActiveGuided({
  entry,
  buildMode,
  onBack,
  onRunTimed,
  onPhaseChange,
  watch,
}: {
  watch: boolean;
  entry: DrillEntry;
  buildMode: BuildMode;
  onBack: () => void;
  onRunTimed: (method: MethodId) => void;
  onPhaseChange?: (phase: GuidedState["phase"]) => void;
}) {
  const { drill, draft } = entry;
  const names = useNames();
  const announce = useAnnouncer();
  const audio = useAudio();
  const { play } = audio;
  const voice = audio;
  const lights = useLights();
  const clock = useClock();
  const speaking = audio.on && audio.canSpeak;
  const sectionRef = useRef<HTMLElement | null>(null);

  const reducer = useMemo(() => createGuidedReducer(), []);
  const [state, dispatch] = useReducer(
    reducer,
    undefined,
    (): GuidedState => reducer({ phase: "idle" }, { type: "START", drill }),
  );

  const feedback = state.phase === "guiding" ? state.feedback : undefined;
  const pathEnded = state.phase === "guiding" && viewGuided(state, names).pathEnded;
  const fullPathRef = useRef<HTMLButtonElement | null>(null);

  // The run: its phase, the Option it is about to pick, the line its bubble shows in place of the
  // verdict line, and the lines it said last, so each wait lasts until they are read.
  const [run, setRun] = useState<RunPhase>(watch ? "running" : "off");
  const [aim, setAim] = useState<{ depth: number; value: string } | null>(null);
  const [note, setNote] = useState<Note | null>(null);
  const noteCount = useRef(0);
  const lastLines = useRef<readonly string[]>([]);
  const [restarts, setRestarts] = useState(0);
  function showNote(text: string, mood: GhostMood) {
    noteCount.current += 1;
    setNote({ text, mood, key: noteCount.current });
  }

  useEffect(() => {
    onPhaseChange?.(state.phase);
    // Report only when the phase changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.phase]);

  // Read the question and the first group aloud once, when Audio is On. When the screen opens with
  // Ghost Voltage's run, its start line comes first and its bubble shows that line.
  useEffect(() => {
    if (state.phase !== "guiding") return;
    const open = openGroup(viewGuided(state, names).flow);
    const lines = open === undefined ? [drill.question] : [drill.question, open.label];
    if (watch) {
      const said = [PROSE.ghostRunStart, ...lines];
      lastLines.current = said;
      showNote(PROSE.ghostRunStart, "happy");
      announce(PROSE.ghostRunStart);
      voice.say(said);
      return;
    }
    voice.say(lines);
    // Runs once on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The page is dark while a path is open, and dark again when Back leaves. "Show the full path"
  // keeps this screen mounted, so the page stays lit into the end screen.
  useEffect(() => {
    if (state.phase === "guiding" && !pathEnded) lights.set(false);
  }, [state.phase, pathEnded, lights]);
  useEffect(() => () => lights.set(false), [lights]);

  // Post the verdict of the newest pick. Each pick makes a new feedback object.
  useEffect(() => {
    if (feedback === undefined || state.phase !== "guiding") return;
    const next = viewGuided(state, names);
    const correct = feedback.kind === "correct";
    const last = correct && next.pathEnded;
    announce(
      last
        ? ANNOUNCE.guidedLast(feedback.why)
        : ANNOUNCE.guided(feedback.kind, correct ? feedback.why : undefined),
    );
    // A right pick closes its contact with a relay click; a wrong pick gets the drop.
    // The tone comes after the last relay click, so it is played here and not by the rung.
    play(correct ? "relay" : "drop");
    if (last) play("tone");
    if (correct) {
      const open = openGroup(next.flow);
      const said = [
        PROSE.spokenRight,
        feedback.why ?? "",
        next.pathEnded ? PROSE.guidedPathComplete : (open?.label ?? ""),
      ];
      lastLines.current = said;
      voice.say(said);
    } else {
      voice.say([PROSE.spokenWrong, wrongPickLine(feedback)]);
    }
    // Announce once per feedback object.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [feedback]);

  // Ghost Voltage's run: wait until the last line is read, mark the next right Option with the
  // still ring, then pick it the way a click does. The injected clock counts every wait, and each
  // wait is cancelled when the run stops, the drill changes, or the screen goes away.
  useEffect(() => {
    if (run !== "running" || state.phase !== "guiding") return undefined;
    if (pathEnded) {
      setRun("done");
      return undefined;
    }
    if (aim === null) {
      const { drill: runDrill, method, picks } = state;
      return after(clock, waitAfter(lastLines.current, speaking), () => {
        const value = nextRightPick(runDrill, method, picks);
        if (value === undefined) setRun("off");
        else setAim({ depth: picks.length, value });
      });
    }
    return after(clock, RUN_AIM_MS, () => {
      setAim(null);
      setNote(null);
      dispatch({ type: "PICK", depth: aim.depth, value: aim.value });
    });
  }, [run, aim, state, pathEnded, speaking, clock]);

  // The hand-back: once the path is lit and its last line is read, Ghost Voltage says it is the
  // learner's turn.
  useEffect(() => {
    if (run !== "done") return undefined;
    return after(clock, waitAfter(lastLines.current, speaking), () => {
      lastLines.current = [PROSE.ghostRunEnd];
      showNote(PROSE.ghostRunEnd, "proud");
      announce(PROSE.ghostRunEnd);
      voice.say(PROSE.ghostRunEnd);
    });
    // Starts once when the run is done.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run]);

  // After "Your turn" starts the drill over, focus goes to the first step heading.
  useEffect(() => {
    if (restarts > 0) sectionRef.current?.querySelector<HTMLElement>("h2")?.focus();
  }, [restarts]);

  // When the path has ended, the full-path button takes focus.
  useEffect(() => {
    if (pathEnded) fullPathRef.current?.focus();
  }, [pathEnded]);

  const back = () => {
    dispatch({ type: "LEAVE" });
    onBack();
  };

  if (state.phase === "finished") {
    return (
      <GuidedEndScreen
        drill={state.drill}
        method={state.method}
        picks={state.picks}
        onRunTimed={() => onRunTimed(state.method)}
        onBack={back}
      />
    );
  }

  if (state.phase !== "guiding") {
    // After LEAVE the parent switches screens; render nothing meanwhile.
    return null;
  }

  const view = viewGuided(state, names);
  const showDraft = buildMode !== "production" && draft;
  const tip = tipOfOpenGroup(view.flow);

  // The run stops where it is.
  const stopRun = () => {
    setRun("off");
    setAim(null);
    setNote(null);
  };
  // "Watch Ghost run it": the start line and the open group's label are said, then the run waits.
  const startRun = () => {
    const open = openGroup(view.flow);
    const said = [PROSE.ghostRunStart, open?.label ?? ""];
    lastLines.current = said;
    setAim(null);
    showNote(PROSE.ghostRunStart, "happy");
    announce(PROSE.ghostRunStart);
    voice.say(said);
    setRun("running");
  };
  // "Your turn": the same drill starts over for the learner, with the Method the run used.
  const yourTurn = () => {
    const method = state.method;
    stopRun();
    dispatch({ type: "START", drill });
    if (method !== defaultMethod(drill)) dispatch({ type: "SELECT_METHOD", method });
    voice.say([drill.question, FIXED.stepKeyword]);
    setRestarts((n) => n + 1);
  };
  // "Where do I look?": the tip for the open group goes to the bubble, the live region, and the voice.
  const whereLook = () => {
    if (tip === undefined) return;
    showNote(tip, "idle");
    announce(tip);
    voice.say(tip);
  };
  // A pick by the learner stops the run where it is.
  const learnerPick = (depth: number, value: string) => {
    if (run !== "off") stopRun();
    else setNote(null);
    dispatch({ type: "PICK", depth, value });
  };
  const chooseMethod = (method: MethodId) => {
    if (method !== state.method) stopRun();
    dispatch({ type: "SELECT_METHOD", method });
  };
  const runButton =
    run === "running"
      ? { text: FIXED.letMeTryButton, act: stopRun }
      : run === "done"
        ? { text: FIXED.yourTurnButton, act: yourTurn }
        : view.pathEnded
          ? null
          : { text: FIXED.watchGhostButton, act: startRun };
  const showWhereLook = run !== "running" && tip !== undefined;
  // Before the first pick the bubble shows the tip for the open group.
  const bubbleNote: Note | undefined =
    note ??
    (view.feedback === undefined && tip !== undefined
      ? { text: tip, mood: "idle", key: 0 }
      : undefined);

  return (
    <section ref={sectionRef} className={STACK_CLASS} aria-label={drill.def.label}>
      <SpanishTermsIndicator />
      {showDraft ? <p>{FIXED.draftBadge}</p> : null}
      <p className="text-lg">{state.drill.question}</p>
      <MethodSelector
        available={availableMethods(state.drill)}
        selected={state.method}
        onSelect={chooseMethod}
      />
      <GuidedStepFlow
        view={view}
        onPick={learnerPick}
        note={bubbleNote}
        aim={aim ?? undefined}
      />
      {runButton !== null || showWhereLook ? (
        <div className={`mch-run flex flex-row flex-wrap ${GAP_CLASS}`}>
          {runButton !== null ? (
            <button
              type="button"
              data-run={run}
              onClick={runButton.act}
              className={`${TARGET_CLASS} rounded border-2 border-muted px-4 py-2`}
            >
              {runButton.text}
            </button>
          ) : null}
          {showWhereLook ? (
            <button
              type="button"
              onClick={whereLook}
              className={`${TARGET_CLASS} rounded border-2 border-muted px-4 py-2`}
            >
              {FIXED.whereLookButton}
            </button>
          ) : null}
        </div>
      ) : null}
      <RungPanel
        contacts={pendingContacts(
          view.flow,
          "guided",
          (click) => labelOfLevel(click.level),
          (click) => click.options.find((o) => o.selected)?.text,
        )}
        lit={view.pathEnded}
        mode="pending"
        bookMap
        onEnergize={() => lights.set(true)}
      />
      {view.pathEnded ? (
        <button
          type="button"
          ref={fullPathRef}
          onClick={() => dispatch({ type: "FINISH" })}
          className={`${TARGET_CLASS} self-start rounded bg-primary px-4 py-2 font-label font-semibold text-night`}
        >
          {FIXED.showFullPathButton}
        </button>
      ) : null}
      <BackButton onBack={back} />
    </section>
  );
}

export default GuidedScreen;
