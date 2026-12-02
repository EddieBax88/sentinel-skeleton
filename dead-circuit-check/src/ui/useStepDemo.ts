import { useAudio } from "@sentinel/ghost-voltage";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { PROSE } from "../copy/strings";
import {
  RUN_AIM_MS,
  bubbleHoldLeft,
  RUN_GAP_MS,
  RUN_HOLD_MS,
  RUN_LONG_QUIET_MS,
  RUN_POLL_MS,
  RUN_QUIET_MS,
  RUN_TYPE_MS,
  lineDone,
  nextDemoEvent,
  typedSoFar,
} from "../logic/ghostRun";
import type { StepContext, StepEvent, StepState } from "../logic/stageEngine";
import { useReducedMotion } from "./useReducedMotion";

/** What App hands the step screen to run the judge demo. */
export interface DemoBinding {
  /** A new number for each run, so a second run starts a fresh screen. */
  readonly runId: number;
  /**
   * Called when the run ends by itself (the flow is done) or is stopped. `reachedEnd` is true only when
   * the run played the whole path to its end screen.
   */
  readonly onEnd: (reachedEnd?: boolean) => void;
}

export interface DemoView {
  /** The Option the ring marks, or null. */
  readonly aim: { readonly pickId: string; readonly value: string } | null;
  /** The part of the number typed so far, or null when the demo is not typing. */
  readonly typed: string | null;
  /** The run line Ghost Voltage's bubble shows now, or null when the bubble shows the Stage text. */
  readonly line: string | null;
}

type Moves = Pick<DemoView, "aim" | "typed">;

const IDLE: Moves = { aim: null, typed: null };

/**
 * Ghost Voltage's judge demo: one spoken intro, the right pick for each Stage with a ring first,
 * the number typed one character at a time, one spoken line before the math, and the last pick
 * held until that line is finished, so the voice never clips and the page never runs ahead of it.
 * Any click or key press by the viewer stops it where it is. With Audio Off, or no voice, every
 * line waits a fixed quiet time instead of the voice.
 */
export function useStepDemo(
  demo: DemoBinding | undefined,
  state: StepState,
  ctx: StepContext,
  dispatch: (event: StepEvent) => void,
): DemoView {
  const audio = useAudio();
  const reducedMotion = useReducedMotion();
  const [view, setView] = useState<Moves>(IDLE);
  // The run line the bubble shows. Only what is drawn: it never gates a pick.
  const [shown, setShown] = useState<string | null>(null);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const active = demo !== undefined;
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());
  const acting = useRef(false);
  const ended = useRef(false);
  const line = useRef<{ text: string; at: number; quietMs: number } | null>(null);
  const skeletonSaid = useRef(false);
  const kiroSaid = useRef(false);
  const [lineKey, setLineKey] = useState(0);
  const [lineFinished, setLineFinished] = useState(true);
  const finishedRef = useRef(true);
  const mathSaid = useRef(false);
  const latest = useRef({ audio, demo, dispatch });
  latest.current = { audio, demo, dispatch };

  const later = useCallback((ms: number, act: () => void) => {
    const id = setTimeout(() => {
      timers.current.delete(id);
      act();
    }, ms);
    timers.current.add(id);
  }, []);

  const clearAll = useCallback(() => {
    for (const id of timers.current) clearTimeout(id);
    timers.current.clear();
    acting.current = false;
  }, []);

  const clearHide = useCallback(() => {
    if (hideTimer.current !== null) clearTimeout(hideTimer.current);
    hideTimer.current = null;
  }, []);

  // A silent line is finished only after the bubble's hold time, so the next line never replaces it sooner.
  const sayLine = useCallback((text: string, quietMs: number = Math.max(RUN_QUIET_MS, RUN_HOLD_MS)) => {
    latest.current.audio.say(text);
    line.current = { text, at: Date.now(), quietMs };
    finishedRef.current = false;
    clearHide();
    setShown(text);
    setLineFinished(false);
    setLineKey((k) => k + 1);
  }, [clearHide]);

  const finish = useCallback(
    (quiet: boolean, reachedEnd = false) => {
      if (ended.current) return;
      ended.current = true;
      clearAll();
      clearHide();
      setView(IDLE);
      setShown(null);
      if (quiet) latest.current.audio.say([]);
      latest.current.demo?.onEnd(reachedEnd);
    },
    [clearAll, clearHide],
  );

  // A new run: the intro line, and a clean start.
  const runId = demo?.runId;
  useEffect(() => {
    if (runId === undefined) return undefined;
    ended.current = false;
    mathSaid.current = false;
    skeletonSaid.current = false;
    kiroSaid.current = false;
    acting.current = false;
    line.current = null;
    sayLine(PROSE.ghostDemoStart);
    return () => {
      clearAll();
      // A run stopped part way is quiet at once. A run that finished keeps its last line.
      if (!ended.current) latest.current.audio.say([]);
      line.current = null;
      clearHide();
      setShown(null);
    };
    // A run starts once for each run id.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runId]);

  // The line watcher: polls the voice (through busy()) until the line is finished.
  useEffect(() => {
    if (!active || line.current === null) return undefined;
    const current = line.current;
    const poll = setInterval(() => {
      const { audio: a } = latest.current;
      const speaking = a.on && a.canSpeak;
      const elapsed = Date.now() - current.at;
      if (lineDone(current.text, elapsed, speaking, a.busy(), current.quietMs)) {
        clearInterval(poll);
        finishedRef.current = true;
        setLineFinished(true);
        // The line leaves the bubble when it is finished. A silent line stays for its hold time first.
        const left = bubbleHoldLeft(elapsed, speaking, current.quietMs);
        const gone = () => setShown((now) => (now === current.text ? null : now));
        clearHide();
        if (left <= 0) gone();
        else hideTimer.current = setTimeout(gone, left);
      }
    }, RUN_POLL_MS);
    return () => clearInterval(poll);
  }, [active, lineKey, clearHide]);

  // Any click or key press by the viewer stops the run. The demo button handles its own press, Enter, and Space.
  useEffect(() => {
    if (!active) return undefined;
    const halt = (event: Event) => {
      const target = event.target;
      if (target instanceof Element && target.closest("button[data-run]") !== null) {
        // On the run button, skip only what the button handles itself: the pointer press, Enter, and Space.
        if (event.type === "pointerdown") return;
        const key = event instanceof KeyboardEvent ? event.key : "";
        if (key === "Enter" || key === " " || key === "Spacebar") return;
      }
      finish(true);
    };
    document.addEventListener("pointerdown", halt, true);
    document.addEventListener("keydown", halt, true);
    return () => {
      document.removeEventListener("pointerdown", halt, true);
      document.removeEventListener("keydown", halt, true);
    };
  }, [active, finish]);

  // The two long lines. The skeleton line starts when the intro line is finished, whatever the picks are
  // doing. The Kiro line starts when Pick the size has opened and the math line is finished. Neither
  // starts while another line is being said, so no line is cut by the next.
  useEffect(() => {
    if (!active || ended.current || line.current === null) return;
    if (!lineFinished || !finishedRef.current) return;
    if (!skeletonSaid.current) {
      skeletonSaid.current = true;
      sayLine(PROSE.ghostDemoSkeleton, RUN_LONG_QUIET_MS);
      return;
    }
    if (mathSaid.current && state.stage === "pickSize" && !kiroSaid.current) {
      kiroSaid.current = true;
      sayLine(PROSE.ghostDemoKiro, RUN_LONG_QUIET_MS);
    }
    // The line state, the line key, and the Stage are the triggers.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, lineFinished, lineKey, state.stage]);

  // The driver: one action at a time.
  useEffect(() => {
    if (!active || acting.current) return;
    // Nothing moves until the run's intro line has started.
    if (line.current === null) return;
    // The state value can lag one render behind a line that just started; the ref never does.
    const finished = lineFinished && finishedRef.current;
    if (state.stage === "done") {
      finish(false, true);
      return;
    }
    const next = nextDemoEvent(state, ctx);
    if (next === null) {
      finish(false);
      return;
    }
    const pace = (ms: number) => (reducedMotion ? Math.min(ms, 200) : ms);
    if (next.type === "submitNumber") {
      // The math line waits for the skeleton line to end, and the number waits for the math line.
      if (!mathSaid.current) {
        if (!finished || !skeletonSaid.current) return;
        mathSaid.current = true;
        sayLine(PROSE.ghostDemoMath);
        return;
      }
      acting.current = true;
      const text = next.text;
      if (reducedMotion) {
        setView({ aim: null, typed: text });
      } else {
        for (let n = 1; n <= text.length; n += 1) {
          later(RUN_GAP_MS + n * RUN_TYPE_MS, () => setView({ aim: null, typed: typedSoFar(text, n) }));
        }
      }
      later(pace(RUN_GAP_MS + text.length * RUN_TYPE_MS + RUN_AIM_MS), () => {
        acting.current = false;
        setView(IDLE);
        latest.current.dispatch(next);
      });
      return;
    }
    if (next.type !== "pick") return;
    // The last pick of Look up the value waits until the skeleton line is finished. The size pick waits
    // until the Kiro line is finished.
    const lastLook = state.stage === "lookUp" && state.within.length === ctx.stages.lookUp.length - 1;
    if (lastLook && !(skeletonSaid.current && finished)) return;
    const last = state.stage === "pickSize";
    if (last && !(kiroSaid.current && finished)) return;
    acting.current = true;
    later(pace(RUN_GAP_MS), () => setView({ aim: { pickId: next.pickId, value: next.value }, typed: null }));
    later(pace(RUN_GAP_MS + RUN_AIM_MS), () => {
      acting.current = false;
      setView(IDLE);
      latest.current.dispatch(next);
    });
    // The state, the line, and the run id are the triggers.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, state, lineFinished, runId, reducedMotion]);

  return useMemo<DemoView>(() => ({ ...view, line: shown }), [view, shown]);
}
