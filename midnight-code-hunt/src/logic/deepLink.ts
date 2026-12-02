// A link can open one drill's Guided screen (founder change of Dec 1, 2026, job W1).
// "?drill=<id>" opens that drill when its id is listed; any other link opens the Drill_Picker, as before.

/** The drill id in the query string when it is listed exactly, else undefined. */
export function drillFromSearch(search: string, listed: readonly string[]): string | undefined {
  const id = new URLSearchParams(search).get("drill");
  return id !== null && listed.includes(id) ? id : undefined;
}

/** The query string of the page, or an empty string when there is no window. */
export function pageSearch(): string {
  return typeof window === "undefined" ? "" : window.location.search;
}
