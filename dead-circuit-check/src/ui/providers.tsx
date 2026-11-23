import { createContext, useContext } from "react";
import type { TickSource } from "@sentinel/trail-rung";

/** Posts a message to the polite live region. */
export type Announce = (message: string) => void;
export const AnnouncerContext = createContext<Announce>(() => {});
export function useAnnouncer(): Announce {
  return useContext(AnnouncerContext);
}

/** The real Tick_Source: a browser interval. `setInterval` returns the function that cancels it. */
export const browserTicker: TickSource = {
  setInterval(callback, ms) {
    const id = window.setInterval(callback, ms);
    return () => window.clearInterval(id);
  },
};

/** Injectable Tick_Source; tests provide a fake one. */
export const TickContext = createContext<TickSource>(browserTicker);
export function useTickSource(): TickSource {
  return useContext(TickContext);
}
