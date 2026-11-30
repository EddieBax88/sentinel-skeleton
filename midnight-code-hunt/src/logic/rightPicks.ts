import type { DrillRecord, MethodId } from "../model/types";
import { createGuidedReducer } from "./guided";
import { canCheck, optionsAt, treeFor } from "./stepEngine";

/** The most picks the walk makes before it gives up. */
const MAX_PICKS = 16;

/**
 * Finds one complete right path through a drill by running the Guided reducer: at each click it
 * tries the options in order and keeps the first pick the reducer accepts. Returns the Method and
 * the picks once the path has ended, or null when no option is accepted or the path is too long.
 */
export function rightPicks(
  drill: DrillRecord,
): { method: MethodId; picks: readonly string[] } | null {
  const reduce = createGuidedReducer();
  let state = reduce({ phase: "idle" }, { type: "START", drill });
  while (state.phase === "guiding") {
    const tree = treeFor(state.drill, state.method);
    if (canCheck(tree, state.picks)) return { method: state.method, picks: state.picks };
    if (state.picks.length >= MAX_PICKS) return null;
    const depth = state.picks.length;
    const options = optionsAt(tree, state.picks, depth) ?? [];
    let advanced = false;
    for (const option of options) {
      const next = reduce(state, { type: "PICK", depth, value: option.value });
      if (next.phase === "guiding" && next.picks.length > depth) {
        state = next;
        advanced = true;
        break;
      }
    }
    if (!advanced) return null;
  }
  return null;
}
