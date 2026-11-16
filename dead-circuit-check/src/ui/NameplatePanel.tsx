import { UNITS } from "../copy/strings";
import { formatWithUnit } from "../logic/format";

// Table current and nameplate current side by side. Informational only: no warning,
// no red, no status. The nameplate value is never used in any calculation.

export interface NameplatePanelProps {
  /** Motor full-load current from the Data_Set table, in amps. */
  tableCurrent: number;
  /** Nameplate current the user typed, in amps. */
  nameplate: number;
}

export function NameplatePanel({ tableCurrent, nameplate }: NameplatePanelProps) {
  return (
    <section
      aria-labelledby="nameplate-panel-heading"
      data-testid="nameplate-panel"
      className="flex flex-col gap-2"
    >
      <h3 id="nameplate-panel-heading" className="text-base font-semibold text-ink">
        Table current and nameplate current
      </h3>
      <dl className="grid grid-cols-2 gap-3">
        <div data-testid="table-current">
          <dt className="text-sm text-ink">Table current</dt>
          <dd className="font-semibold text-ink">{formatWithUnit(tableCurrent, UNITS.current)}</dd>
        </div>
        <div data-testid="nameplate-current">
          <dt className="text-sm text-ink">Nameplate current</dt>
          <dd className="font-semibold text-ink">{formatWithUnit(nameplate, UNITS.current)}</dd>
        </div>
      </dl>
    </section>
  );
}
