import { useAudio, type GhostMood } from "@sentinel/ghost-voltage";
import { useEffect, useMemo, useReducer, useRef, useState } from "react";
import { ANNOUNCE, FIXED, PROSE } from "../copy/strings";
import { createGuidedReducer, viewGuided } from "../logic/guided";
import { RUN_AIM_MS, RUN_BEAT_MS, RUN_JOBS_QUIET_MS, RUN_LINE_QUIET_MS, RUN_QUIET_MS, after, frameShift, isLastRightPick, lineDone, lineOwners, nextRightPick, nextWrongPick, rightPath, until, RUN_THEME_STEP_MS, themeTour } from "../logic/ghostRun";
import { wrongPickLine } from "../logic/wrongPickLine";
import { parseTheme } from "@sentinel/skeleton-core";
import { useThemeControl } from "@sentinel/trail-rung";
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
import { SpanishTermsIndicator, useSpanishTerms } from "./SpanishTerms";
import { useReducedMotion } from "./useReducedMotion";
import { labelOfLevel, openGroup, tipOfOpenGroup } from "./stepLabels";

export interface GuidedScreenProps {
  /** Id of the drill to run. */
  drillId: string;
  /** The filtered drill entries (the same list the picker shows). */
  entries: readonly DrillEntry[];
  buildMode: BuildMode;
  /** Leave the drill and return to the picker. */
  onBack: () => void;
  /** Open the next listed drill, Guided. Left out, there is no Next Drill button (one drill listed). */
  onNext?: () => void;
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
  onNext,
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
      onNext={onNext}
      onPhaseChange={onPhaseChange}
      watch={watch === true}
    />
  );
}

/** Whether Ghost Voltage's run is off, working the drill, or done with the path lit. */
type RunPhase = "off" | "running" | "done";

/**
 * Where the presenter run is: the start line and the jobs line (no pick), the four lines that
 * explain the Keyword, Index and Section clicks, the Spanish Book Terms line, the theme line, the
 * second-method line (no pick), the middle line with a wrong pick on purpose, or the way back to
 * the right pick.
 */
type RunBeat =
  | "start"
  | "jobs"
  | "method"
  | "keyword"
  | "index"
  | "section"
  | "spanish"
  | "themes"
  | "second"
  | "mid"
  | "back";

/** The line each explaining beat says, and the beat that follows it. */
const EXPLAIN_LINES = {
  method: PROSE.ghostRunMethod,
  keyword: PROSE.ghostRunKeyword,
  index: PROSE.ghostRunIndex,
  section: PROSE.ghostRunSection,
} as const;
const AFTER_BEAT = { method: "keyword", keyword: "index", index: "section", section: "spanish" } as const;

/** The Option the run is about to pick: a wrong one on purpose, or the last right one, which waits for the line. */
interface Aim {
  readonly depth: number;
  readonly value: string;
  readonly wrong: boolean;
  /** The pick is made only once the line Ghost Voltage is saying is finished. */
  readonly last: boolean;
}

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
  onNext,
  onPhaseChange,
  watch,
}: {
  watch: boolean;
  entry: DrillEntry;
  buildMode: BuildMode;
  onBack: () => void;
  onRunTimed: (method: MethodId) => void;
  onNext?: (() => void) | undefined;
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
  const reducedMotion = useReducedMotion();

  const reducer = useMemo(() => createGuidedReducer(), []);
  const [state, dispatch] = useReducer(
    reducer,
    undefined,
    (): GuidedState => reducer({ phase: "idle" }, { type: "START", drill }),
  );

  const feedback = state.phase === "guiding" ? state.feedback : undefined;
  const pathEnded = state.phase === "guiding" && viewGuided(state, names).pathEnded;
  const fullPathRef = useRef<HTMLButtonElement | null>(null);

  // The run: its phase, the Option it is about to pick, and the line its bubble shows in place of the
  // verdict line.
  const [run, setRun] = useState<RunPhase>(watch ? "running" : "off");
  const [aim, setAim] = useState<Aim | null>(null);
  const [aimReady, setAimReady] = useState(false);
  const [note, setNote] = useState<Note | null>(null);
  const noteCount = useRef(0);
  const [restarts, setRestarts] = useState(0);
  function showNote(text: string, mood: GhostMood) {
    noteCount.current += 1;
    setNote({ text, mood, key: noteCount.current });
  }

  // The presenter run (founder change of Dec 1, 2026, job W2): where the run is in its three lines,
  // the line Ghost Voltage is saying and when it began, and whether that line is finished.
  const [beat, setBeat] = useState<RunBeat>("start");
  const [lineKey, setLineKey] = useState(0);
  const [lineFinished, setLineFinished] = useState(false);
  const line = useRef<{ text: string; at: number; quietMs: number } | null>(null);
  // The number of picks the open drill had when the run began.
  const runBase = useRef(0);
  // The judge demo's live tour: Spanish Book Terms on, then the three themes. Both are shown without
  // saving, and put back to what the page had when the run stops, finishes, or the screen goes away.
  const themeControl = useThemeControl();
  const spanish = useSpanishTerms();
  const saved = useRef<{ theme: string; spanish: boolean } | null>(null);
  const cancelThemes = useRef<(() => void) | null>(null);
  const [themesDone, setThemesDone] = useState(false);
  const controls = useRef({ themeControl, spanish });
  controls.current = { themeControl, spanish };
  function rememberPage() {
    if (saved.current === null) {
      saved.current = { theme: controls.current.themeControl.theme, spanish: controls.current.spanish.on };
    }
  }
  function putPageBack() {
    cancelThemes.current?.();
    cancelThemes.current = null;
    const was = saved.current;
    saved.current = null;
    if (was === null) return;
    controls.current.themeControl.previewTheme(was.theme);
    controls.current.spanish.preview(was.spanish);
  }
  function startThemeTour() {
    rememberPage();
    setThemesDone(false);
    const steps = themeTour(parseTheme(controls.current.themeControl.theme));
    let index = 0;
    const cancelStep: { current: (() => void) | null } = { current: null };
    const advance = () => {
      controls.current.themeControl.previewTheme(steps[index] as string);
      index += 1;
      if (index < steps.length) cancelStep.current = after(clock, RUN_THEME_STEP_MS, advance);
      else cancelStep.current = after(clock, RUN_THEME_STEP_MS, () => setThemesDone(true));
    };
    cancelThemes.current = () => cancelStep.current?.();
    advance();
  }
  // Once the run is no longer running (done, stopped, or off for any reason) the page goes back to
  // the viewer's own theme and Spanish Book Terms choice, and the tour's timers stop.
  useEffect(() => {
    if (run !== "running") putPageBack();
    // putPageBack reads refs only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run]);
  // Leaving the screen puts the page back at once.
  useEffect(
    () => () => {
      putPageBack();
    },
    // putPageBack reads refs only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  const speakingRef = useRef(speaking);
  speakingRef.current = speaking;
  const busyRef = useRef(audio.busy);
  busyRef.current = audio.busy;
  function sayLine(text: string, mood: GhostMood, quietMs: number = RUN_QUIET_MS) {
    showNote(text, mood);
    announce(text);
    voice.say(text);
    line.current = { text, at: clock.nowMs(), quietMs };
    setLineFinished(false);
    setLineKey((k) => k + 1);
  }

  useEffect(() => {
    onPhaseChange?.(state.phase);
    // Report only when the phase changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.phase]);

  // Read the question and the first group aloud once, when Audio is On. When the screen opens with
  // Ghost Voltage's run, only its start line is said and its bubble shows that line.
  useEffect(() => {
    if (state.phase !== "guiding") return;
    const open = openGroup(viewGuided(state, names).flow);
    const lines = open === undefined ? [drill.question] : [drill.question, open.label];
    if (watch) {
      sayLine(PROSE.ghostRunStart, "happy");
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
    // While the run runs, its picks are silent: Ghost Voltage says only its three lines.
    if (run !== "off") return;
    if (correct) {
      const open = openGroup(next.flow);
      const said = [
        PROSE.spokenRight,
        feedback.why ?? "",
        next.pathEnded ? PROSE.guidedPathComplete : (open?.label ?? ""),
      ];
      voice.say(said);
    } else {
      voice.say([PROSE.spokenWrong, wrongPickLine(feedback)]);
    }
    // Announce once per feedback object.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [feedback]);

  // Any click or key press from the viewer stops the run where it is, and puts the page back.
  const stopRunRef = useRef<(quiet: boolean) => void>(() => {});
  useEffect(() => {
    if (run !== "running") return undefined;
    // The run's own button handles its own click (a stop here would swap its label under the click).
    const halt = (event: Event) => {
      const target = event.target;
      if (target instanceof Element && target.closest("button[data-run]") !== null) return;
      stopRunRef.current(true);
    };
    document.addEventListener("pointerdown", halt, true);
    document.addEventListener("keydown", halt, true);
    return () => {
      document.removeEventListener("pointerdown", halt, true);
      document.removeEventListener("keydown", halt, true);
    };
  }, [run]);

  // The line watcher.
  useEffect(() => {
    if (run !== "running" || line.current === null) return undefined;
    const current = line.current;
    return until(
      clock,
      () => lineDone(current.text, clock.nowMs() - current.at, speakingRef.current, busyRef.current(), current.quietMs),
      () => setLineFinished(true),
    );
  }, [run, lineKey, clock]);

  // The run's next move. The picks follow the talk (Commit 6): no pick while the start line and the
  // jobs line are said; the method line is said while the ring marks the Keyword option, and each
  // pick of the Keyword, Index and Section clicks is made when the line before it is finished, its
  // own line starting as its contact closes. Then the Spanish line, the theme line, the
  // second-method line, the middle line with a wrong pick on purpose, and the last right pick.
  const lastNext =
    run === "running" && state.phase === "guiding" && isLastRightPick(state.drill, state.method, state.picks);
  useEffect(() => {
    if (run !== "running" || state.phase !== "guiding") return undefined;
    if (pathEnded) {
      setRun("done");
      return undefined;
    }
    if (aim !== null) return undefined;
    const { drill: runDrill, method, picks } = state;
    const right = nextRightPick(runDrill, method, picks);
    if (right === undefined) {
      setRun("off");
      return undefined;
    }
    const depth = picks.length;
    // Says an explaining line; the quiet time is at least RUN_LINE_QUIET_MS.
    const begin = (next: RunBeat, text: string) => {
      setBeat(next);
      sayLine(text, "happy", RUN_LINE_QUIET_MS);
    };
    // Aims the next right pick; it is made once the line being said is finished.
    const aimNext = () => setAim({ depth, value: right, wrong: false, last: true });
    if (beat === "start") {
      if (!lineFinished) return undefined;
      setBeat("jobs");
      sayLine(PROSE.ghostRunJobs, "happy", RUN_JOBS_QUIET_MS);
      return undefined;
    }
    if (beat === "jobs") {
      if (!lineFinished) return undefined;
      begin("method", PROSE.ghostRunMethod);
      return undefined;
    }
    if (beat === "method" || beat === "keyword" || beat === "index" || beat === "section") {
      const next = AFTER_BEAT[beat];
      if (next === "spanish") {
        // Any pick of the Section step or of another kind before the last waits for the Section line.
        if (!lastNext) {
          aimNext();
          return undefined;
        }
        if (!lineFinished) return undefined;
        setBeat("spanish");
        rememberPage();
        controls.current.spanish.preview(true);
        sayLine(PROSE.ghostRunSpanish, "happy");
        return undefined;
      }
      const owner = lineOwners(rightPath(runDrill, method), runBase.current)[next];
      if (owner === undefined) {
        // No pick of this kind to close first: the line follows when the line before it is finished.
        if (!lineFinished) return undefined;
        begin(next, EXPLAIN_LINES[next]);
        return undefined;
      }
      if (depth > owner) {
        begin(next, EXPLAIN_LINES[next]);
        return undefined;
      }
      aimNext();
      return undefined;
    }
    // Before the last right pick the run says its lines one after the other, each only when the
    // line before it is finished: the Spanish line, the theme line (which also waits for the theme
    // tour), the second-method line, then the middle line.
    if (lastNext && (beat === "spanish" || beat === "themes" || beat === "second")) {
      if (!lineFinished) return undefined;
      if (beat === "spanish") {
        setBeat("themes");
        sayLine(PROSE.ghostRunThemes, "happy");
        startThemeTour();
      } else if (beat === "themes") {
        if (!themesDone) return undefined;
        begin("second", PROSE.ghostRunSecond);
      } else {
        setBeat("mid");
        sayLine(PROSE.ghostRunMid, "sass");
      }
      return undefined;
    }
    if (beat === "mid") {
      const wrong = nextWrongPick(runDrill, method, picks);
      if (wrong === undefined) {
        setBeat("back");
        return undefined;
      }
      return after(clock, RUN_BEAT_MS, () => setAim({ depth, value: wrong, wrong: true, last: false }));
    }
    return after(clock, RUN_QUIET_MS, () => setAim({ depth, value: right, wrong: false, last: lastNext }));
    // sayLine and the picks of the state are read when the effect runs; the listed values are the triggers.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run, aim, state, pathEnded, beat, lineFinished, themesDone, clock]);

  // The ring marks the Option for RUN_AIM_MS. The wait and the pick are two effects because
  // lineFinished may change while the ring's wait runs, and it must not start that wait again.
  useEffect(() => {
    if (aim === null || aimReady || run !== "running") return undefined;
    return after(clock, RUN_AIM_MS, () => setAimReady(true));
  }, [aim, aimReady, run, clock]);

  // Then the run picks it the way a click does. The last right pick waits until the line is finished.
  const go = run === "running" && aim !== null && aimReady && (!aim.last || lineFinished);
  useEffect(() => {
    if (!go || aim === null) return;
    setAim(null);
    setAimReady(false);
    if (aim.wrong) setBeat("back");
    dispatch({ type: "PICK", depth: aim.depth, value: aim.value });
    // Only the go signal starts the pick; the aim it reads is the one the ring marked.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [go]);

  // When the path is lit: a short beat, then the finish line.
  useEffect(() => {
    if (run !== "done") return undefined;
    return after(clock, RUN_BEAT_MS, () => sayLine(PROSE.ghostRunEnd, "proud"));
    // Starts once when the run is done.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run]);

  // While the run runs, the page follows it, so nobody has to scroll.
  const pickCount = state.phase === "guiding" ? state.picks.length : 0;
  useEffect(() => {
    if (run !== "running") return;
    const section = sectionRef.current;
    if (section === null) return;
    const heads = section.querySelectorAll("h2");
    const top = heads[heads.length - 1];
    const bottom = section.querySelector(".book-map-slot");
    if (top === undefined || bottom === null) return;
    const shift = frameShift(top.getBoundingClientRect().top, bottom.getBoundingClientRect().bottom, window.innerHeight);
    if (shift !== 0) window.scrollBy({ top: shift, behavior: reducedMotion ? "auto" : "smooth" });
  }, [run, aim, note, pickCount, reducedMotion]);

  // After "Your turn" starts the drill over, focus goes to the first step heading.
  useEffect(() => {
    if (restarts > 0) sectionRef.current?.querySelector<HTMLElement>("h2")?.focus();
  }, [restarts]);

  // When the path has ended, the full-path button takes focus.
  useEffect(() => {
    if (pathEnded) fullPathRef.current?.focus();
  }, [pathEnded]);

  const back = () => {
    if (run !== "off") voice.say([]);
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
        onNext={onNext}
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

  // The run stops where it is. When quiet is true, Ghost Voltage stops talking too.
  const stopRun = (quiet: boolean) => {
    putPageBack();
    setRun("off");
    setAim(null);
    setAimReady(false);
    setNote(null);
    if (quiet) voice.say([]);
  };
  stopRunRef.current = stopRun;
  // "Watch Ghost run it": only the start line is said, then the run begins.
  const startRun = () => {
    setAim(null);
    setAimReady(false);
    setBeat("start");
    runBase.current = state.picks.length;
    setThemesDone(false);
    sayLine(PROSE.ghostRunStart, "happy");
    setRun("running");
  };
  // "Your turn": the same drill starts over for the learner, with the Method the run used.
  const yourTurn = () => {
    const method = state.method;
    stopRun(false);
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
    if (run !== "off") stopRun(false);
    else setNote(null);
    dispatch({ type: "PICK", depth, value });
  };
  const chooseMethod = (method: MethodId) => {
    if (method !== state.method) {
      if (run !== "off") stopRun(true);
      else setNote(null);
    }
    dispatch({ type: "SELECT_METHOD", method });
  };
  const runButton =
    run === "running"
      ? { text: FIXED.letMeTryButton, act: () => stopRun(true) }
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
        <div className={`mch-run flex flex-row flex-wrap ${GAP_CLASS}`}>
          {onNext !== undefined ? (
            <button
              type="button"
              onClick={onNext}
              className={`mch-next ${TARGET_CLASS} rounded bg-primary px-4 py-2 font-label font-semibold text-night`}
            >
              {FIXED.nextDrillButton}
            </button>
          ) : null}
          <button
            type="button"
            ref={fullPathRef}
            onClick={() => dispatch({ type: "FINISH" })}
            className={`${TARGET_CLASS} rounded border-2 border-muted px-4 py-2`}
          >
            {FIXED.showFullPathButton}
          </button>
        </div>
      ) : null}
      <BackButton onBack={back} />
    </section>
  );
}

export default GuidedScreen;
