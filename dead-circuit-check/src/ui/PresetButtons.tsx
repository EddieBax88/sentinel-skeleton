import { useState } from "react";
import type { Fields } from "../logic/fields";
import { TARGET_CLASS } from "./layout";

export interface PresetItem {
  id: string;
  label: string;
  /**
   * The form values this Preset fills in, or null/undefined when the Preset
   * points to an entry that does not exist. Such a Preset gets no button.
   */
  fields: Fields | null | undefined;
  /** True: shown on the Live calculator only, never offered in Step_By_Step. */
  liveOnly?: boolean;
}

export interface PresetButtonsProps {
  presets: readonly PresetItem[];
  /** Current form values. The active mark clears as soon as any value differs from the applied Preset. */
  current: Fields;
  onApply: (fields: Fields, id: string) => void;
  /** When defined, overrides the internal applied Preset: the id to mark, or null for none. */
  activeId?: string | null;
}

function sameFields(a: Fields, b: Fields): boolean {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const k of keys) {
    if (String(a[k] ?? "") !== String(b[k] ?? "")) return false;
  }
  return true;
}

/**
 * A button per Preset with a visible label. The applied Preset shows a check
 * mark (not color alone) and aria-pressed until any input changes.
 */
export function PresetButtons({ presets, current, onApply, activeId: forcedActiveId }: PresetButtonsProps) {
  const [applied, setApplied] = useState<{ id: string; fields: Fields } | null>(null);
  const internalActiveId = applied && sameFields(applied.fields, current) ? applied.id : null;
  const activeId = forcedActiveId !== undefined ? forcedActiveId : internalActiveId;

  return (
    <div role="group" aria-label="Presets" className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
      {presets.map((p) => {
        const target = p.fields;
        if (!target) return null;
        const active = p.id === activeId;
        return (
          <button
            key={p.id}
            type="button"
            aria-pressed={active}
            onClick={() => {
              setApplied({ id: p.id, fields: target });
              onApply(target, p.id);
            }}
            className={`${TARGET_CLASS} flex cursor-pointer items-center gap-2 rounded-md border-2 bg-panel px-4 py-2 font-semibold text-ink focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary ${
              active ? "border-ink" : "border-muted"
            }`}
          >
            <span aria-hidden="true" data-testid="preset-active-mark" className="inline-block w-5 text-ink">
              {active ? "\u2713" : ""}
            </span>
            <span>{p.label}</span>
          </button>
        );
      })}
    </div>
  );
}

export default PresetButtons;
