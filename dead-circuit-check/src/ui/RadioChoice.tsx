import { useId, useRef } from "react";
import type { KeyboardEvent, ReactNode } from "react";
import { TARGET_CLASS } from "./layout";

export interface RadioChoiceOption<T extends string = string> {
  value: T;
  label: string;
  /** Optional one-line helper text shown under the label. */
  description?: string;
  /** Optional decorative icon (should be aria-hidden). When set, it replaces the visible label text. */
  icon?: ReactNode;
  /** Accessible name for the choice. Needed when `icon` replaces the visible label. */
  ariaLabel?: string;
  /** Tooltip text. */
  title?: string;
}

export interface RadioChoiceProps<T extends string = string> {
  /** Visible label for the group. */
  label: string;
  options: readonly RadioChoiceOption<T>[];
  value: T;
  onChange: (value: T) => void;
}

/**
 * Radio group with a visible label. Roving focus stop on the selected choice.
 * Arrow keys move and select with wrap; Space or Enter selects.
 * The selected choice shows a check mark in addition to color.
 */
export function RadioChoice<T extends string = string>({
  label,
  options,
  value,
  onChange,
}: RadioChoiceProps<T>) {
  const labelId = useId();
  const refs = useRef<Array<HTMLDivElement | null>>([]);
  const selectedIndex = options.findIndex((o) => o.value === value);
  // Fall back to the first choice as the focus stop when nothing matches.
  const tabIndexStop = selectedIndex >= 0 ? selectedIndex : 0;

  function move(from: number, step: 1 | -1) {
    const n = options.length;
    if (n === 0) return;
    const next = (from + step + n) % n;
    const opt = options[next];
    if (opt === undefined) return;
    onChange(opt.value);
    refs.current[next]?.focus();
  }

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>, index: number) {
    switch (e.key) {
      case "ArrowRight":
      case "ArrowDown":
        e.preventDefault();
        move(index, 1);
        break;
      case "ArrowLeft":
      case "ArrowUp":
        e.preventDefault();
        move(index, -1);
        break;
      case " ":
      case "Enter": {
        e.preventDefault();
        const opt = options[index];
        if (opt !== undefined) onChange(opt.value);
        break;
      }
      default:
        break;
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <span id={labelId} className="font-semibold text-ink">
        {label}
      </span>
      <div
        role="radiogroup"
        aria-labelledby={labelId}
        className="flex flex-col gap-2 sm:flex-row"
      >
        {options.map((opt, i) => {
          const checked = opt.value === value;
          return (
            <div
              key={opt.value}
              ref={(el) => {
                refs.current[i] = el;
              }}
              role="radio"
              aria-checked={checked}
              {...(opt.ariaLabel !== undefined ? { "aria-label": opt.ariaLabel } : {})}
              {...(opt.title !== undefined ? { title: opt.title } : {})}
              tabIndex={i === tabIndexStop ? 0 : -1}
              onClick={() => onChange(opt.value)}
              onKeyDown={(e) => onKeyDown(e, i)}
              className={`flex ${TARGET_CLASS} flex-1 cursor-pointer flex-col gap-1 rounded-md border-2 bg-surface px-4 py-2 text-ink focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                checked ? "border-primary" : "border-muted"
              }`}
            >
              <span className="flex items-center gap-2 font-semibold">
                <span
                  aria-hidden="true"
                  data-testid="radio-check"
                  className="inline-block w-5 text-primary-text"
                >
                  {checked ? "\u2713" : ""}
                </span>
                {opt.icon !== undefined ? opt.icon : <span>{opt.label}</span>}
              </span>
              {opt.description !== undefined ? (
                <span className="text-sm text-muted">{opt.description}</span>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default RadioChoice;
