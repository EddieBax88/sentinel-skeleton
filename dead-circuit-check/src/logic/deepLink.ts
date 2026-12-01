// A link can open Work it step by step (founder change of Dec 1, 2026).
// "?mode=step" opens it on the first Calculator's first step Preset; any other query string
// opens the Live calculator, as before.

/** "step" for a query string that holds mode=step, otherwise "live". */
export function modeFromSearch(search: string): "live" | "step" {
  return new URLSearchParams(search).get("mode") === "step" ? "step" : "live";
}

/** The query string of the open page, or an empty string where there is no window. */
export function pageSearch(): string {
  return typeof window === "undefined" ? "" : window.location.search;
}
