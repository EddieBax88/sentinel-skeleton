import { useState } from "react";
import { FIXED } from "../copy/strings";
import { RadioChoice } from "./RadioChoice";
import {
  METHOD_LABELS,
  availableMethods,
  defaultMethod,
  rowsFor,
  type Method,
} from "../logic/trailSets";
import { isDraft, type AnyDataSet, type BuildMode } from "../logic/filterCalculators";

export interface TrailPanelProps {
  dataSet: AnyDataSet;
  /** Build mode. The unconfirmed label shows for a Draft Calculator outside production. */
  buildMode: BuildMode;
}

const KEYWORD_NAME = "Keyword";

function levelName(level: string): string {
  return level.charAt(0).toUpperCase() + level.slice(1);
}

/** Shows where a rule lives in the code book, for the selected Method. */
export function TrailPanel({ dataSet, buildMode }: TrailPanelProps) {
  const set = dataSet.trails;
  const methods = availableMethods(set);
  const [chosen, setChosen] = useState<Method>(defaultMethod(set));
  const method: Method = methods.includes(chosen) ? chosen : defaultMethod(set);
  const rows = rowsFor(set, method);
  const showUnconfirmed = buildMode !== "production" && isDraft(dataSet);

  return (
    <section aria-labelledby="trail-panel-heading" className="flex flex-col gap-3">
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
        onChange={setChosen}
      />
      <ol className="flex flex-col gap-1">
        {rows.map((row, i) => (
          <li key={`${row.kind === "keyword" ? "keyword" : row.level}-${i}`} data-testid="trail-row">
            <span className="font-semibold">
              {row.kind === "keyword" ? KEYWORD_NAME : levelName(row.level)}
            </span>
            {": "}
            <span>{row.answer}</span>
          </li>
        ))}
      </ol>
      <p data-testid="trail-hint">{dataSet.hint}</p>
      <p data-testid="trail-citation">{dataSet.citation}</p>
    </section>
  );
}

export default TrailPanel;
