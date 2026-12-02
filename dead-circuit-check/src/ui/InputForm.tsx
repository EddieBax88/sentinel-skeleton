import { useId } from "react";
import type { ChangeEvent } from "react";
import type { CalcInput } from "@sentinel/skeleton-core";
import type { FieldMeta, Fields } from "../logic/fields";
import { CountGrid, type CountGridSpec } from "./CountGrid";
import { TARGET_CLASS } from "./layout";

export interface InputFormProps {
  /** Input descriptors from the Calculator plug-in, in display order. */
  inputs: readonly CalcInput[];
  /** Label, unit, and optional flag per input name. */
  meta: Readonly<Record<string, FieldMeta>>;
  fields: Fields;
  /** Optional display labels for select options: name, then option key. */
  optionLabels?: Readonly<Record<string, Readonly<Record<string, string>>>>;
  /** Invalid-input message to show next to the named input. */
  error?: { field: string; message: string } | null;
  /** When set, the inputs it names are drawn as one Count_Grid where the first of them would be. */
  grid?: CountGridSpec;
  onChange: (name: string, value: string) => void;
}

const CONTROL_CLASS = `${TARGET_CLASS} rounded-md border-2 border-muted bg-panel px-3 py-2 text-ink focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary`;

/**
 * One control per input descriptor. Each control has a visible label, unit text,
 * and an error message tied to it with aria-describedby.
 */
export function InputForm({
  inputs,
  meta,
  fields,
  optionLabels,
  error,
  grid,
  onChange,
}: InputFormProps) {
  const base = useId();
  const cellNames = new Set(grid ? grid.groups.flatMap((g) => grid.sizes.map((s) => grid.fieldName(g.id, s.key))) : []);
  const firstCell = inputs.findIndex((input) => cellNames.has(input.name));

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => e.preventDefault()}
      noValidate
    >
      {inputs.map((input, i) => {
        if (grid && cellNames.has(input.name)) {
          return i === firstCell ? (
            <CountGrid key="count-grid" spec={grid} meta={meta} fields={fields} error={error ?? null} onChange={onChange} />
          ) : null;
        }
        const m = meta[input.name];
        const label = m?.label ?? input.name;
        const unit = m?.unit ?? "";
        const id = `${base}-in-${i}`;
        const unitId = `${id}-unit`;
        const errId = `${id}-err`;
        const message = error && error.field === input.name ? error.message : null;
        const describedBy =
          [unit ? unitId : null, message ? errId : null].filter(Boolean).join(" ") || undefined;
        const raw = fields[input.name];
        const value = raw === undefined ? "" : String(raw);
        const common = {
          id,
          "aria-describedby": describedBy,
          "aria-invalid": message ? true : undefined,
        } as const;

        let control;
        if (input.type === "select") {
          control = (
            <select
              {...common}
              value={value}
              className={CONTROL_CLASS}
              onChange={(e: ChangeEvent<HTMLSelectElement>) => onChange(input.name, e.target.value)}
            >
              {m?.optional || value === "" ? <option value="" /> : null}
              {(input.options ?? []).map((opt) => (
                <option key={opt} value={opt}>
                  {optionLabels?.[input.name]?.[opt] ?? opt}
                </option>
              ))}
            </select>
          );
        } else {
          control = (
            <input
              {...common}
              type={input.type === "number" ? "number" : "text"}
              inputMode={input.type === "number" ? (/^(conductors|devices|grounds)\./.test(input.name) ? "numeric" : "decimal") : undefined}
              value={value}
              className={`${CONTROL_CLASS} w-full max-w-[12rem]`}
              onChange={(e: ChangeEvent<HTMLInputElement>) => onChange(input.name, e.target.value)}
            />
          );
        }

        return (
          <div key={input.name} className="flex flex-col gap-1">
            <label htmlFor={id} className="font-semibold text-ink">
              {label}
              {m?.optional ? <span className="font-normal text-muted"> (optional)</span> : null}
            </label>
            <div className="flex items-center gap-2">
              {control}
              {unit ? (
                <span id={unitId} className="text-muted">
                  {unit}
                </span>
              ) : null}
            </div>
            {message ? (
              <p
                id={errId}
                className="rounded-md border-2 border-ink px-3 py-1 text-ink"
              >
                <span aria-hidden="true">{"\u26A0 "}</span>
                {message}
              </p>
            ) : null}
          </div>
        );
      })}
    </form>
  );
}

export default InputForm;
