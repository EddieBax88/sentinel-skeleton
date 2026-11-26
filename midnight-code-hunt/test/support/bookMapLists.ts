// The lookup lists the shipped drills produce on the Guided screen, read at run time.
// Used by ML-P5, ML-D2, and MU-D5. Holds no count of the shipped data.
import { DRILL_LIBRARY } from "../../src/data/drillLibrary";
import { pendingContacts, type RungContact } from "../../src/logic/rung";
import { optionsAt, treeFor, viewFlow } from "../../src/logic/stepEngine";
import { availableMethods } from "../../src/model/methods";
import type { DrillRecord, MethodId } from "../../src/model/types";
import { labelOfLevel } from "../../src/ui/stepLabels";
import { names } from "./appHarness";

export interface GuidedStep {
  readonly drillId: string;
  readonly method: MethodId;
  /** The picks accepted so far, in click order. */
  readonly picks: readonly string[];
  /** The option texts of the accepted picks, as the step engine shows them. */
  readonly pickTexts: readonly string[];
  /** The contacts of the Guided rung at this step. */
  readonly contacts: readonly RungContact[];
}

/** Every step of the correct Guided path of one drill and Method, from the first click to the end. */
export function guidedSteps(drill: DrillRecord, method: MethodId): GuidedStep[] {
  const tree = treeFor(drill, method);
  const picks: string[] = [];
  const pickTexts: string[] = [];
  const out: GuidedStep[] = [];
  for (;;) {
    const flow = viewFlow(tree, picks, names);
    const contacts = pendingContacts(
      flow,
      "guided",
      (click) => labelOfLevel(click.level),
      (click) => click.options.find((o) => o.selected)?.text,
    );
    out.push({ drillId: drill.def.id, method, picks: [...picks], pickTexts: [...pickTexts], contacts });
    const options = optionsAt(tree, picks, picks.length);
    if (options === undefined || options.length === 0) break;
    const right = options.find((o) => o.role === "correct");
    if (right === undefined) break;
    const shown = viewFlow(tree, [...picks, right.value], names)
      .steps.flatMap((s) => s.clicks)
      .find((c) => c.depth === picks.length);
    picks.push(right.value);
    pickTexts.push(shown?.options.find((o) => o.selected)?.text ?? "");
  }
  return out;
}

/** Every Guided step of every shipped drill and Method. */
export function shippedGuidedSteps(): GuidedStep[] {
  return DRILL_LIBRARY.flatMap((d) => availableMethods(d).flatMap((m) => guidedSteps(d, m)));
}

/** The longest lookup list (contact count) the shipped drills produce on the Guided screen. */
export function longestGuidedList(): number {
  return Math.max(...shippedGuidedSteps().map((s) => s.contacts.length));
}

/** Every contact count the shipped drills produce on the Guided screen. */
export function guidedCounts(): number[] {
  return [...new Set(shippedGuidedSteps().map((s) => s.contacts.length))].sort((a, b) => a - b);
}
