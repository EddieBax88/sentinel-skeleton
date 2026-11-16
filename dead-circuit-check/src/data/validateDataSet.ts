// Data_Set validator. Pure. Imported by tests only; no production file imports it.
// Contains no NEC value.

import { validateCodeTrail } from "@sentinel/skeleton-core";
import { buildOptions, buildPools, type PoolEntry } from "../logic/options.js";
import type { BoxFillDataSet, ConduitFillDataSet, MotorDataSet } from "./types.js";

export type DataIssue = {
  /** The Data_Set's calcId (or "(unknown)"). */
  readonly dataSet: string;
  /** The entry the issue is about, e.g. "boxes.box-a.volume". */
  readonly entry: string;
  readonly message: string;
};

type AnyDataSet = BoxFillDataSet | ConduitFillDataSet | MotorDataSet;
type Rec = Record<string, unknown>;

const KEY_PATTERN = /^[a-z0-9-]{1,80}$/;

const isRec = (v: unknown): v is Rec => typeof v === "object" && v !== null && !Array.isArray(v);

/** `all` holds every Data_Set the option pools may draw from; it defaults to `[ds]`. */
export function validateDataSet(ds: AnyDataSet, all?: readonly AnyDataSet[]): DataIssue[] {
  const root = ds as unknown as Rec;
  const dataSet = typeof root.calcId === "string" && root.calcId.length > 0 ? root.calcId : "(unknown)";
  const issues: DataIssue[] = [];
  const add = (entry: string, message: string) => issues.push({ dataSet, entry, message });

  // --- Sourced values: anything with a `source` key must be a complete TableValue/Checked.
  const walk = (node: unknown, path: string): void => {
    if (Array.isArray(node)) {
      node.forEach((n, i) => walk(n, `${path}[${i}]`));
      return;
    }
    if (!isRec(node)) return;
    if ("source" in node) {
      if (typeof node.source !== "string" || node.source.trim().length === 0) {
        add(path, "source is empty");
      }
      if (typeof node.nfpa_checked !== "boolean") {
        add(path, "nfpa_checked is missing");
      }
      if (typeof node.value === "number" && !Number.isFinite(node.value)) {
        add(path, "value is not a finite number");
      }
      return;
    }
    for (const [k, v] of Object.entries(node)) walk(v, path ? `${path}.${k}` : k);
  };
  for (const [k, v] of Object.entries(root)) {
    if (k === "trails") continue;
    walk(v, k);
  }

  // --- Keys: format of every keyed map.
  const maps = (
    ["boxes", "conductorSizes", "conduits", "conductors", "motors", "voltages", "phases", "breakerSizes", "presets"] as const
  ).filter((m) => isRec(root[m]));
  for (const m of maps) {
    for (const k of Object.keys(root[m] as Rec)) {
      if (!KEY_PATTERN.test(k)) add(`${m}.${k}`, "key must be 1-80 characters of a-z, 0-9, and hyphen");
    }
  }

  const keysOf = (m: string): Set<string> => new Set(isRec(root[m]) ? Object.keys(root[m] as Rec) : []);
  const num = (v: unknown): number | undefined =>
    isRec(v) && typeof v.value === "number" ? v.value : undefined;

  // --- Duplicate key / tied order helpers.
  const checkTies = (label: string, items: { id: string; n: number | undefined }[]) => {
    const seen = new Map<number, string>();
    for (const { id, n } of items) {
      if (n === undefined || !Number.isFinite(n)) continue;
      const prior = seen.get(n);
      if (prior !== undefined) add(`${label}.${id}`, `tied order with ${prior} (${n})`);
      else seen.set(n, id);
    }
  };
  const rankList = (m: string, field: string, filter?: (e: Rec) => boolean) =>
    Object.entries(isRec(root[m]) ? (root[m] as Rec) : {})
      .filter(([, e]) => isRec(e) && (!filter || filter(e)))
      .map(([id, e]) => ({ id, n: num((e as Rec)[field]) }));

  // --- Presets pointing at missing keys.
  const checkRef = (preset: string, field: string, target: string, key: unknown) => {
    if (typeof key !== "string" || !keysOf(target).has(key)) {
      add(`presets.${preset}.${field}`, `points to missing key "${String(key)}" in ${target}`);
    }
  };
  const checkRefMap = (preset: string, field: string, target: string, map: unknown) => {
    if (!isRec(map)) return;
    for (const k of Object.keys(map)) {
      if (!keysOf(target).has(k)) add(`presets.${preset}.${field}.${k}`, `points to missing key "${k}" in ${target}`);
    }
  };
  const presets = isRec(root.presets) ? (root.presets as Record<string, Rec>) : {};

  if (isRec(root.boxes)) {
    // Box fill
    checkTies("boxes", rankList("boxes", "rank"));
    checkTies("conductorSizes", rankList("conductorSizes", "rank"));
    for (const [id, p] of Object.entries(presets)) {
      checkRef(id, "box", "boxes", p.box);
      checkRefMap(id, "conductors", "conductorSizes", p.conductors);
      checkRefMap(id, "devices", "conductorSizes", p.devices);
      checkRefMap(id, "grounds", "conductorSizes", p.grounds);
    }
  } else if (isRec(root.conduits)) {
    // Conduit fill: order is within one conduit type.
    const byType = new Map<string, { id: string; n: number | undefined }[]>();
    for (const [id, e] of Object.entries(root.conduits as Rec)) {
      if (!isRec(e)) continue;
      const t = String(e.conduitType);
      const list = byType.get(t) ?? [];
      list.push({ id, n: num(e.rank) });
      byType.set(t, list);
    }
    for (const list of byType.values()) checkTies("conduits", list);
    checkTies("conductors", rankList("conductors", "rank"));
    for (const [id, p] of Object.entries(presets)) {
      checkRef(id, "conduit", "conduits", p.conduit);
      checkRefMap(id, "conductors", "conductors", p.conductors);
    }
    const rules = root.rules;
    if (isRec(rules) && isRec(rules.roundUp)) {
      const t = num(rules.roundUp.threshold);
      if (t !== undefined && !(t >= 0 && t < 1)) {
        add("rules.roundUp.threshold", "round-up threshold must be 0 or more and below 1");
      }
    }
  } else if (isRec(root.motors)) {
    // Motor
    checkTies("conductors", rankList("conductors", "rank"));
    checkTies("breakerSizes", rankList("breakerSizes", "rating"));
    for (const [id, p] of Object.entries(presets)) {
      checkRef(id, "motor", "motors", p.motor);
      checkRef(id, "voltage", "voltages", p.voltage);
      checkRef(id, "phase", "phases", p.phase);
      if (p.chosenConductor !== undefined) checkRef(id, "chosenConductor", "conductors", p.chosenConductor);
      if (p.chosenBreaker !== undefined) checkRef(id, "chosenBreaker", "breakerSizes", p.chosenBreaker);
    }
    const rows = Array.isArray(root.tableCurrents) ? (root.tableCurrents as Rec[]) : [];
    const seenRows = new Set<string>();
    rows.forEach((r, i) => {
      if (!isRec(r)) return;
      const id = `tableCurrents[${i}]`;
      (["motor", "voltage", "phase"] as const).forEach((f) => {
        const target = f === "motor" ? "motors" : f === "voltage" ? "voltages" : "phases";
        if (typeof r[f] !== "string" || !keysOf(target).has(r[f] as string)) {
          add(`${id}.${f}`, `points to missing key "${String(r[f])}" in ${target}`);
        }
      });
      const combo = `${String(r.motor)}|${String(r.voltage)}|${String(r.phase)}`;
      if (seenRows.has(combo)) add(id, `duplicate key (motor, voltage, phase) ${combo}`);
      seenRows.add(combo);
    });
    const max = num(isRec(root.rules) ? root.rules.breakerScopeMax : undefined);
    if (max !== undefined && isRec(root.breakerSizes)) {
      for (const [id, e] of Object.entries(root.breakerSizes as Rec)) {
        const r = num(isRec(e) ? e.rating : undefined);
        if (r !== undefined && r > max) add(`breakerSizes.${id}.rating`, `rating ${r} is above breakerScopeMax ${max}`);
      }
    }
  }

  // --- Trails.
  const trails = isRec(root.trails) ? root.trails : {};
  for (const route of ["toc", "index"] as const) {
    const trail = trails[route];
    if (trail === undefined) {
      if (route === "toc") add("trails.toc", "Table of Contents trail is missing");
      continue;
    }
    const result = validateCodeTrail(trail as Parameters<typeof validateCodeTrail>[0]);
    if (!result.ok) {
      for (const f of result.failures) {
        add(`trails.${route}`, `trail failed validateCodeTrail for ${dataSet}: ${f.field}: ${f.message}`);
      }
    }
  }

  // --- Short picks: every multiple-choice pick needs at least one wrong option.
  addShortPickIssues(ds, all ?? [ds], dataSet, add);

  return issues;
}

type Pool = ReturnType<typeof buildPools>;

function addShortPickIssues(
  ds: AnyDataSet,
  all: readonly AnyDataSet[],
  id: string,
  add: (entry: string, message: string) => void,
): void {
  const root = ds as unknown as Rec;
  let pools: Pool;
  try {
    pools = buildPools(all as unknown as Parameters<typeof buildPools>[0], ds as unknown as Parameters<typeof buildPools>[1]);
  } catch {
    return;
  }
  const report = (stage: string, entry: string, correct: string, pool: PoolEntry[]) => {
    if (correct.trim().length === 0) return;
    if (buildOptions(correct, pool, `${id}|${entry}`).short) {
      add(entry, `short pick for ${id}, stage "${stage}": no wrong option for "${correct}"`);
    }
  };

  // Find the rule: keyword and each trail step.
  const trails = isRec(root.trails) ? root.trails : {};
  for (const route of ["toc", "index"] as const) {
    const t = trails[route] as { keyword?: unknown; legs?: unknown } | undefined;
    if (!isRec(t)) continue;
    if (typeof t.keyword === "string") {
      report("Find the rule", `trails.${route}.keyword`, t.keyword, pools.keyword(route));
    }
    if (!Array.isArray(t.legs)) continue;
    t.legs.forEach((leg, li) => {
      if (!Array.isArray(leg)) return;
      leg.forEach((s, si) => {
        if (!isRec(s) || typeof s.level !== "string" || typeof s.value !== "string") return;
        report("Find the rule", `trails.${route}.legs[${li}][${si}]`, s.value, pools.step(s.level));
      });
    });
  }

  const stages = isRec(root.stages) ? root.stages : {};

  // Look up the value: any key of the group can be the used key, so each needs a wrong option.
  if (Array.isArray(stages.lookUp)) {
    for (const item of stages.lookUp as unknown[]) {
      if (!isRec(item) || typeof item.group !== "string") continue;
      const group = root[item.group];
      if (!isRec(group)) continue;
      for (const key of Object.keys(group)) {
        report("Look up the value", `stages.lookUp.${String(item.id)}.${key}`, key, pools.lookUp(item.group));
      }
    }
  }

  // Pick the size: when the candidate list is a keyed group of the Data_Set, it needs two or more entries.
  if (Array.isArray(stages.pickSize)) {
    for (const item of stages.pickSize as unknown[]) {
      if (!isRec(item) || typeof item.candidatesOutput !== "string") continue;
      const group = root[item.candidatesOutput];
      if (!isRec(group)) continue;
      const keys = Object.keys(group);
      for (const key of keys) {
        report(
          "Pick the size",
          `stages.pickSize.${String(item.id)}.${key}`,
          key,
          keys.map((value) => ({ value })),
        );
      }
    }
  }
}
