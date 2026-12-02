import { useEffect, useMemo, useRef, useState } from "react";
import type { PluginRegistry } from "@sentinel/skeleton-core";
import { FIXED, LABELS, PROSE, SENTINEL_URL, type StatusRule } from "../copy/strings";
import type {
  BoxFillDataSet,
  ConduitFillDataSet,
  MotorDataSet,
} from "../data/types";
import { announcement, type PartState } from "../logic/announce";
import { motorNotes, toDiagramVM, type CalcOk, type DiagramKind } from "../logic/diagramModel";
import { parseFields as parseConduitFields, conduitFieldMeta } from "../logic/calc/conduitFill";
import { motorFieldMeta } from "../logic/calc/motor";
import type { CalcResult } from "../logic/calc/result";
import { CLAMP_CHOICES } from "../logic/calc/boxFill";
import type { BuildMode } from "../logic/filterCalculators";
import type { FieldMeta, Fields } from "../logic/fields";
import { sizeMarks } from "../logic/liveView";
import { resultRows, roundUpLine } from "../logic/resultRows";
import { firstPreset } from "../logic/presets";
import { summarize } from "../logic/rungModel";
import { ruleForPart, ruleForSet, statusWord } from "../logic/statusWords";
import { dataSetFor, listCalculators, type AnyDataSet, type CalcPluginFor } from "../logic/registry";
import { BoxDiagram } from "./diagrams/BoxDiagram";
import { ConduitDiagram } from "./diagrams/ConduitDiagram";
import { MotorDiagram } from "./diagrams/MotorDiagram";
import type { CountGridSpec } from "./CountGrid";
import { InputForm } from "./InputForm";
import { MotorNotes } from "./MotorNotes";
import { NameplatePanel } from "./NameplatePanel";
import { PageColumn } from "./PageColumn";
import { TARGET_CLASS } from "./layout";
import { PresetButtons, type PresetItem } from "./PresetButtons";
import { useAnnouncer } from "./providers";
import { Readout } from "./Readout";
import { TrailPanel } from "./TrailPanel";

export interface LiveCalculatorProps {
  /** Calculators are read from this registry only. */
  registry: PluginRegistry;
  /** Id of the Calculator to show. */
  calcId: string;
  buildMode: BuildMode;
}

// ---------------------------------------------------------------------------
// Data_Set shape helpers. Every label, count, and value comes from the Data_Set.
// ---------------------------------------------------------------------------

const BOX_GROUPS = [
  { group: "conductors", label: "Conductors" },
  { group: "devices", label: "Devices" },
  { group: "grounds", label: "Equipment grounds" },
] as const;

function kindOf(ds: AnyDataSet): DiagramKind {
  if ("boxes" in ds) return "box";
  if ("conduits" in ds) return "conduit";
  return "motor";
}

function boxMeta(ds: BoxFillDataSet): Record<string, FieldMeta> {
  const meta: Record<string, FieldMeta> = {
    box: { label: "Box", unit: "", optional: false },
    clamps: { label: "Clamps", unit: "", optional: false },
  };
  for (const { group, label } of BOX_GROUPS) {
    const declared = ds.ranges[group];
    for (const [key, size] of Object.entries(ds.conductorSizes)) {
      meta[`${group}.${key}`] = {
        label: `${label}, ${size.label}`,
        unit: ds.fieldUnits?.[group] ?? "",
        optional: true,
        ...(declared ? { range: { min: Math.max(0, declared.min), max: declared.max } } : {}),
      };
    }
  }
  return meta;
}

/** The Count_Grid of box fill, built from the Data_Set: one row for each group, one column for each size. */
function boxGrid(ds: BoxFillDataSet): CountGridSpec {
  return {
    groups: BOX_GROUPS.map(({ group, label }) => ({ id: group, label, unit: ds.fieldUnits?.[group] ?? "" })),
    sizes: Object.entries(ds.conductorSizes).map(([key, size]) => ({ key, label: size.label })),
    fieldName: (groupId, sizeKey) => `${groupId}.${sizeKey}`,
  };
}

/** The label and unit of every input of a Data_Set, as the Live calculator shows them. */
export function metaFor(ds: AnyDataSet): Record<string, FieldMeta> {
  const kind = kindOf(ds);
  if (kind === "box") return boxMeta(ds as BoxFillDataSet);
  if (kind === "conduit") return conduitFieldMeta(ds as ConduitFillDataSet);
  return motorFieldMeta(ds as MotorDataSet);
}

function labelsOf(map: Readonly<Record<string, { label: string }>>): Record<string, string> {
  return Object.fromEntries(Object.entries(map).map(([k, v]) => [k, v.label]));
}

function optionLabelsFor(ds: AnyDataSet): Record<string, Record<string, string>> {
  const kind = kindOf(ds);
  if (kind === "box") {
    const b = ds as BoxFillDataSet;
    return {
      box: labelsOf(b.boxes),
      clamps: { none: "None", present: "Present" },
    };
  }
  if (kind === "conduit") {
    return { conduit: labelsOf((ds as ConduitFillDataSet).conduits) };
  }
  const m = ds as MotorDataSet;
  return {
    motor: labelsOf(m.motors),
    voltage: labelsOf(m.voltages),
    phase: labelsOf(m.phases),
    chosenConductor: labelsOf(m.conductors),
    chosenBreaker: Object.fromEntries(Object.entries(m.breakerSizes).map(([k, v]) => [k, v.label])),
  };
}

const allKeysIn = (keys: Iterable<string>, map: Readonly<Record<string, unknown>>): boolean => {
  for (const k of keys) if (!(k in map)) return false;
  return true;
};

/** Fills every input. Returns null when the Preset points to an entry that is not in the Data_Set. */
export function presetItems(ds: AnyDataSet): PresetItem[] {
  const kind = kindOf(ds);
  if (kind === "box") {
    const b = ds as BoxFillDataSet;
    return Object.entries(b.presets).map(([id, p]) => {
      const ok =
        p.box in b.boxes &&
        (CLAMP_CHOICES as readonly string[]).includes(p.clamps) &&
        allKeysIn(Object.keys(p.conductors), b.conductorSizes) &&
        allKeysIn(Object.keys(p.devices), b.conductorSizes) &&
        allKeysIn(Object.keys(p.grounds), b.conductorSizes);
      if (!ok) return { id, label: p.label, fields: null, liveOnly: p.liveOnly };
      const fields: Record<string, string | number> = { box: p.box, clamps: p.clamps };
      for (const { group } of BOX_GROUPS) {
        for (const key of Object.keys(b.conductorSizes)) fields[`${group}.${key}`] = p[group][key] ?? 0;
      }
      return { id, label: p.label, fields, liveOnly: p.liveOnly };
    });
  }
  if (kind === "conduit") {
    const c = ds as ConduitFillDataSet;
    return Object.entries(c.presets).map(([id, p]) => {
      if (!(p.conduit in c.conduits) || !allKeysIn(Object.keys(p.conductors), c.conductors)) {
        return { id, label: p.label, fields: null, liveOnly: p.liveOnly };
      }
      const fields: Record<string, string | number> = { conduit: p.conduit };
      for (const key of Object.keys(c.conductors)) fields[`conductors.${key}`] = p.conductors[key] ?? 0;
      return { id, label: p.label, fields, liveOnly: p.liveOnly };
    });
  }
  const m = ds as MotorDataSet;
  return Object.entries(m.presets).map(([id, p]) => {
    const ok =
      p.motor in m.motors &&
      p.voltage in m.voltages &&
      p.phase in m.phases &&
      (p.chosenConductor === undefined || p.chosenConductor in m.conductors) &&
      (p.chosenBreaker === undefined || p.chosenBreaker in m.breakerSizes);
    if (!ok) return { id, label: p.label, fields: null, liveOnly: p.liveOnly };
    return {
      id,
      label: p.label,
      liveOnly: p.liveOnly,
      fields: {
        motor: p.motor,
        voltage: p.voltage,
        phase: p.phase,
        nameplate: p.sampleNameplate ?? "",
        chosenConductor: p.chosenConductor ?? "",
        chosenBreaker: p.chosenBreaker ?? "",
      },
    };
  });
}

function typedNumber(raw: string | number | undefined): number | null {
  if (raw === undefined) return null;
  if (typeof raw === "number") return Number.isFinite(raw) ? raw : null;
  const t = raw.trim();
  if (t === "") return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

/** Words for a status. The main fill result keeps its own wording; other rules use their own words. */
function statusWords(status: "within" | "over" | null, rule: StatusRule = "limit"): string {
  if (status === null) return "nothing to judge yet";
  if (rule === "limit") return status === "over" ? FIXED.statusOverLimit : FIXED.statusWithinLimit;
  return statusWord(rule, status);
}

function statusIcon(status: "within" | "over" | null): string {
  return status === "over" ? "\u2715" : status === "within" ? "\u2713" : "\u2013";
}

// ---------------------------------------------------------------------------
// Screen
// ---------------------------------------------------------------------------

/** Live calculator screen. Remounts its state when the Calculator changes. */
export function LiveCalculator(props: LiveCalculatorProps) {
  const plugin = listCalculators(props.registry).find((p) => p.id === props.calcId);
  const dataSet = dataSetFor(props.registry, props.calcId);
  if (!plugin || !dataSet) return null;
  return (
    <LiveBody
      key={props.calcId}
      plugin={plugin}
      dataSet={dataSet}
      buildMode={props.buildMode}
    />
  );
}

function LiveBody({
  plugin,
  dataSet,
  buildMode,
}: {
  plugin: CalcPluginFor;
  dataSet: AnyDataSet;
  buildMode: BuildMode;
}) {
  const announce = useAnnouncer();
  const presets = useMemo(() => presetItems(dataSet), [dataSet]);
  // The first Preset that has a button loads each time the Calculator is shown.
  const first = firstPreset(presets);
  const [fields, setFields] = useState<Fields>(() => first?.fields ?? {});
  const [activeId, setActiveId] = useState<string | null>(() => first?.id ?? null);
  const counter = useRef(first ? 1 : 0);
  // Held for the sweep: null shows the final state at once, a number is one Preset activation.
  const [sweepId, setSweepId] = useState<number | null>(() => (first ? 1 : null));
  const [touched, setTouched] = useState(false);

  const kind = kindOf(dataSet);
  const meta = useMemo(() => metaFor(dataSet), [dataSet]);
  const optionLabels = useMemo(() => optionLabelsFor(dataSet), [dataSet]);

  // Recomputed on every render, so it follows an input change in the same event turn.
  const result: CalcResult = plugin.calculate(fields);
  const ok: CalcOk | null = result.kind === "ok" ? result : null;
  const marks = sizeMarks(result);

  // Announce within/over changes through the shared live region.
  const prevParts = useRef<PartState[] | null>(null);
  const partStates: PartState[] = ok
    ? ok.parts
        .filter((p) => p.status !== null)
        .map((p) => ({
          key: p.id,
          label: p.label,
          state: p.status as "within" | "over",
          rule: ruleForPart(kind, p.id),
        }))
    : [];
  const signature = ok ? partStates.map((p) => `${p.key}:${p.state}`).join("|") : "invalid";
  useEffect(() => {
    if (!ok) return;
    const next = signature === "" ? [] : partStates;
    const message = announcement(prevParts.current, next);
    prevParts.current = next;
    if (message) announce(message);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature]);

  const setField = (name: string, value: string) => {
    setTouched(true);
    setFields((f) => ({ ...f, [name]: value }));
    setActiveId(null);
    setSweepId(null);
  };
  const applyPreset = (next: Fields, id: string) => {
    setTouched(true);
    setFields(next);
    setActiveId(id);
    counter.current += 1;
    setSweepId(counter.current);
  };

  // Reset: back to the first Preset, as when the Calculator opened.
  const reset = () => {
    setTouched(false);
    setFields(first?.fields ?? {});
    setActiveId(first?.id ?? null);
    counter.current += 1;
    setSweepId(first ? counter.current : null);
  };

  const inputNames = new Set(plugin.inputs.map((i) => i.name));
  const invalid = result.kind === "invalid" ? result : null;
  const fieldError =
    touched && invalid && invalid.field && inputNames.has(invalid.field)
      ? { field: invalid.field, message: invalid.message }
      : null;
  const generalMessage =
    touched && invalid && !fieldError ? invalid.message : null;

  const vm = ok ? toDiagramVM(ok, { kind, calcLabel: dataSet.calcLabel }) : null;

  let diagram = null;
  if (ok && vm) {
    if (kind === "box") {
      diagram = <BoxDiagram result={ok} calcLabel={dataSet.calcLabel} />;
    } else if (kind === "conduit") {
      const ds = dataSet as ConduitFillDataSet;
      const parsed = parseConduitFields(ds, fields);
      const counts = parsed.ok ? parsed.value.counts : {};
      diagram = (
        <ConduitDiagram
          vm={vm}
          allowedArea={ok.numbers.allowedArea ?? 0}
          conductors={Object.entries(ds.conductors)
            .filter(([key]) => (counts[key] ?? 0) > 0)
            .map(([key, c]) => ({
              key,
              label: c.label,
              count: counts[key] ?? 0,
              area: c.area.value,
            }))}
        />
      );
    } else {
      diagram = <MotorDiagram vm={vm} />;
    }
  }

  const rows = ok ? resultRows(kind, ok, dataSet) : [];
  const roundUp = ok && kind === "conduit" ? roundUpLine(ok, dataSet as ConduitFillDataSet) : null;

  const nameplate = typedNumber(fields.nameplate);
  const notes = kind === "motor" ? motorNotes(dataSet as MotorDataSet, nameplate) : null;
  const tableCurrent = ok?.numbers.tableCurrent;

  const readout = summarize(kind, result).meter;

  return (
    <div className="live flex w-full flex-col" data-live>
      <PageColumn>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2" data-testid="preset-row">
          <span className="text-sm font-semibold text-muted">{FIXED.examplesLabel}</span>
          <PresetButtons presets={presets} current={fields} onApply={applyPreset} activeId={activeId} />
          <button
            type="button"
            data-testid="reset-button"
            onClick={reset}
            className={`${TARGET_CLASS} rounded-md border-2 border-muted bg-panel px-4 font-semibold text-ink focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary`}
          >
            {FIXED.resetButton}
          </button>
        </div>
        {!touched && activeId === null ? <p className="text-muted">{PROSE.choosePreset}</p> : null}
      </PageColumn>
      <div className="mx-auto grid w-full max-w-6xl grid-cols-1 gap-6 px-4 py-4 lg:grid-cols-2" data-columns>
      <section aria-label="Inputs" className="flex flex-col gap-4 lg:col-start-1">
        <InputForm
          inputs={plugin.inputs}
          meta={meta}
          fields={fields}
          optionLabels={optionLabels}
          error={fieldError}
          onChange={setField}
          {...(kind === "box" ? { grid: boxGrid(dataSet as BoxFillDataSet) } : {})}
        />
      </section>

      <section
        aria-labelledby="live-result-heading"
        className="flex flex-col gap-4 rounded-lg border border-hairline bg-panel p-4 lg:col-start-2 lg:self-start"
        data-testid="result-card"
      >
        <h2 id="live-result-heading" className="text-lg font-semibold text-ink">
          Result
        </h2>
        <div className="pointer-events-none sticky top-0 z-10" data-readout-bar>
          <Readout reading={readout.reading} {...(readout.stateWord !== undefined ? { stateWord: readout.stateWord } : {})} />
        </div>

        {generalMessage ? (
          <p data-testid="live-invalid-message" className="rounded-md border-2 border-ink px-3 py-2 text-ink">
            <span aria-hidden="true">{"\u26A0 "}</span>
            {generalMessage}
          </p>
        ) : null}

        {ok && vm ? (
          <>
            <div data-testid="live-diagram">{diagram}</div>

            <ul data-testid="live-status" className="flex flex-col gap-1">
              {vm.parts
                .filter((p) => p.id !== "motor")
                .map((p) => (
                  <li
                    key={p.id}
                    data-testid={`live-status-${p.id}`}
                    data-state={p.state}
                    className={`font-semibold ${p.state === "over" ? "text-over" : "text-ink"}`}
                  >
                    <span aria-hidden="true">{statusIcon(p.state === "idle" ? null : p.state)} </span>
                    {p.label}: {statusWords(p.state === "idle" ? null : p.state, ruleForPart(kind, p.id))}
                  </li>
                ))}
            </ul>

            <dl data-testid="live-numbers" className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
              {rows.map((row) => (
                <div key={row.id} className="contents" data-testid={`live-row-${row.id}`}>
                  <dt className="text-muted">{row.label}</dt>
                  <dd className="font-semibold text-ink">{row.value}</dd>
                </div>
              ))}
            </dl>

            {roundUp !== null ? (
              <p data-testid="live-round-up" className="font-semibold text-ink">
                {roundUp}
              </p>
            ) : null}

            {Object.entries(marks).map(([set, list]) =>
              list.length > 0 && set in LABELS.sizeHeadings ? (
                <div key={set} data-testid={`live-sizes-${set}`} className="flex flex-col gap-1">
                  <h3 className="font-semibold text-ink">
                    {LABELS.sizeHeadings[set as keyof typeof LABELS.sizeHeadings]}
                  </h3>
                  {list.every((m) => m.status === "over") ? (
                    <p data-testid="live-no-size-fits" className="text-ink">
                      {PROSE.noSizeFits}
                    </p>
                  ) : null}
                  <ul className="flex flex-wrap gap-2">
                    {[...list]
                      .sort((a, b) => a.order - b.order)
                      .map((m) => (
                        <li
                          key={m.key}
                          data-testid="live-size-mark"
                          data-key={m.key}
                          data-status={m.status}
                          className={`rounded-md border-2 px-2 py-1 ${
                            m.status === "over" ? "border-over text-over" : "border-muted text-ink"
                          }`}
                        >
                          <span aria-hidden="true">{statusIcon(m.status)} </span>
                          {m.label}: {statusWords(m.status, ruleForSet(set))}
                        </li>
                      ))}
                  </ul>
                </div>
              ) : null,
            )}

            {notes && notes.showNameplatePanel && nameplate !== null && typeof tableCurrent === "number" ? (
              <NameplatePanel tableCurrent={tableCurrent} nameplate={nameplate} />
            ) : null}

            <p>
              <a
                data-testid="sentinel-link"
                href={SENTINEL_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center font-semibold text-primary-text underline"
              >
                {FIXED.sentinelLinkText}
              </a>
            </p>
          </>
        ) : null}

        {notes ? (
          <MotorNotes standingNote={notes.standingNote} breakerExplanation={notes.breakerExplanation} />
        ) : null}
      </section>
      </div>
      <TrailPanel dataSet={dataSet} buildMode={buildMode} calc={{ kind, result, sweepId, onMethodChange: () => setSweepId(null) }} />
      <p data-testid="study-aid-line" className="mx-auto w-full max-w-6xl px-4 pb-4 text-muted">
        {PROSE.studyAidLine}
      </p>
    </div>
  );
}

export default LiveCalculator;
