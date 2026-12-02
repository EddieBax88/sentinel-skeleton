import { GhostSays } from "@sentinel/ghost-voltage";
import { useMemo, useState } from "react";
import { FIXED, PROSE } from "../copy/strings";
import type { BuildMode, DrillEntry } from "../logic/filterDrills";
import { guidedPathRows } from "../logic/guided";
import { searchDrills } from "../logic/searchDrills";
import { rightPicks } from "../logic/rightPicks";
import { pathContacts } from "../logic/rung";
import { formatTime } from "../logic/timer";
import { METHOD_LABELS, METHOD_ORDER } from "../model/methods";
import { GAP_CLASS, STACK_CLASS, TARGET_CLASS } from "./layout";
import { useBestTimes, useNames } from "./providers";
import { RungReplay } from "./RungReplay";
import { SpanishTermsControl } from "./SpanishTerms";
import { labelOfPathRow } from "./stepLabels";

export type DrillMode = "guided" | "timed";

/** The founder's pick for the "Try a Guided drill" button (book-map requirements, decision D6). */
export const TRY_DRILL_ID = "box-fill-4-square";

export interface DrillPickerProps {
  entries: readonly DrillEntry[];
  buildMode: BuildMode;
  onOpen: (drillId: string, mode: DrillMode) => void;
  /** Opens the Try_Drill's Guided screen with Ghost Voltage's run started (founder change of Dec 1, 2026). */
  onWatch?: () => void;
}

const MODES: readonly { mode: DrillMode; text: string }[] = [
  { mode: "guided", text: FIXED.modeGuided },
  { mode: "timed", text: FIXED.modeTimed },
];

const labelId = (drillId: string) => `drill-label-${drillId}`;

/**
 * Lists the filtered drills. Each drill shows its label, badges, and best times,
 * then two native <button>s: Guided first, Timed second. Each button's accessible
 * name is its own text plus the drill label. The wrapping Shell (and its <h1>)
 * is supplied by App.
 */
export function DrillPicker({ entries, buildMode, onOpen, onWatch }: DrillPickerProps) {
  const store = useBestTimes();
  const isProduction = buildMode === "production";
  const emptyMessage = isProduction ? PROSE.pickerComingSoon : PROSE.pickerNoDrillsDev;
  const names = useNames();
  const [demoLit, setDemoLit] = useState(false);
  // The typed search text. It is not saved on the device and it narrows only the list below the box.
  const [typed, setTyped] = useState("");
  const shown = useMemo(() => searchDrills(entries, typed), [entries, typed]);

  // The demo plays the Try_Drill's own right path, taken from the drill library.
  const tryEntry = entries.find((e) => e.drill.def.id === TRY_DRILL_ID);
  const demoContacts = useMemo(() => {
    if (tryEntry === undefined) return [];
    const found = rightPicks(tryEntry.drill);
    if (found === null) return [];
    return pathContacts(guidedPathRows(tryEntry.drill, found.method, found.picks, names), labelOfPathRow);
  }, [tryEntry, names]);

  return (
    <section className={STACK_CLASS} aria-label={FIXED.pickerHeading}>
      <div className="mch-hero">
        <div className={`mch-hero-copy ${STACK_CLASS}`}>
          <p className="mch-lead">{PROSE.pickerBenefit}</p>
          <p className="mch-note">{PROSE.pickerNecNote}</p>
          {tryEntry !== undefined ? (
            <button
              type="button"
              onClick={() => onOpen(TRY_DRILL_ID, "guided")}
              className={`mch-try ${TARGET_CLASS} self-start rounded bg-primary px-4 py-2 font-label font-semibold text-night`}
            >
              {FIXED.tryGuidedButton}
            </button>
          ) : null}
          {tryEntry !== undefined && onWatch !== undefined ? (
            <button
              type="button"
              onClick={onWatch}
              className={`mch-watch ${TARGET_CLASS} self-start rounded border-2 border-muted px-4 py-2 font-label font-semibold`}
            >
              {FIXED.watchGhostButton}
            </button>
          ) : null}
        </div>
        <GhostSays name={FIXED.ghostName} mood={demoLit ? "proud" : "idle"} line={demoLit ? 1 : 0} className="mch-hero-say">
          <p className="mch-bubble">{PROSE.heroBubble}</p>
        </GhostSays>
      </div>
      {demoContacts.length > 0 ? (
        <RungReplay autoplay onLit={setDemoLit} contacts={demoContacts} />
      ) : null}
      <p className="mch-stat">
        {PROSE.heroStat} <span className="mch-stat-source">{FIXED.heroStatSource}</span>
      </p>
      <SpanishTermsControl />
      {entries.length === 0 ? (
        <p role="status">{emptyMessage}</p>
      ) : (
        <>
          <h2 className="mch-list-heading font-label text-ink">{FIXED.pickerHeading}</h2>
          <input
            type="search"
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            placeholder={FIXED.drillSearch}
            aria-label={FIXED.drillSearch}
            autoComplete="off"
            spellCheck={false}
            className="mch-search"
          />
          {shown.length === 0 ? (
            <p role="status" className="mch-no-match">
              {PROSE.noDrillMatch}
            </p>
          ) : (
          <ul className={`mch-cards ${STACK_CLASS}`}>
            {shown.map(({ drill, draft }) => {
              const { id, label, movedFrom } = drill.def;
              const times = METHOD_ORDER.flatMap((method) => {
                const best = store.get(id, method);
                return best === undefined ? [] : [{ method, best }];
              });
              return (
                <li key={id} className={`mch-card ${STACK_CLASS}`}>
                  <span id={labelId(id)} className="mch-card-label font-semibold">
                    {label}
                  </span>
                  {!isProduction && draft ? <span>{FIXED.draftBadge}</span> : null}
                  {movedFrom !== undefined ? <span className="mch-card-note">{FIXED.movedLabel}</span> : null}
                  {times.length > 0 ? (
                    <ul className="flex flex-col gap-1">
                      {times.map(({ method, best }) => (
                        <li key={method}>
                          {METHOD_LABELS[method]}: {FIXED.bestTimeLabel} {formatTime(best)}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                  <div className={`mch-modes flex flex-row ${GAP_CLASS}`}>
                    {MODES.map(({ mode, text }) => {
                      const buttonId = `drill-${mode}-${id}`;
                      return (
                        <button
                          key={mode}
                          id={buttonId}
                          type="button"
                          aria-labelledby={`${buttonId} ${labelId(id)}`}
                          data-mode={mode}
                          onClick={() => onOpen(id, mode)}
                          className={`mch-mode ${TARGET_CLASS}`}
                        >
                          {text}
                        </button>
                      );
                    })}
                  </div>
                </li>
              );
            })}
          </ul>
          )}
        </>
      )}
    </section>
  );
}

export default DrillPicker;
