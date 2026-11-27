import type { TickSource } from "@sentinel/trail-rung";

/** The ticker the sweep uses in the browser. A test passes its own. */
export const systemTicker: TickSource = {
  setInterval: (callback, ms) => {
    const id = window.setInterval(callback, ms);
    return () => window.clearInterval(id);
  },
};
