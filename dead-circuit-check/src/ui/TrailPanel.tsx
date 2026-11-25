import { useState } from "react";
import { FIXED } from "../copy/strings";
import type { CalcResult } from "../logic/calc/result";
import type { DiagramKind } from "../logic/diagramModel";
import { buildRungModel } from "../logic/rungModel";
import { RadioChoice } from "./RadioChoice";
import { RungBand } from "./RungBand";
import { RungPanel } from "./RungPanel";
import {
  METHOD_LABELS,
  availableMethods,
  defaultMethod,
  rowsFor,
  type Method,
} from "../logic/trailSets";
import { isDraft, type AnyDataSet, type BuildMode } from "../logic/filterCalculators";

/** What the rung needs from the Live screen. */
export interface TrailCalc {
  readonly kind: DiagramKind;
  readonly result: CalcResult;
  /** null: draw the final state at once. A number: play the sweep. */
  readonly sweepId: number | null;
  /** Called when the Method changes. */
  readonly onMethodChange?: () => void;
}

export interface TrailPanelProps {
  dataSet: AnyDataSet;
  /** Build mode. The unconfirmed label shows for a Draft Calculator outside production. */
  buildMode: BuildMode;
  calc: TrailCalc;
}

/** Shows where a rule lives in the code book, for the selected Method. */
export function TrailPanel({ dataSet, buildMode, calc }: TrailPanelProps) {
  const set = dataSet.trails;
  const methods = availableMethods(set);
  const [chosen, setChosen] = useState<Method>(defaultMethod(set));
  const method: Method = methods.includes(chosen) ? chosen : defaultMethod(set);
  const rows = rowsFor(set, method);
  const showUnconfirmed = buildMode !== "production" && isDraft(dataSet);

  return (
    <section aria-labelledby="trail-panel-heading" className="flex w-full flex-col gap-2 pb-4" data-trail-panel>
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-4">
        <h2 id="trail-panel-heading" className="text-lg font-semibold text-ink">
          {FIXED.trailPanelHeading}
        </h2>
        {showUnconfirmed ? (
          <p data-testid="unconfirmed-trail" className="font-semibold text-ink">
            {FIXED.unconfirmedTrail}
          </p>
        ) : null}
        <RadioChoice<Method>
          label={FIXED.methodGroupLabel}
          options={methods.map((m) => ({ value: m, label: METHOD_LABELS[m] }))}
          value={method}
          onChange={(next) => {
            setChosen(next);
            calc.onMethodChange?.();
          }}
        />
      </div>
      <RungBand>
        <RungPanel model={buildRungModel({ kind: calc.kind, rows, result: calc.result })} sweepId={calc.sweepId} bookMap />
      </RungBand>
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-1 px-4">
        <p data-testid="trail-hint">{dataSet.hint}</p>
        <p data-testid="trail-citation">{dataSet.citation}</p>
      </div>
    </section>
  );
}

export default TrailPanel;
