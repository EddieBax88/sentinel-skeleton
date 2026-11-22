import type { ReactNode } from "react";

/** What a step is. "open" is a step that has not been graded. */
export type StepState = "closed" | "open" | "fault" | "unpowered";

/** One event the sweep raises for the host (a sound, a haptic, a log line). */
export type SweepCue = "close" | "energize" | "halt";

export interface RungStep {
  /** Stable key for the list item. */
  readonly key: string;
  /** Text of the step label, from the host. */
  readonly label: string;
  /** Place on the rung, counted from 1. */
  readonly position: number;
  /** The final state of the step. */
  readonly state: StepState;
  /** The state word for `state`, from the host. */
  readonly stateWord: string;
  /** The pick, as host content. The view wraps it in one bare span. */
  readonly pick?: ReactNode;
  /** One extra line for the step, as host content. */
  readonly detail?: ReactNode;
}

export interface RungReading {
  readonly reading: string;
  readonly stateWord?: string;
}

export interface RungLight {
  readonly label: string;
  /** Word shown under the light while it is unlit. */
  readonly unlitWord: string;
}

export type StepDrawn = StepState;

export interface SweepFrame {
  readonly tick: number;
  readonly lastTick: number;
  /** True when `tick === lastTick`. */
  readonly done: boolean;
  /** What to draw for each step at this tick. */
  readonly drawn: readonly StepDrawn[];
  /** Number of wire segments that carry power, counted from the first rail. */
  readonly liveSegments: number;
  readonly railOneLive: boolean;
  readonly railTwoLive: boolean;
  readonly lightLit: boolean;
  /** The cue raised on arriving at this tick, if any. */
  readonly cue?: SweepCue;
}

export interface SweepInput {
  readonly states: readonly StepState[];
  /** True when the light ends lit. */
  readonly lit: boolean;
}

export interface RungProps {
  readonly steps: readonly RungStep[];
  /** Tags for the two rails, in order. */
  readonly railTags: readonly [string, string];
  readonly light: RungLight;
  /** Reading when the sweep is done. */
  readonly meter: RungReading;
  /** Reading before the last tick. */
  readonly meterPending: RungReading;
  /** What to draw now. Use `staticFrame` for a picture with no sweep. */
  readonly frame: SweepFrame;
  /** Content of one display-only list item after the last step. It is not a step. */
  readonly trailing?: ReactNode;
}

export interface TickSource {
  setInterval(callback: () => void, ms: number): () => void;
}

export interface SweepOptions {
  readonly ticker: TickSource;
  readonly reducedMotion: boolean;
  readonly onCue?: (cue: SweepCue) => void;
}
