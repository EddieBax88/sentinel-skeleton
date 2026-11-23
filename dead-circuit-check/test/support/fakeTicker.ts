import type { TickSource } from "@sentinel/trail-rung";

/** A Tick_Source that runs only when a test says so, and records every interval. */
export interface FakeTicker extends TickSource {
  /** Every interval started, with its length in milliseconds and whether it was cancelled. */
  readonly started: { ms: number; cancelled: boolean }[];
  /** Intervals running now. */
  active(): number;
  /** Runs the callback of every running interval once. */
  fire(): void;
}

export function makeFakeTicker(): FakeTicker {
  const started: { ms: number; cancelled: boolean; callback: () => void }[] = [];
  return {
    started,
    setInterval(callback, ms) {
      const entry = { ms, cancelled: false, callback };
      started.push(entry);
      return () => {
        entry.cancelled = true;
      };
    },
    active: () => started.filter((e) => !e.cancelled).length,
    fire() {
      for (const e of started.filter((x) => !x.cancelled)) e.callback();
    },
  };
}

/** Sets window.matchMedia so that reduced motion is on or off. */
export function setReducedMotion(reduce: boolean): void {
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    writable: true,
    value: (query: string) => ({
      matches: query.includes("prefers-reduced-motion") ? reduce : false,
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    }),
  });
}
