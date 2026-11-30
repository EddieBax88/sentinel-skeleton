import { FIXED } from "../copy/strings";
import type { NodeLevel } from "../model/types";
import type { ClickView, FlowView, StepLabel } from "../logic/stepEngine";
import type { GradedRow, PathPickRow } from "../logic/rung";
import type { PathRow } from "../logic/guided";

const LEVEL_LABELS: Readonly<Record<string, string>> = {
  chapter: FIXED.stepChapter,
  annex: FIXED.stepAnnex,
  article: FIXED.stepArticle,
  part: FIXED.stepPart,
  section: FIXED.stepSection,
  table: FIXED.stepTable,
  row: FIXED.stepRow,
  index: FIXED.stepIndex,
};

const STEP_LABELS: Readonly<Record<StepLabel, string>> = {
  keyword: FIXED.stepKeyword,
  index: FIXED.stepIndex,
  chapter: FIXED.stepChapter,
  article: FIXED.stepArticle,
  part: FIXED.stepPart,
  section: FIXED.stepSection,
  table: FIXED.stepTable,
};

/** The step label of a node level, as the result screen shows the row of that level. */
export function labelOfLevel(level: NodeLevel): string {
  if (level === "keyword") return FIXED.stepKeyword;
  return LEVEL_LABELS[level] ?? level;
}

/** The step label of a graded row, as the result screen has always shown it. */
export function labelOfRow(row: GradedRow): string {
  if (row.kind === "keyword") return FIXED.stepKeyword;
  return LEVEL_LABELS[row.level] ?? row.level;
}

/** The step label text of a step-flow label key. */
export function labelOfStep(label: StepLabel): string {
  return STEP_LABELS[label];
}

/**
 * The first click of the flow that has no selected value, with its depth and the label the step
 * flow shows for it. The two clicks of the Index step have their own group labels. Undefined when
 * every click has a pick.
 */
export function openGroup(flow: FlowView): { depth: number; label: string } | undefined {
  for (const step of flow.steps) {
    for (let c = 0; c < step.clicks.length; c += 1) {
      const click = step.clicks[c] as ClickView;
      if (click.selected !== undefined) continue;
      if (step.label === "index") {
        return { depth: click.depth, label: c === 0 ? FIXED.indexEntryGroup : FIXED.indexNumberGroup };
      }
      return { depth: click.depth, label: labelOfStep(step.label) };
    }
  }
  return undefined;
}

/** The step label of a Guided path row: the label the result screen shows for that level. */
export function labelOfPathRow(row: PathRow): string {
  if (row.kind === "keyword") return FIXED.stepKeyword;
  if (row.kind === "row-line") return FIXED.rowLineLabel;
  return LEVEL_LABELS[row.level] ?? row.level;
}

/** Fills `{name}` placeholders of a stored string. */
export function fill(template: string, values: Readonly<Record<string, string | number>>): string {
  return template.replace(/\{([^{}]+)\}/g, (whole, key: string) => (key in values ? String(values[key]) : whole));
}
