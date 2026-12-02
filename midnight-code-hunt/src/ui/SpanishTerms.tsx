import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import type { LearnerResult } from "@sentinel/skeleton-core";
import { FIXED, PROSE } from "../copy/strings";
import {
  lookupDisplayed,
  packLanguage,
  readSpanishChoice,
  writeSpanishChoice,
  type ChoiceStorage,
} from "../logic/spanishTerms";
import { GAP_CLASS, TARGET_CLASS } from "./layout";

/**
 * Spanish Book Terms.
 *
 * The provider owns the on/off state. It reads the saved choice once, when it first renders,
 * and writes only when setOn is called. Only the picker control calls setOn. Every other screen
 * reads the in-memory value and never touches storage.
 */
export interface SpanishTermsValue {
  readonly on: boolean;
  /** The pack's language tag, read at run time. Empty when no provider is mounted. */
  readonly language: string;
  lookup(text: string): LearnerResult;
  setOn(next: boolean): void;
  /** Shows the setting without saving it. The demo uses it, then puts the learner's choice back. */
  preview(next: boolean): void;
}

const NO_WORDING: LearnerResult = Object.freeze({ found: false as const });

/** Default when no provider is mounted: off, no lookup, nothing written. */
const OFF_VALUE: SpanishTermsValue = {
  on: false,
  language: "",
  lookup: () => NO_WORDING,
  setOn: () => {},
  preview: () => {},
};

const SpanishTermsContext = createContext<SpanishTermsValue>(OFF_VALUE);

/** Same access rule as the best-times store: denied or missing storage means in-memory only. */
function browserStorage(): ChoiceStorage | undefined {
  try {
    return typeof window !== "undefined" ? window.localStorage : undefined;
  } catch {
    return undefined;
  }
}

export interface SpanishTermsProviderProps {
  children: ReactNode;
  /** Test seam. Defaults to the browser storage. */
  storage?: ChoiceStorage;
  /** Test seam. Defaults to the lookup over the shipped pack. */
  lookup?: (text: string) => LearnerResult;
  /** Test seam. Defaults to the shipped pack's language tag. */
  language?: string;
}

export function SpanishTermsProvider({
  children,
  storage,
  lookup,
  language,
}: SpanishTermsProviderProps) {
  const [store] = useState<ChoiceStorage | undefined>(() => storage ?? browserStorage());
  const [on, setOnState] = useState<boolean>(() => readSpanishChoice(store));

  const setOn = useCallback(
    (next: boolean) => {
      setOnState(next);
      writeSpanishChoice(store, next);
    },
    [store],
  );

  const preview = useCallback((next: boolean) => setOnState(next), []);

  const value = useMemo<SpanishTermsValue>(
    () => ({
      on,
      language: language ?? packLanguage,
      lookup: lookup ?? lookupDisplayed,
      setOn,
      preview,
    }),
    [on, language, lookup, setOn, preview],
  );

  return <SpanishTermsContext.Provider value={value}>{children}</SpanishTermsContext.Provider>;
}

export function useSpanishTerms(): SpanishTermsValue {
  return useContext(SpanishTermsContext);
}

/**
 * The picker control: one native checkbox named by the fixed label, then the three founder
 * lines. Rendered as direct children of the picker section, outside the drill list.
 */
export function SpanishTermsControl() {
  const { on, setOn } = useSpanishTerms();
  return (
    <>
      <label className={`${TARGET_CLASS} inline-flex self-start items-center ${GAP_CLASS}`}>
        <input
          type="checkbox"
          checked={on}
          onChange={(event) => setOn(event.target.checked)}
          className="h-5 w-5 accent-primary"
        />
        {FIXED.spanishBookTerms}
      </label>
      <p>{PROSE.spanishWordingNote}</p>
      <p>{PROSE.spanishEditionNote}</p>
      <p>{PROSE.spanishScopeNote}</p>
    </>
  );
}

/** Read-only reminder. The fixed label and nothing else, only while the feature is on. */
export function SpanishTermsIndicator() {
  const { on } = useSpanishTerms();
  if (!on) return null;
  return <p className="text-muted">{FIXED.spanishBookTerms}</p>;
}

/**
 * Shows an English text. While the feature is on and the lookup returns a wording result,
 * the English text is followed by a space, the wording, a space, and the edition label.
 * With no wording result this returns the bare string and adds nothing.
 *
 * The optional `suffix` closes the English line (a period, for example). It is joined to the
 * English text as one string, so it sits before the wording and the label, and the lookup still
 * sees the English text alone. With no suffix the output is exactly what it was without the prop.
 *
 * The language tag sits on the wording element only. The wording and the label come from the
 * lookup result at run time. No part of either is typed here.
 */
export function TermText({ text, suffix = "" }: { text: string; suffix?: string }): ReactNode {
  const { on, language, lookup } = useSpanishTerms();
  const line = `${text}${suffix}`;
  if (!on) return line;
  let result: LearnerResult;
  try {
    result = lookup(text);
  } catch {
    return line;
  }
  if (!("wording" in result)) return line;
  return (
    <>
      {line}
      {" "}
      <span lang={language} className="block text-sm text-muted">
        {result.wording}
      </span>
      {" "}
      <span className="block w-fit whitespace-nowrap rounded-full border border-hairline bg-plate px-2 font-label text-sm uppercase text-muted">
        {result.editionLabel}
      </span>
    </>
  );
}
