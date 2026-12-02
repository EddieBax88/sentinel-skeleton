import { FIXED } from "../copy/strings";
import type { BuildMode, FilteredEntry } from "../logic/filterCalculators";
import { RadioChoice } from "./RadioChoice";

export interface CalculatorPickerProps {
  /** Entries already passed through the filter, in registry order. */
  entries: readonly FilteredEntry[];
  /** Id of the selected Calculator. */
  value: string;
  onChange: (id: string) => void;
  /** The Draft badge shows only outside production. */
  buildMode: BuildMode;
}

/** Lists the filtered Calculators in the order given. Draft badge in development and test builds. */
export function CalculatorPicker({ entries, value, onChange, buildMode }: CalculatorPickerProps) {
  const showBadge = buildMode !== "production";
  return (
    <RadioChoice<string>
      label="Calculator"
      options={entries.map(({ entry, draft }) => ({
        value: entry.plugin.id,
        label: showBadge && draft ? `${entry.plugin.label} (${FIXED.draftBadge})` : entry.plugin.label,
      }))}
      value={value}
      onChange={onChange}
      variant="segmented"
    />
  );
}

export default CalculatorPicker;
