import { useEffect, useMemo, useRef, useState } from "react";
import type { PluginRegistry } from "@sentinel/skeleton-core";
import { FIXED, PROSE, SENTINEL_URL } from "../copy/strings";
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
import { dataSetFor, listCalculators, type AnyDataSet, type CalcPluginFor } from "../logic/registry";
import { BoxDiagram } from "./diagrams/BoxDiagram";
import { ConduitDiagram } from "./diagrams/ConduitDiagram";
import { MotorDiagram } from "./diagrams/MotorDiagram";
import { InputForm } from "./InputForm";
import { MotorNotes } from "./MotorNotes";
import { NameplatePanel } from "./NameplatePanel";
import { PresetButtons, type PresetItem } from "./PresetButtons";
import { useAnnouncer } from "./providers";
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

function metaFor(ds: AnyDataSet): Record<string, FieldMeta> {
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
      if (!ok) return { id, label: p.label, fields: null };
      const fields: Record<string, string | number> = { box: p.box, clamps: p.clamps };
      for (const { group } of BOX_GROUPS) {
        for (const key of Object.keys(b.conductorSizes)) fields[`${group}.${key}`] = p[group][key] ?? 0;
      }
      return { id, label: p.label, fields };
    });
  }
  if (kind === "conduit") {
    const c = ds as ConduitFillDataSet;
    return Object.entries(c.presets).map(([id, p]) => {
      if (!(p.conduit in c.conduits) || !allKeysIn(Object.keys(p.conductors), c.conductors)) {
        return { id, label: p.label, fields: null };
      }
      const fields: Record<string, string | number> = { conduit: p.conduit };
      for (const key of Object.keys(c.conductors)) fields[`conductors.${key}`] = p.conductors[key] ?? 0;
      return { id, label: p.label, fields };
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
    if (!ok) return { id, label: p.label, fields: null };
    return {
      id,
      label: p.label,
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

function humanize(key: string): string {
  const spaced = key.replace(/([a-z0-9])([A-Z])/g, "$1 $2").replace(/[-_.]/g, " ");
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

function typedNumber(raw: string | number | undefined): number | null {
  if (raw === undefined) return null;
  if (typeof raw === "number") return Number.isFinite(raw) ? raw : null;
  const t = raw.trim();
  if (t === "") return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

function statusWords(status: "within" | "over" | null): string {
  if (status === "over") return FIXED.statusOverLimit;
  if (status === "within") return FIXED.statusWithinLimit;
  return "nothing to judge yet";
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
  const [fields, setFields] = useState<Fields>({});
  const [touched, setTouched] = useState(false);

  const kind = kindOf(dataSet);
  const meta = useMemo(() => metaFor(dataSet), [dataSet]);
  const optionLabels = useMemo(() => optionLabelsFor(dataSet), [dataSet]);
  const presets = useMemo(() => presetItems(dataSet), [dataSet]);

  // Recomputed on every render, so it follows an input change in the same event turn.
  const result: CalcResult = plugin.calculate(fields);
  const ok: CalcOk | null = result.kind === "ok" ? result : null;
  const marks = sizeMarks(result);

  // Announce within/over changes through the shared live region.
  const prevParts = useRef<PartState[] | null>(null);
  const partStates: PartState[] = ok
    ? ok.parts
        .filter((p) => p.status !== null)
        .map((p) => ({ key: p.id, label: p.label, state: p.status as "within" | "over" }))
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
  };
  const applyPreset = (next: Fields) => {
    setTouched(true);
    setFields(next);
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

  const nameplate = typedNumber(fields.nameplate);
  const notes = kind === "motor" ? motorNotes(dataSet as MotorDataSet, nameplate) : null;
  const tableCurrent = ok?.numbers.tableCurrent;

  return (
    <div className="flex flex-col gap-6">
      <section aria-label="Inputs" className="flex flex-col gap-4">
        <PresetButtons presets={presets} current={fields} onApply={applyPreset} />
        {!touched ? <p className="text-muted">{PROSE.choosePreset}</p> : null}
        <InputForm
          inputs={plugin.inputs}
          meta={meta}
          fields={fields}
          optionLabels={optionLabels}
          error={fieldError}
          onChange={setField}
        />
      </section>

      <section aria-labelledby="live-result-heading" className="flex flex-col gap-4">
        <h2 id="live-result-heading" className="text-lg font-semibold text-ink">
          Result
        </h2>

        {generalMessage ? (
          <p data-testid="live-invalid-message" className="rounded-md border-2 border-primary px-3 py-2 text-ink">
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
                    {p.label}: {statusWords(p.state === "idle" ? null : p.state)}
                  </li>
                ))}
            </ul>

            <dl data-testid="live-numbers" className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
              {Object.entries(ok.numbers).map(([name, value]) => (
                <div key={name} className="contents">
                  <dt className="text-muted">{humanize(name)}</dt>
                  <dd className="font-semibold text-ink">{value}</dd>
                </div>
              ))}
            </dl>

            {Object.entries(marks).map(([set, list]) =>
              list.length > 0 ? (
                <div key={set} data-testid={`live-sizes-${set}`} className="flex flex-col gap-1">
                  <h3 className="font-semibold text-ink">Sizes: {humanize(set)}</h3>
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
                          {m.label}: {statusWords(m.status)}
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

      <TrailPanel dataSet={dataSet} buildMode={buildMode} />

      <p data-testid="study-aid-line" className="text-muted">
        {PROSE.studyAidLine}
      </p>
    </div>
  );
}

export default LiveCalculator;
