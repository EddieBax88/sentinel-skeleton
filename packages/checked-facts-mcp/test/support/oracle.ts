import { pathToFileURL } from "node:url";
import path from "node:path";
import { ALLOWED_LEVELS } from "@sentinel/skeleton-core";
import type { CodeTrail } from "@sentinel/skeleton-core";
import { outputSchemas } from "../../src/contracts/outputs";
import {
  GATE_DOES_NOT_PASS,
  GATE_PASSES,
  LEVEL_KEYWORD,
  NOT_APPLICABLE,
  NOT_RECORDED,
  SOURCE_KINDS,
  STATUS,
  TARGET_DRILLS,
  VERDICT_FAIL,
  VERDICT_PASS,
} from "../../src/contracts/names";
import { AMBIGUOUS_TEXT, REASONS, TOOL_FAILED_TEXT } from "../../src/io/errors";
import { boxFillData } from "../../../../dead-circuit-check/src/data/boxFill.data";
import { conduitFillData } from "../../../../dead-circuit-check/src/data/conduitFill.data";
import { motorData } from "../../../../dead-circuit-check/src/data/motor.data";
import { buildBoxFill } from "../../../../dead-circuit-check/src/logic/calc/boxFill";
import { buildConduitFill } from "../../../../dead-circuit-check/src/logic/calc/conduitFill";
import { buildMotor } from "../../../../dead-circuit-check/src/logic/calc/motor";
import type { AnyDataSet, CalcPluginFor } from "../../../../dead-circuit-check/src/logic/filterCalculators";
import type { Fields } from "../../../../dead-circuit-check/src/logic/fields";
import { checkedNames2023 } from "../../../../midnight-code-hunt/src/data/checkedNames2023";
import { checkedNames2026 } from "../../../../midnight-code-hunt/src/data/checkedNames2026";
import { DRILL_LIBRARY } from "../../../../midnight-code-hunt/src/data/drillLibrary";
import { METHOD_LABELS } from "../../../../midnight-code-hunt/src/model/methods";
import type { DrillRecord } from "../../../../midnight-code-hunt/src/model/types";
import type { CheckedNamesFile } from "../../../../midnight-code-hunt/src/logic/displayName";

// Independent oracles. They read the real data (or an edited copy) and answer
// by brute force on every call: no index, no cache, no import of server code
// other than the fixed constants of the contracts.

// ---- Data ------------------------------------------------------------------

export type CalcEntry = { readonly dataSet: AnyDataSet; readonly plugin: CalcPluginFor };

export type OracleData = {
  readonly drills: readonly DrillRecord[];
  readonly calculators: readonly CalcEntry[];
  readonly namesFiles: readonly CheckedNamesFile[];
};

function calcEntries(sets: { box: AnyDataSet; conduit: AnyDataSet; motor: AnyDataSet }, build: Builders): CalcEntry[] {
  return [
    { dataSet: sets.box, plugin: build.box(sets.box) },
    { dataSet: sets.conduit, plugin: build.conduit(sets.conduit) },
    { dataSet: sets.motor, plugin: build.motor(sets.motor) },
  ];
}

type Builders = {
  box: (ds: AnyDataSet) => CalcPluginFor;
  conduit: (ds: AnyDataSet) => CalcPluginFor;
  motor: (ds: AnyDataSet) => CalcPluginFor;
};

const realBuilders: Builders = {
  box: (ds) => buildBoxFill(ds as typeof boxFillData),
  conduit: (ds) => buildConduitFill(ds as typeof conduitFillData),
  motor: (ds) => buildMotor(ds as typeof motorData),
};

/** The real data, imported in this process. */
export function realData(): OracleData {
  return {
    drills: DRILL_LIBRARY,
    calculators: calcEntries({ box: boxFillData, conduit: conduitFillData, motor: motorData }, realBuilders),
    namesFiles: [checkedNames2026, checkedNames2023],
  };
}

/**
 * The data of an edited copy (see mirror.ts), imported from the copy's own
 * files. Calculators are rebuilt from the copy's own builders.
 */
export async function dataFromRoot(root: string): Promise<OracleData> {
  const load = async (relative: string): Promise<Record<string, unknown>> =>
    (await import(/* @vite-ignore */ pathToFileURL(path.join(root, relative)).href)) as Record<string, unknown>;
  const box = (await load("dead-circuit-check/src/data/boxFill.data.ts")).boxFillData as AnyDataSet;
  const conduit = (await load("dead-circuit-check/src/data/conduitFill.data.ts")).conduitFillData as AnyDataSet;
  const motor = (await load("dead-circuit-check/src/data/motor.data.ts")).motorData as AnyDataSet;
  const builders = {
    box: (await load("dead-circuit-check/src/logic/calc/boxFill.ts")).buildBoxFill,
    conduit: (await load("dead-circuit-check/src/logic/calc/conduitFill.ts")).buildConduitFill,
    motor: (await load("dead-circuit-check/src/logic/calc/motor.ts")).buildMotor,
  } as Record<keyof Builders, (ds: AnyDataSet) => CalcPluginFor>;
  return {
    drills: (await load("midnight-code-hunt/src/data/drillLibrary.ts")).DRILL_LIBRARY as DrillRecord[],
    calculators: calcEntries({ box, conduit, motor }, builders),
    namesFiles: [
      (await load("midnight-code-hunt/src/data/checkedNames2026.ts")).checkedNames2026 as CheckedNamesFile,
      (await load("midnight-code-hunt/src/data/checkedNames2023.ts")).checkedNames2023 as CheckedNamesFile,
    ],
  };
}

// ---- Value oracle ----------------------------------------------------------

type PlainNode = Record<string, unknown>;

function isNode(v: unknown): v is PlainNode {
  return typeof v === "object" && v !== null;
}

function looksLikeItem(node: PlainNode): boolean {
  return "nfpa_checked" in node || ("value" in node && "source" in node);
}

/** Every sourced item of a data set with its dotted path. Does not descend into an item. */
export function sourcedItems(root: unknown): Array<{ path: string; item: PlainNode }> {
  const out: Array<{ path: string; item: PlainNode }> = [];
  const ancestors = new Set<object>();
  const walk = (node: unknown, trail: string[]): void => {
    if (!isNode(node) || ancestors.has(node)) return;
    if (!Array.isArray(node) && looksLikeItem(node)) {
      out.push({ path: trail.join("."), item: node });
      return;
    }
    ancestors.add(node);
    for (const key of Object.keys(node)) walk((node as PlainNode)[key], [...trail, key]);
    ancestors.delete(node);
  };
  walk(root, []);
  return out;
}

/** The draft rule written out again: a data set passes when the founder flag and every item flag are true. */
export function oraclePasses(ds: AnyDataSet): boolean {
  const items = sourcedItems(ds);
  return (
    (ds as { founder_checked?: unknown }).founder_checked === true &&
    items.length > 0 &&
    items.every(({ item }) => item.nfpa_checked === true)
  );
}

export type ValueAnswer =
  | { kind: "absent" }
  | { kind: "found"; value: unknown; source: unknown; nfpa_checked: true };

/** The expected answer of a value lookup, by walking the data. */
export function oracleValue(data: OracleData, calcId: string, key: string): ValueAnswer {
  const entry = data.calculators.find((c) => c.dataSet.calcId === calcId);
  if (entry === undefined || !oraclePasses(entry.dataSet) || key === "") return { kind: "absent" };
  const items = new Set<object>(sourcedItems(entry.dataSet).map((s) => s.item));
  let node: unknown = entry.dataSet;
  for (const segment of key.split(".")) {
    if (segment === "" || !isNode(node) || !Object.hasOwn(node, segment)) return { kind: "absent" };
    node = (node as PlainNode)[segment];
  }
  if (!isNode(node) || !items.has(node)) return { kind: "absent" };
  return { kind: "found", value: node.value, source: node.source, nfpa_checked: true };
}

/** Every dotted path that names a sourced item, in a data set that passes the gate. */
export function checkedPaths(data: OracleData): Array<{ calcId: string; key: string }> {
  const out: Array<{ calcId: string; key: string }> = [];
  for (const { dataSet } of data.calculators) {
    if (!oraclePasses(dataSet)) continue;
    for (const { path: key } of sourcedItems(dataSet)) {
      if (key !== "" && key.split(".").every((s) => s !== "")) out.push({ calcId: dataSet.calcId, key });
    }
  }
  return out;
}

/** The expected `run_calculator` result: the app's own answer after a JSON round trip. */
export function expectedCalcResult(data: OracleData, calcId: string, fields: Fields): unknown {
  const entry = data.calculators.find((c) => c.dataSet.calcId === calcId);
  if (entry === undefined) throw new Error("unknown calculator id");
  return JSON.parse(JSON.stringify(entry.plugin.calculate(fields)));
}

// ---- Name oracle -----------------------------------------------------------

export type OracleHit = {
  sourceKind: string;
  id: string;
  lookupMethod: string;
  edition: number | typeof NOT_RECORDED;
  printed?: string;
};

export type NameAnswer =
  | { kind: "absent" }
  | { kind: "ambiguous" }
  | { kind: "found"; name: string; matches: Array<{ level: string; sources: OracleHit[] }> };

type RawHit = { level: string; hit: OracleHit };

const WHITESPACE_ENDS = /^\s+|\s+$/g;

/** Trims Unicode white space at both ends only. */
export function trimName(name: string): string {
  return name.replace(WHITESPACE_ENDS, "");
}

function compareUnits(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

const LEVELS: readonly string[] = [LEVEL_KEYWORD, ...ALLOWED_LEVELS, NOT_RECORDED];
const KINDS: readonly string[] = [SOURCE_KINDS.drill, SOURCE_KINDS.calculator, SOURCE_KINDS.namesFile];
const METHODS: readonly string[] = [METHOD_LABELS.index, METHOD_LABELS.toc, NOT_APPLICABLE];

function trailNames(trail: CodeTrail): Array<{ level: string; value: string }> {
  const out: Array<{ level: string; value: string }> = [{ level: LEVEL_KEYWORD, value: trail.keyword }];
  for (const leg of trail.legs) for (const s of leg) out.push({ level: s.level, value: s.value });
  return out;
}

function firstLevel(trail: CodeTrail): string | undefined {
  return trail.legs[0]?.[0]?.level;
}

function hasIndexLevel(trail: CodeTrail): boolean {
  return trail.legs.some((leg) => leg.some((s) => s.level === "index"));
}

/** Every (name, level, hit) a source group can give, with flags applied. Flag tests are strict equality. */
function allNames(data: OracleData): Array<{ name: string } & RawHit> {
  const out: Array<{ name: string } & RawHit> = [];
  const push = (name: string, level: string, hit: OracleHit) => out.push({ name, level, hit });

  // Group 1: drills.
  for (const drill of data.drills) {
    if (drill.founder_checked !== true) continue;
    for (const trail of drill.def.trails) {
      const isIndex = firstLevel(trail) === "index";
      const isToc = !hasIndexLevel(trail);
      if (!isIndex && !isToc) continue;
      if (isIndex && drill.index_checked !== true) continue;
      const method = isIndex ? METHOD_LABELS.index : METHOD_LABELS.toc;
      for (const n of trailNames(trail)) {
        push(n.value, n.level, {
          sourceKind: SOURCE_KINDS.drill,
          id: drill.def.id,
          lookupMethod: method,
          edition: NOT_RECORDED,
        });
      }
    }
  }

  // Group 2: calculator trails. The production gate is not used.
  for (const { dataSet } of data.calculators) {
    if (dataSet.founder_checked !== true) continue;
    const slots: Array<[CodeTrail | undefined, string]> = [
      [dataSet.trails.toc, METHOD_LABELS.toc],
      [dataSet.trails.index, METHOD_LABELS.index],
    ];
    for (const [trail, method] of slots) {
      if (trail === undefined) continue;
      for (const n of trailNames(trail)) {
        push(n.value, n.level, {
          sourceKind: SOURCE_KINDS.calculator,
          id: dataSet.calcId,
          lookupMethod: method,
          edition: NOT_RECORDED,
        });
      }
    }
  }

  // Group 3: names-file entries.
  for (const file of data.namesFiles) {
    for (const entry of file.entries) {
      if (entry.checked !== true) continue;
      push(entry.shortDescription, NOT_RECORDED, {
        sourceKind: SOURCE_KINDS.namesFile,
        id: entry.key,
        lookupMethod: NOT_APPLICABLE,
        edition: file.edition,
        ...(entry.printed !== undefined ? { printed: entry.printed } : {}),
      });
    }
  }
  return out;
}

/** True when a names file in scope holds two checked entries with this name and different keys. */
function isAmbiguous(data: OracleData, name: string, edition: number | undefined): boolean {
  for (const file of data.namesFiles) {
    if (edition !== undefined && file.edition !== edition) continue;
    const keys = new Set<string>();
    for (const entry of file.entries) {
      if (entry.checked === true && entry.shortDescription === name) keys.add(entry.key);
    }
    if (keys.size > 1) return true;
  }
  return false;
}

/** The expected answer of check_name. The name is trimmed first, then matched exactly. */
export function oracleName(data: OracleData, suppliedName: string, edition?: number): NameAnswer {
  const name = trimName(suppliedName);
  if (isAmbiguous(data, name, edition)) return { kind: "ambiguous" };

  const seen = new Set<string>();
  const hits: RawHit[] = [];
  for (const candidate of allNames(data)) {
    if (candidate.name !== name) continue;
    if (edition !== undefined && candidate.hit.edition !== edition) continue;
    const id = JSON.stringify([candidate.level, candidate.hit.sourceKind, candidate.hit.id, candidate.hit.lookupMethod, candidate.hit.edition]);
    if (seen.has(id)) continue;
    seen.add(id);
    hits.push({ level: candidate.level, hit: candidate.hit });
  }
  if (hits.length === 0) return { kind: "absent" };

  const matches: Array<{ level: string; sources: OracleHit[] }> = [];
  for (const level of LEVELS) {
    const sources = hits
      .filter((h) => h.level === level)
      .map((h) => h.hit)
      .sort(
        (a, b) =>
          KINDS.indexOf(a.sourceKind) - KINDS.indexOf(b.sourceKind) ||
          compareUnits(a.id, b.id) ||
          METHODS.indexOf(a.lookupMethod) - METHODS.indexOf(b.lookupMethod),
      );
    if (sources.length > 0) matches.push({ level, sources });
  }
  return { kind: "found", name, matches };
}

/** Every name a source group could give, with its flags applied (`respectFlags`) or ignored. */
export function storedNames(data: OracleData, respectFlags = true): string[] {
  const names = new Set<string>();
  if (respectFlags) {
    for (const n of allNames(data)) names.add(n.name);
  } else {
    for (const drill of data.drills) for (const t of drill.def.trails) for (const n of trailNames(t)) names.add(n.value);
    for (const { dataSet } of data.calculators) {
      for (const t of [dataSet.trails.toc, dataSet.trails.index]) {
        if (t !== undefined) for (const n of trailNames(t)) names.add(n.value);
      }
    }
    for (const file of data.namesFiles) for (const e of file.entries) names.add(e.shortDescription);
  }
  return [...names].sort(compareUnits);
}

/** Text that sits in the data but is not a name in any group: options, moved trails, table sources, answers, citations. */
export function nonNameStrings(data: OracleData): string[] {
  const names = new Set(storedNames(data, false));
  const out = new Set<string>();
  for (const drill of data.drills) {
    const walk = (node: unknown): void => {
      if (typeof node === "string") out.add(node);
      else if (isNode(node)) for (const k of Object.keys(node)) walk((node as PlainNode)[k]);
    };
    walk(drill.trees);
    if (drill.def.movedFrom !== undefined) for (const n of trailNames(drill.def.movedFrom)) out.add(n.value);
    for (const tv of drill.def.tableValues ?? []) out.add(tv.source);
    out.add(drill.answer);
    out.add(drill.citation);
  }
  return [...out].filter((s) => !names.has(s)).sort(compareUnits);
}

// ---- Calculator list oracle ------------------------------------------------

export type ListedCalculator = { calcId: string; label: string; founder_checked: boolean; gate: string };

/** The expected `list_calculators` entries. */
export function oracleList(data: OracleData): ListedCalculator[] {
  return data.calculators
    .map(({ dataSet }) => ({
      calcId: dataSet.calcId,
      label: dataSet.calcLabel,
      founder_checked: dataSet.founder_checked === true,
      gate: oraclePasses(dataSet) ? GATE_PASSES : GATE_DOES_NOT_PASS,
    }))
    .sort((a, b) => compareUnits(a.calcId, b.calcId));
}

// ---- Permitted content (Property 15) ---------------------------------------

export type Permitted = {
  readonly strings: ReadonlySet<string>;
  readonly numbers: ReadonlySet<number>;
  readonly fieldNames: ReadonlySet<string>;
};

function collectLeaves(node: unknown, strings: Set<string>, numbers: Set<number>): void {
  if (typeof node === "string") strings.add(node);
  else if (typeof node === "number") numbers.add(node);
  else if (isNode(node)) for (const k of Object.keys(node)) collectLeaves((node as PlainNode)[k], strings, numbers);
}

type ZodNode = { def?: Record<string, unknown>; _zod?: { def?: Record<string, unknown> } };

/** Field names of the result shapes, read from the output schemas. */
function schemaFieldNames(): Set<string> {
  const names = new Set<string>();
  const seen = new Set<unknown>();
  const visit = (schema: unknown): void => {
    if (!isNode(schema) || seen.has(schema)) return;
    seen.add(schema);
    const node = schema as ZodNode;
    const def = node._zod?.def ?? node.def;
    if (def === undefined) return;
    const shape = def.shape;
    if (isNode(shape)) {
      for (const key of Object.keys(shape)) {
        names.add(key);
        visit((shape as PlainNode)[key]);
      }
    }
    if (Array.isArray(def.options)) for (const o of def.options) visit(o);
    visit(def.element);
    visit(def.innerType);
    visit(def.valueType);
  };
  for (const schema of Object.values(outputSchemas)) visit(schema);
  return names;
}

/**
 * The strings and numbers a result may hold besides the echoed input: the
 * strings and numbers of the six data files, and the fixed vocabulary. The two
 * method labels come from the apps, the other members from the contracts.
 */
export function buildPermitted(data: OracleData = realData()): Permitted {
  const strings = new Set<string>();
  const numbers = new Set<number>();
  collectLeaves(data.drills, strings, numbers);
  collectLeaves(data.calculators.map((c) => c.dataSet), strings, numbers);
  collectLeaves(data.namesFiles, strings, numbers);

  const vocabulary = [
    ...Object.values(STATUS),
    GATE_PASSES,
    GATE_DOES_NOT_PASS,
    LEVEL_KEYWORD,
    NOT_RECORDED,
    NOT_APPLICABLE,
    METHOD_LABELS.index,
    METHOD_LABELS.toc,
    // The source kind labels and the trail level labels also appear in check_name hits.
    ...Object.values(SOURCE_KINDS),
    ...ALLOWED_LEVELS,
    TARGET_DRILLS,
    VERDICT_PASS,
    VERDICT_FAIL,
  ];
  for (const word of vocabulary) strings.add(word);
  return { strings, numbers, fieldNames: schemaFieldNames() };
}

export type Violation = { path: string; value: unknown; reason: string };

/**
 * Checks every key, string, and number of a parsed result against the permitted
 * content and the echoed input. Returns the violations (empty means clean).
 * Computed calculator numbers and validator messages are not checked here.
 */
export function findForeignContent(result: unknown, echoedInput: unknown, permitted: Permitted): Violation[] {
  const echoStrings = new Set<string>();
  const echoNumbers = new Set<number>();
  collectLeaves(echoedInput, echoStrings, echoNumbers);
  for (const s of [...echoStrings]) echoStrings.add(trimName(s));
  const echoKeys = new Set<string>();
  const collectKeys = (n: unknown): void => {
    if (!isNode(n)) return;
    for (const k of Object.keys(n)) {
      echoKeys.add(k);
      collectKeys((n as PlainNode)[k]);
    }
  };
  collectKeys(echoedInput);

  const out: Violation[] = [];
  const walk = (node: unknown, where: string): void => {
    if (typeof node === "string") {
      if (!permitted.strings.has(node) && !echoStrings.has(node)) out.push({ path: where, value: node, reason: "string" });
    } else if (typeof node === "number") {
      if (!permitted.numbers.has(node) && !echoNumbers.has(node)) out.push({ path: where, value: node, reason: "number" });
    } else if (Array.isArray(node)) {
      node.forEach((child, i) => walk(child, `${where}[${i}]`));
    } else if (isNode(node)) {
      for (const key of Object.keys(node)) {
        if (!permitted.fieldNames.has(key) && !echoKeys.has(key)) out.push({ path: `${where}.${key}`, value: key, reason: "key" });
        walk((node as PlainNode)[key], `${where}.${key}`);
      }
    }
  };
  walk(result, "$");
  return out;
}

/** True when an error text is built only from the fixed templates of the server. */
export function isFixedErrorText(text: string): boolean {
  if (text === AMBIGUOUS_TEXT || text === TOOL_FAILED_TEXT) return true;
  const prefix = "input error: ";
  if (!text.startsWith(prefix)) return false;
  const reasons = new Set<string>(Object.values(REASONS));
  return text
    .slice(prefix.length)
    .split("; ")
    .every((clause) => {
      const m = /^field (\w+): (.+)$/.exec(clause);
      return m !== null && reasons.has(m[2]);
    });
}

// ---- check_term agreement rule (design Property 14) -------------------------
// Written from the design text, without the tool's code. Usability uses the Core
// validators, because a Usable_Pack is defined by them.

import { validateTermPack, validateTermPackAudit } from "@sentinel/skeleton-core";
import type { AuditRecord, TermPack } from "@sentinel/skeleton-core";

export type TermPairInput = {
  readonly packPath: string;
  readonly pack: TermPack;
  readonly audit: readonly AuditRecord[];
};

export type TermAnswer =
  | { kind: "notInData" }
  | { kind: "ambiguous" }
  | {
      kind: "result";
      english: string;
      wording: string;
      editionLabel: string;
      sources: Array<{ path: string; title: string; readAt: string }>;
    };

/** Trim Unicode white space at both ends, one code point at a time. */
export function oracleTrimTerm(term: string): string {
  const points = Array.from(term);
  const space = (p: string) => /^\p{White_Space}$/u.test(p);
  let from = 0;
  let to = points.length;
  while (from < to && space(points[from]!)) from += 1;
  while (to > from && space(points[to - 1]!)) to -= 1;
  return points.slice(from, to).join("");
}

export function isUsablePair(pair: TermPairInput): boolean {
  return validateTermPack(pair.pack).ok && validateTermPackAudit(pair.pack, pair.audit).ok;
}

function comparePoints(a: string, b: string): number {
  const x = Array.from(a, (c) => c.codePointAt(0)!);
  const y = Array.from(b, (c) => c.codePointAt(0)!);
  for (let i = 0; i < Math.min(x.length, y.length); i += 1) {
    if (x[i] !== y[i]) return x[i]! < y[i]! ? -1 : 1;
  }
  return x.length === y.length ? 0 : x.length < y.length ? -1 : 1;
}

/** What check_term must answer for a supplied term, given the fixture pairs. */
export function oracleTerm(pairs: readonly TermPairInput[], suppliedTerm: string): TermAnswer {
  const term = oracleTrimTerm(suppliedTerm);
  const positive: Array<{ pair: TermPairInput; wording: string | undefined }> = [];
  let negatives = 0;
  for (const pair of pairs) {
    if (!isUsablePair(pair)) continue;
    for (const entry of pair.pack.entries) {
      if (entry.checked !== true || entry.english !== term) continue;
      if (entry.status === "found") positive.push({ pair, wording: entry.wording });
      else negatives += 1;
    }
  }
  if (positive.length === 0) return { kind: "notInData" };
  if (negatives > 0) return { kind: "ambiguous" };

  const lead = positive[0]!;
  for (const other of positive) {
    const same =
      other.wording === lead.wording &&
      other.pair.pack.editionLabel === lead.pair.pack.editionLabel &&
      other.pair.pack.language === lead.pair.pack.language;
    if (!same) return { kind: "ambiguous" };
  }
  if (lead.wording === undefined) return { kind: "ambiguous" };

  const sources = positive
    .map(({ pair }) => ({
      path: pair.packPath,
      title: pair.pack.sourceTitle,
      readAt: pair.audit.find((r) => r.english === term)?.readAt ?? "",
    }))
    .sort((a, b) => comparePoints(a.path, b.path));
  return { kind: "result", english: term, wording: lead.wording, editionLabel: lead.pair.pack.editionLabel, sources };
}
