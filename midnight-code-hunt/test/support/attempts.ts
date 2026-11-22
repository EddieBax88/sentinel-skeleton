// Test-only helpers: random attempts through a drill's option tree, graded by the real grader.
// Everything here is fictional; no real NEC content. Production code never imports this file.
import fc from "fast-check";
import { gradeAttempt, type ResultModel } from "../../src/logic/grading";
import { optionsAt, resolvePath, treeFor } from "../../src/logic/stepEngine";
import type { DrillRecord, MethodId, OptionNode, OptionRole } from "../../src/model/types";
import { names } from "./namesIndex";

export type Choice = OptionRole | "any";

/** One choice for each click: which kind of option to pick, or any option by position. */
export const arbChoices: fc.Arbitrary<{ kinds: Choice[]; pos: number[] }> = fc.record({
  kinds: fc.array(fc.constantFrom<Choice>("correct", "correct", "correct", "moved", "wrong", "any"), { maxLength: 9 }),
  pos: fc.array(fc.nat(40), { minLength: 9, maxLength: 9 }),
});

/** Walks the tree: at each click picks an option of the wanted kind (or the pos-th option). */
export function walkTree(
  drill: DrillRecord,
  method: MethodId,
  choices: { kinds: readonly Choice[]; pos: readonly number[] },
): string[] {
  const tree = treeFor(drill, method);
  const picks: string[] = [];
  for (let i = 0; i < choices.kinds.length; i += 1) {
    const options = optionsAt(tree, picks, picks.length);
    if (options === undefined || options.length === 0) break;
    const kind = choices.kinds[i]!;
    const byKind = kind === "any" ? undefined : options.find((o) => o.role === kind);
    const node: OptionNode = byKind ?? (options[choices.pos[i]! % options.length] as OptionNode);
    picks.push(node.value);
  }
  return picks;
}

export function gradePicks(drill: DrillRecord, method: MethodId, picks: readonly string[]): ResultModel {
  const tree = treeFor(drill, method);
  const path = resolvePath(tree, picks) ?? [];
  return gradeAttempt(drill, method, path, names, { timeUp: false, elapsedSeconds: 30 });
}
