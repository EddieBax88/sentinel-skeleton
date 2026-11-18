import type { AuditRecord, TermEntry, TermPack, TermStatus } from "@sentinel/skeleton-core";
import { buildTermIndex, type TermIndex } from "../../src/termIndex";
import type { PackPair } from "../../src/sources";
import type { Mirror } from "./mirror";

// Fixture Pack_Pairs for the check_term tests. Every string here is a
// Placeholder_String. No real wording and no wording in another language.

export const PLACEHOLDER_TERM = "placeholder term alpha";
export const PLACEHOLDER_WORDING = "placeholder wording one";
export const PLACEHOLDER_LANGUAGE = "placeholder-lang-a";
export const PLACEHOLDER_YEAR = 4001;
export const PLACEHOLDER_LABEL = `${PLACEHOLDER_YEAR} Placeholder edition`;
export const PLACEHOLDER_TITLE = "Placeholder source title";

export type EntryOptions = {
  readonly status?: TermStatus;
  readonly wording?: string;
  readonly checked?: boolean;
  readonly note?: string;
};

/** One entry. A found entry gets default wording; other statuses get none. */
export function makeEntry(english: string, options: EntryOptions = {}): TermEntry {
  const status = options.status ?? "found";
  const wording = options.wording ?? (status === "found" ? PLACEHOLDER_WORDING : undefined);
  return {
    english,
    status,
    ...(wording === undefined ? {} : { wording }),
    checked: options.checked ?? true,
    ...(options.note === undefined ? {} : { note: options.note }),
  };
}

export type PackOptions = {
  readonly language?: string;
  readonly sourceTitle?: string;
  readonly sourceEdition?: number;
  /** Defaults to a label that holds the sourceEdition year. */
  readonly editionLabel?: string;
};

/** A valid pack built from placeholders. */
export function makePack(entries: readonly TermEntry[], options: PackOptions = {}): TermPack {
  const sourceEdition = options.sourceEdition ?? PLACEHOLDER_YEAR;
  return {
    language: options.language ?? PLACEHOLDER_LANGUAGE,
    sourceTitle: options.sourceTitle ?? PLACEHOLDER_TITLE,
    sourceEdition,
    editionLabel: options.editionLabel ?? `${sourceEdition} Placeholder edition`,
    entries,
  };
}

/** One audit record per found entry, with a distinct placeholder Read_At each. */
export function makeAudit(pack: TermPack, tag = "a"): AuditRecord[] {
  return pack.entries
    .filter((entry) => entry.status === "found")
    .map((entry, i) => ({ english: entry.english, readAt: `placeholder read-at ${tag} ${i + 1}` }));
}

/**
 * A pair of fixture files. `name` is placed in both paths, so paths sort in the
 * order of the names. The audit defaults to a matching one.
 */
export function makePair(
  name: string,
  pack: TermPack,
  audit: readonly AuditRecord[] = makeAudit(pack, name),
): PackPair {
  return {
    packPath: `fixture/placeholder-${name}.pack.ts`,
    auditPath: `fixture/placeholder-${name}.audit.ts`,
    pack,
    audit,
  };
}

/** A pair that is not a Usable_Pack: its audit holds no record for a found entry. */
export function makeUnusablePair(name: string, pack: TermPack): PackPair {
  return makePair(name, pack, []);
}

/** The tool's own index builder, applied to fixture pairs. */
export function indexOf(pairs: readonly PackPair[]): TermIndex {
  return buildTermIndex(pairs);
}

const SOURCES_FILE = "packages/checked-facts-mcp/src/sources.ts";
const FIXTURE_FILE = "packages/checked-facts-mcp/src/fixtureTermPacks.ts";
/** The `termPacks` line of the object `loadSources` returns. */
const RETURNED_PACKS = /^(\s*)termPacks,$/m;

/**
 * Makes a mirror's server load the given pairs. The copy of `sources.ts` returns
 * them in place of the shipped Pack_Pairs, and the real server then passes them
 * to the same `buildTermIndex`. Only the copy changes.
 */
export function injectTermPacks(mirror: Mirror, pairs: readonly PackPair[]): void {
  const source = mirror.readText(SOURCES_FILE);
  if (!RETURNED_PACKS.test(source)) throw new Error("unexpected shape of sources.ts");
  mirror.writeText(FIXTURE_FILE, `export const FIXTURE_PAIRS = ${JSON.stringify(pairs, null, 2)} as never;\n`);
  const withImport = `import { FIXTURE_PAIRS } from "./fixtureTermPacks";\n${source}`;
  mirror.writeText(SOURCES_FILE, withImport.replace(RETURNED_PACKS, (_m, indent: string) => `${indent}termPacks: FIXTURE_PAIRS,`));
}
