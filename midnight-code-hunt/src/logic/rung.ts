import type { StepState } from "@sentinel/trail-rung";
import type { DrillRecord, MethodId, OptionNode } from "../model/types";
import { resolveDisplay } from "./displayName";
import type { CheckedNamesIndex } from "./displayName";
import type { ResultModel, ResultRow } from "./grading";
import type { PathRow } from "./guided";
import { optionsAt, resolvePath, treeFor } from "./stepEngine";
import type { ClickView, FlowView, StepLabel } from "./stepEngine";

/** A graded row: everything but the display-only row line. */
export type GradedRow = Exclude<ResultRow, { kind: "row-line" }>;

export interface RungContact {
  /** Place on the rung, counted from 1. */
  readonly position: number;
  /** From the labelOf function the caller passes. */
  readonly stepLabel: string;
  /** The row's pick text, absent when the row has none. */
  readonly pickText?: string;
  /** Only on a step row that carries one. */
  readonly forkSentence?: string;
  /** "closed", "fault", or "unpowered" for a graded result. */
  readonly state: StepState;
}

export interface RightPick {
  /** The option as the app displays it. */
  readonly text: string;
  /** The option's Why_Sentence, when it has one. */
  readonly why?: string;
}

export interface RungModel {
  readonly contacts: readonly RungContact[];
  readonly lit: boolean;
  readonly fault?: { readonly position: number; readonly stepLabel: string };
  readonly rightPick?: RightPick;
}

/** The drill data the model may read. Without it there is no right pick and no 2026 route check. */
export interface RungContext {
  readonly drill: DrillRecord;
  readonly method: MethodId;
  readonly names: CheckedNamesIndex;
  /** The picks the user made, in click order, the Keyword pick first. */
  readonly picks: readonly string[];
}

const norm = (value: string): string => value.trim().toLowerCase();

/** The leading picks that resolve to nodes of the tree. */
function resolvedNodes(context: RungContext): {
  readonly tree: ReturnType<typeof treeFor>;
  readonly nodes: readonly OptionNode[];
} | undefined {
  let tree: ReturnType<typeof treeFor>;
  try {
    tree = treeFor(context.drill, context.method);
  } catch {
    return undefined;
  }
  let valid = context.picks;
  let path = resolvePath(tree, valid);
  while (path === undefined && valid.length > 0) {
    valid = valid.slice(0, -1);
    path = resolvePath(tree, valid);
  }
  return { tree, nodes: path ?? [] };
}

/**
 * For each graded row, the depth of the pick that stands for it, or the depth of the next click
 * when the row has no pick. A row with a pick text takes the first later pick whose displayed
 * text equals it, so a pick the grader skipped (for example a Part pick on a path with no Parts)
 * does not shift the rows after it.
 */
function depthsOf(
  rows: readonly GradedRow[],
  nodes: readonly OptionNode[],
  names: CheckedNamesIndex,
): readonly { readonly depth: number; readonly matched: boolean }[] {
  let cursor = 0;
  return rows.map((row) => {
    const text = row.pickText;
    if (text !== undefined) {
      for (let j = cursor; j < nodes.length; j += 1) {
        if (resolveDisplay(nodes[j] as OptionNode, names).text === text) {
          cursor = j + 1;
          return { depth: j, matched: true };
        }
      }
    }
    return { depth: cursor, matched: false };
  });
}

/** First depth at which the picks leave the 2026 route, or undefined when they never do. */
function divergenceDepth(context: RungContext): number | undefined {
  const found = resolvedNodes(context);
  if (found === undefined) return undefined;
  const { tree } = found;
  for (let i = 0; i < context.picks.length; i += 1) {
    const options = optionsAt(tree, context.picks.slice(0, i), i);
    const node = options?.find((o) => norm(o.value) === norm(context.picks[i] as string));
    if (node === undefined || node.role !== "correct") return i;
  }
  return undefined;
}

/**
 * Pure. Turns a graded result into contacts, a light flag, a fault, and an optional right pick.
 * It adds no grading rule and calls no grader.
 */
export function buildRungModel(
  result: ResultModel,
  labelOf: (row: GradedRow) => string,
  context?: RungContext,
): RungModel {
  const graded = result.rows.filter((r): r is GradedRow => r.kind !== "row-line");
  const firstBad = graded.findIndex((r) => r.verdict !== "correct");
  const found = context === undefined ? undefined : resolvedNodes(context);
  const depths =
    context !== undefined && found !== undefined ? depthsOf(graded, found.nodes, context.names) : undefined;

  let faultIndex: number | undefined;
  let lit: boolean;
  if (graded.length === 0) {
    lit = false;
  } else if (result.matchedMovedFrom) {
    lit = false;
    let at: number | undefined;
    if (context !== undefined && depths !== undefined) {
      const depth = divergenceDepth(context);
      if (depth !== undefined) {
        const row = depths.findIndex((d, i) => d.matched && d.depth >= depth && graded[i] !== undefined);
        if (row >= 0) at = row;
      }
    }
    faultIndex = at ?? graded.length - 1;
  } else {
    lit = result.overall === "correct" && firstBad < 0;
    if (!lit) faultIndex = firstBad >= 0 ? firstBad : graded.length - 1;
  }

  const contacts: RungContact[] = graded.map((row, i) => {
    const state: StepState =
      faultIndex === undefined || i < faultIndex ? "closed" : i === faultIndex ? "fault" : "unpowered";
    return {
      position: i + 1,
      stepLabel: labelOf(row),
      ...(row.pickText !== undefined ? { pickText: row.pickText } : {}),
      ...(row.kind === "step" && row.forkSentence !== undefined ? { forkSentence: row.forkSentence } : {}),
      state,
    };
  });

  const model: { -readonly [K in keyof RungModel]: RungModel[K] } = { contacts, lit };
  if (faultIndex !== undefined) {
    model.fault = { position: faultIndex + 1, stepLabel: labelOf(graded[faultIndex] as GradedRow) };
    const rightPick =
      context !== undefined && found !== undefined && depths !== undefined
        ? rightPickAt(graded[faultIndex] as GradedRow, depths[faultIndex]!.depth, context, found.tree)
        : undefined;
    if (rightPick !== undefined) model.rightPick = rightPick;
  }
  return model;
}

function rightPickAt(
  row: GradedRow,
  depth: number,
  context: RungContext,
  tree: ReturnType<typeof treeFor>,
): RightPick | undefined {
  if (row.kind === "extra") return undefined;
  if (row.kind === "step" && row.synthetic) return undefined;
  const options = optionsAt(tree, context.picks.slice(0, depth), depth);
  if (options === undefined) return undefined;
  const correct = options.filter((o) => o.role === "correct");
  if (correct.length !== 1) return undefined;
  const node = correct[0] as OptionNode;
  const why = node.why !== undefined && node.why !== "" ? node.why : undefined;
  return { text: resolveDisplay(node, context.names).text, ...(why !== undefined ? { why } : {}) };
}

/** A path row of the Guided end screen: everything but the display-only row line. */
export type PathPickRow = Exclude<PathRow, { kind: "row-line" }>;

/**
 * The contacts of the Guided end screen: one closed contact for each accepted pick, in click
 * order. The row line is not a contact.
 */
export function pathContacts(
  rows: readonly PathRow[],
  labelOf: (row: PathPickRow) => string,
): readonly RungContact[] {
  return rows
    .filter((r): r is PathPickRow => r.kind !== "row-line")
    .map((row, i) => ({
      position: i + 1,
      stepLabel: labelOf(row),
      pickText: row.pickText,
      state: "closed" as const,
    }));
}

/**
 * The contacts of a running drill screen, one for each click in click order. The two clicks of
 * the Index step are two contacts.
 *
 * Timed: one open contact for each pick made, so the rung shows no verdict before the answer is
 * checked. Guided: one closed contact for each accepted pick, and one open contact with no pick
 * for the click that awaits a pick. A wrong pick is never accepted, so it leaves that open
 * contact as it was.
 */
export function pendingContacts(
  flow: FlowView,
  mode: "timed" | "guided",
  labelOf: (label: StepLabel) => string,
  textOf: (click: ClickView) => string | undefined,
): readonly RungContact[] {
  const out: RungContact[] = [];
  for (const step of flow.steps) {
    for (const click of step.clicks) {
      const picked = click.selected !== undefined;
      if (!picked && mode === "timed") continue;
      const pickText = picked ? textOf(click) : undefined;
      out.push({
        position: out.length + 1,
        stepLabel: labelOf(step.label),
        ...(pickText !== undefined ? { pickText } : {}),
        state: mode === "guided" && picked ? "closed" : "open",
      });
    }
  }
  return out;
}
