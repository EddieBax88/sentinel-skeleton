import { useId } from "react";
import type { ChangeEvent } from "react";
import type { FieldMeta, Fields } from "../logic/fields";
import { TARGET_CLASS } from "./layout";

export interface CountGridSpec {
  readonly groups: readonly { readonly id: string; readonly label: string; readonly unit: string }[];
  readonly sizes: readonly { readonly key: string; readonly label: string }[];
  /** The input name of one cell, for example "conductors.12-awg". */
  readonly fieldName: (groupId: string, sizeKey: string) => string;
}

export interface CountGridProps {
  readonly spec: CountGridSpec;
  readonly meta: Readonly<Record<string, FieldMeta>>;
  readonly fields: Fields;
  readonly error?: { field: string; message: string } | null;
  readonly onChange: (name: string, value: string) => void;
}

const CELL_CLASS = `${TARGET_CLASS} w-full rounded-md border-2 border-muted bg-panel px-3 py-2 text-ink focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary`;

/**
 * The count inputs of box fill as one grid: a row for each group, a cell for each size, built from the spec.
 * The size cells wrap inside their group's row, so a row stays one group at any width.
 */
export function CountGrid({ spec, meta, fields, error, onChange }: CountGridProps) {
  const base = useId();
  return (
    <div className="flex flex-col gap-4" data-testid="count-grid">
      {spec.groups.map((group) => {
        const rowId = `${base}-row-${group.id}`;
        const unitId = `${base}-unit-${group.id}`;
        const message = error && spec.sizes.some((s) => spec.fieldName(group.id, s.key) === error.field) ? error : null;
        const errId = `${base}-err-${group.id}`;
        return (
          <div
            key={group.id}
            role="group"
            aria-labelledby={rowId}
            data-count-row={group.id}
            className="flex flex-wrap gap-2"
          >
            <div className="flex w-full flex-col sm:w-36">
              <span id={rowId} className="font-semibold text-ink">
                {group.label}
              </span>
              {group.unit ? (
                <span id={unitId} className="text-sm text-muted">
                  {group.unit}
                </span>
              ) : null}
            </div>
            {spec.sizes.map((size) => {
              const name = spec.fieldName(group.id, size.key);
              const id = `${base}-${group.id}-${size.key}`;
              const failed = message !== null && message.field === name;
              const describedBy = [group.unit ? unitId : null, failed ? errId : null].filter(Boolean).join(" ") || undefined;
              const raw = fields[name];
              const range = meta[name]?.range;
              return (
                <div key={size.key} className="flex w-[5.5rem] flex-col gap-1" data-count-cell={name}>
                  <label htmlFor={id} className="text-sm text-ink">
                    <span className="sr-only">{`${group.label},`}</span>{" "}
                    <span>{size.label}</span>
                  </label>
                  <input
                    id={id}
                    type="number"
                    inputMode="decimal"
                    value={raw === undefined ? "" : String(raw)}
                    aria-describedby={describedBy}
                    aria-invalid={failed ? true : undefined}
                    {...(range ? { min: range.min, max: range.max } : {})}
                    className={CELL_CLASS}
                    onChange={(e: ChangeEvent<HTMLInputElement>) => onChange(name, e.target.value)}
                  />
                </div>
              );
            })}
            {message && spec.sizes.some((s) => spec.fieldName(group.id, s.key) === message.field) ? (
              <p id={errId} className="w-full rounded-md border-2 border-ink px-3 py-1 text-ink">
                <span aria-hidden="true">{"\u26A0 "}</span>
                {message.message}
              </p>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

export default CountGrid;
