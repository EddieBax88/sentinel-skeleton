import type { CodeTrail } from "@sentinel/skeleton-core";
import { METHOD_LABELS, methodOf } from "../../../midnight-code-hunt/src/model/methods";
import {
  KIND_ORDER,
  LEVEL_ORDER,
  METHOD_SORT,
  type EditionMarker,
  type NameHit,
  type SourceKind,
  type TrailLevelLabel,
} from "./contracts/outputs";
import { LEVEL_KEYWORD, NOT_APPLICABLE, NOT_RECORDED, SOURCE_KINDS } from "./contracts/names";
import { AmbiguousMatchError } from "./io/errors";
import { log } from "./io/log";
import type { LoadedSources } from "./sources";

// The name index. It is built once at startup from three source groups (drills,
// calculator trails, names files). It never imports the production gate: each
// group is governed by its own flags, compared with === true.

export type NameGroup = { level: TrailLevelLabel; sources: NameHit[] };

export type NameIndex = {
  /** Edition numbers read from the names files, ascending. */
  readonly editions: readonly number[];
  /**
   * Hits for an exact name, grouped by level and ordered. An empty list means the name is
   * absent or excluded. Throws AmbiguousMatchError when the ambiguity rule applies.
   */
  query(name: string, edition?: number): NameGroup[];
};

type NameRecord = { readonly level: TrailLevelLabel; readonly hit: NameHit };

type Collected = { readonly name: string; readonly record: NameRecord };

function compareText(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

function trailRecords(trail: CodeTrail, hit: NameHit): Collected[] {
  const out: Collected[] = [{ name: trail.keyword, record: { level: LEVEL_KEYWORD, hit } }];
  for (const leg of trail.legs) {
    for (const step of leg) {
      out.push({ name: step.value, record: { level: step.level, hit } });
    }
  }
  return out;
}

function describeCause(what: string, cause: unknown): void {
  log(`name index: skipped ${what}`, cause);
}

export function buildNameIndex(sources: Pick<LoadedSources, "calculators" | "namesFiles" | "drills">): NameIndex {
  const byName = new Map<string, Map<string, NameRecord>>();
  const ambiguous = new Map<string, Set<number>>();

  function add(items: readonly Collected[]): void {
    for (const { name, record } of items) {
      let bucket = byName.get(name);
      if (bucket === undefined) {
        bucket = new Map();
        byName.set(name, bucket);
      }
      const { level, hit } = record;
      const dedupKey = JSON.stringify([level, hit.sourceKind, hit.id, hit.lookupMethod, hit.edition]);
      if (!bucket.has(dedupKey)) bucket.set(dedupKey, record);
    }
  }

  // Group 1: drills. Option trees, movedFrom, tableValues, answer, and citation are never read.
  for (const drill of sources.drills) {
    try {
      if (drill.founder_checked !== true) continue;
      const id = drill.def.id;
      for (const trail of drill.def.trails) {
        try {
          const lookupMethod = METHOD_LABELS[methodOf(trail)];
          if (lookupMethod === METHOD_LABELS.index && drill.index_checked !== true) continue;
          const hit: NameHit = { sourceKind: SOURCE_KINDS.drill, id, lookupMethod, edition: NOT_RECORDED };
          add(trailRecords(trail, hit));
        } catch (cause) {
          describeCause("a drill trail", cause);
        }
      }
    } catch (cause) {
      describeCause("a drill", cause);
    }
  }

  // Group 2: calculator trails. The production gate is not used.
  for (const calc of sources.calculators) {
    try {
      const dataSet = calc.dataSet;
      if (dataSet.founder_checked !== true) continue;
      const id = dataSet.calcId;
      const trails: Array<[CodeTrail | undefined, string]> = [
        [dataSet.trails.toc, METHOD_LABELS.toc],
        [dataSet.trails.index, METHOD_LABELS.index],
      ];
      for (const [trail, lookupMethod] of trails) {
        if (trail === undefined) continue;
        try {
          const hit: NameHit = { sourceKind: SOURCE_KINDS.calculator, id, lookupMethod, edition: NOT_RECORDED };
          add(trailRecords(trail, hit));
        } catch (cause) {
          describeCause("a calculator trail", cause);
        }
      }
    } catch (cause) {
      describeCause("a calculator data set", cause);
    }
  }

  // Group 3: names files. Level and method are fixed labels, never read from the key.
  for (const file of sources.namesFiles) {
    const keysByName = new Map<string, Set<string>>();
    for (const entry of file.entries) {
      try {
        if (entry.checked !== true) continue;
        const name = entry.shortDescription;
        const hit: NameHit = {
          sourceKind: SOURCE_KINDS.namesFile,
          id: entry.key,
          lookupMethod: NOT_APPLICABLE,
          edition: file.edition,
        };
        if (entry.printed !== undefined) hit.printed = entry.printed;
        add([{ name, record: { level: NOT_RECORDED, hit } }]);
        const keys = keysByName.get(name) ?? new Set<string>();
        keys.add(entry.key);
        keysByName.set(name, keys);
      } catch (cause) {
        describeCause("a names-file entry", cause);
      }
    }
    for (const [name, keys] of keysByName) {
      if (keys.size < 2) continue;
      const editions = ambiguous.get(name) ?? new Set<number>();
      editions.add(file.edition);
      ambiguous.set(name, editions);
    }
  }

  const editions = [...new Set(sources.namesFiles.map((f) => f.edition as number))].sort((a, b) => a - b);

  function query(name: string, edition?: number): NameGroup[] {
    const bucket = byName.get(name);
    const faultEditions = ambiguous.get(name);
    if (faultEditions !== undefined && (edition === undefined || faultEditions.has(edition))) {
      throw new AmbiguousMatchError();
    }
    if (bucket === undefined) return [];
    const kept: NameRecord[] = [];
    for (const record of bucket.values()) {
      const marker: EditionMarker = record.hit.edition;
      if (edition !== undefined && marker !== edition) continue;
      kept.push(record);
    }
    const groups: NameGroup[] = [];
    for (const level of LEVEL_ORDER) {
      const sourcesAtLevel = kept
        .filter((r) => r.level === level)
        .map((r) => r.hit)
        .sort(compareHits);
      if (sourcesAtLevel.length > 0) groups.push({ level, sources: sourcesAtLevel });
    }
    return groups;
  }

  return { editions, query };
}

function compareHits(a: NameHit, b: NameHit): number {
  const kind = (k: SourceKind): number => KIND_ORDER.indexOf(k);
  return (
    kind(a.sourceKind) - kind(b.sourceKind) ||
    compareText(a.id, b.id) ||
    METHOD_SORT.indexOf(a.lookupMethod) - METHOD_SORT.indexOf(b.lookupMethod)
  );
}
