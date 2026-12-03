import { useAudio } from "@sentinel/ghost-voltage";
import { useCallback, useEffect, useRef, useState } from "react";
import { FIXED } from "../copy/strings";
import type { LadderDrill } from "../data/ladderDrills";
import {
  RUN_AIM_MS,
  RUN_LINE_QUIET_MS,
  RUN_LIT_WAIT_MS,
  RUN_POLL_MS,
  RUN_QUIET_MS,
  gapBefore,
  lineDone,
  planPicks,
} from "../logic/ghostRun";

export interface GhostRunOptions {
  readonly drill: LadderDrill;
  /** True while the run is on. */
  readonly active: boolean;
  /** True when the rung is drawn lit. */
  readonly lit: boolean;
  /** Makes one pick, as if the person pressed that option. */
  readonly pick: (value: string) => void;
  /** Called once when the run is over: it finished, or the viewer stopped it. */
  readonly onOver: () => void;
}

export interface GhostRunView {
  /** The option the ring marks, or null. */
  readonly aim: string | null;
  /** The run line Ghost Voltage's bubble shows now (start, ask, or path), or null when none is being said. */
  readonly line: string | null;
  /** Stops the run and the voice. */
  readonly stop: () => void;
}

/**
 * Ghost Voltage's run: the start line (no pick during it), then the ask line, with a ring then a pick for each
 * planned pick (one wrong on purpose) counted from the start of the ask line, the path line when the ask line is
 * finished, the last pick held until the path line is finished, and the end line when the rung is lit. Any click or
 * key press by the viewer stops it where it stands, except what the run button handles itself: the pointer
 * press, Enter, and Space.
 */
export function useGhostRun({ drill, active, lit, pick, onOver }: GhostRunOptions): GhostRunView {
  const audio = useAudio();
  const [aim, setAim] = useState<string | null>(null);
  const [line, setLine] = useState<string | null>(null);
  const [awaitingEnd, setAwaitingEnd] = useState(false);
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());
  const polls = useRef(new Set<ReturnType<typeof setInterval>>());
  const ended = useRef(false);
  const latest = useRef({ audio, pick, onOver });
  latest.current = { audio, pick, onOver };

  const clearAll = useCallback(() => {
    for (const id of timers.current) clearTimeout(id);
    for (const id of polls.current) clearInterval(id);
    timers.current.clear();
    polls.current.clear();
  }, []);

  const finish = useCallback(
    (how: "stopped" | "done") => {
      if (ended.current) return;
      ended.current = true;
      clearAll();
      setAim(null);
      setLine(null);
      setAwaitingEnd(false);
      // The end line is said once and left to finish. A stop makes the voice quiet at once.
      if (how === "done") latest.current.audio.say(FIXED.ghostRunEnd);
      else latest.current.audio.say([]);
      latest.current.onOver();
    },
    [clearAll],
  );

  const stop = useCallback(() => finish("stopped"), [finish]);

  // The run itself.
  useEffect(() => {
    if (!active) return undefined;
    ended.current = false;
    const plan = planPicks(drill);
    let pathFinished = false;
    const later = (ms: number, act: () => void) => {
      const id = setTimeout(() => {
        timers.current.delete(id);
        act();
      }, ms);
      timers.current.add(id);
    };

    // Says one line and calls `done` when it is finished: when the voice is done, or after the quiet time.
    const sayLine = (text: string, quietMs: number, done: () => void) => {
      const at = Date.now();
      latest.current.audio.say(text);
      setLine(text);
      const watcher = setInterval(() => {
        const a = latest.current.audio;
        if (lineDone(text, Date.now() - at, a.on && a.canSpeak, a.busy(), quietMs)) {
          clearInterval(watcher);
          polls.current.delete(watcher);
          done();
        }
      }, RUN_POLL_MS);
      polls.current.add(watcher);
    };

    setAwaitingEnd(false);

    const lastIndex = plan.length - 1;
    const aimAt = (index: number) => {
      const planned = plan[index];
      if (planned === undefined) return;
      setAim(planned.value);
      later(RUN_AIM_MS, () => {
        setAim(null);
        latest.current.pick(planned.value);
        if (index === lastIndex) {
          setAwaitingEnd(true);
          return;
        }
        later(gapBefore(plan, index + 1) - RUN_AIM_MS, () => ready(index + 1));
      });
    };
    // The last pick waits until the path line is finished.
    const ready = (index: number) => {
      if (index !== lastIndex || pathFinished) {
        aimAt(index);
        return;
      }
      const wait = setInterval(() => {
        if (!pathFinished) return;
        clearInterval(wait);
        polls.current.delete(wait);
        aimAt(index);
      }, RUN_POLL_MS);
      polls.current.add(wait);
    };
    // The start line comes first with no pick. The picks begin with the ask line; the path line follows it.
    sayLine(FIXED.ghostRunStart, RUN_QUIET_MS, () => {
      sayLine(FIXED.ghostRunAsk, RUN_LINE_QUIET_MS, () => {
        sayLine(FIXED.ghostRunPath, RUN_LINE_QUIET_MS, () => {
          pathFinished = true;
          setLine(null);
        });
      });
      if (plan.length === 0) later(0, () => finish("done"));
      else later(gapBefore(plan, 0) - RUN_AIM_MS, () => ready(0));
    });

    return () => {
      clearAll();
      setAim(null);
      setLine(null);
      setAwaitingEnd(false);
      if (!ended.current) {
        ended.current = true;
        latest.current.audio.say([]);
      }
    };
  }, [active, drill, clearAll, finish]);

  // The end line is said when the rung is lit (or after a wait, so a rung that never lights cannot stall the run).
  useEffect(() => {
    if (!active || !awaitingEnd) return undefined;
    if (lit) {
      finish("done");
      return undefined;
    }
    const id = setTimeout(() => finish("done"), RUN_LIT_WAIT_MS);
    return () => clearTimeout(id);
  }, [active, awaitingEnd, lit, finish]);

  // Any click or key press by the viewer stops the run. The run button handles its own press, Enter, and Space.
  useEffect(() => {
    if (!active) return undefined;
    const halt = (event: Event) => {
      const target = event.target;
      if (target instanceof Element && target.closest("button[data-run]") !== null) {
        if (event.type === "pointerdown") return;
        const key = event instanceof KeyboardEvent ? event.key : "";
        if (key === "Enter" || key === " " || key === "Spacebar") return;
      }
      finish("stopped");
    };
    document.addEventListener("pointerdown", halt, true);
    document.addEventListener("keydown", halt, true);
    return () => {
      document.removeEventListener("pointerdown", halt, true);
      document.removeEventListener("keydown", halt, true);
    };
  }, [active, finish]);

  // Leaving the screen makes the voice quiet.
  useEffect(
    () => () => {
      latest.current.audio.say([]);
    },
    [],
  );

  return { aim, line, stop };
}
