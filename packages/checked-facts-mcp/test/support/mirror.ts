import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

// A temporary copy of the source tree the server needs, so a test can change
// one flag in one data file and start the real server on the copy. Nothing in
// production code knows about this. The copy has no build output and no tests.

/** Repository root, from the location of this file. */
export const REAL_ROOT: string = fileURLToPath(new URL("../../../../", import.meta.url));

// ---- Files that hold the checked data --------------------------------------

export const DATA_FILE_PATHS = {
  boxFill: "dead-circuit-check/src/data/boxFill.data.ts",
  conduitFill: "dead-circuit-check/src/data/conduitFill.data.ts",
  motor: "dead-circuit-check/src/data/motor.data.ts",
  names2026: "midnight-code-hunt/src/data/checkedNames2026.ts",
  names2023: "midnight-code-hunt/src/data/checkedNames2023.ts",
  drillLibrary: "midnight-code-hunt/src/data/drillLibrary.ts",
} as const;

export type DataFileId = keyof typeof DATA_FILE_PATHS;
export const DATA_FILE_IDS = Object.keys(DATA_FILE_PATHS) as DataFileId[];

export type FlagName = "founder_checked" | "index_checked" | "checked" | "nfpa_checked";
export const FLAG_NAMES: readonly FlagName[] = ["founder_checked", "index_checked", "checked", "nfpa_checked"];

/** The non-true replacements. "remove" drops the flag so that the default applies. */
export const REPLACEMENTS = ["false", "string", "number", "null", "remove"] as const;
export type Replacement = (typeof REPLACEMENTS)[number];

export type FlagChange = {
  file: DataFileId;
  flag: FlagName;
  /** Zero-based index among the occurrences of the flag in the file. */
  occurrence: number;
  /** How many occurrences the file held before the change. */
  totalOccurrences: number;
  replacement: Replacement;
  /** One-based line of the changed text. */
  line: number;
  before: string;
  after: string;
};

// ---- Copy ------------------------------------------------------------------

const TEST_FILE = /\.test\.[cm]?[jt]sx?$/;

function keepSourceFile(src: string): boolean {
  const base = path.basename(src);
  if (base === "node_modules" || base === "dist") return false;
  return !TEST_FILE.test(base);
}

function copyTree(from: string, to: string): void {
  cpSync(from, to, { recursive: true, filter: keepSourceFile });
}

function copyFile(from: string, to: string): void {
  mkdirSync(path.dirname(to), { recursive: true });
  cpSync(from, to);
}

const APP_FOLDERS = ["midnight-code-hunt", "dead-circuit-check"] as const;
const PACKAGE_FOLDER = "packages/checked-facts-mcp";
const CORE_FOLDER = "packages/skeleton-core";
const HELPER_FILE = "test/support/readingLevel.ts";

export class Mirror {
  readonly root: string;
  /** The one flag change made on this copy, when there is one. */
  change: FlagChange | undefined;
  private disposed = false;

  constructor(root: string) {
    this.root = root;
  }

  /** Absolute path inside the copy. */
  resolve(relativePath: string): string {
    return path.join(this.root, relativePath);
  }

  /** Absolute path of the launcher in the copy. */
  get startPath(): string {
    return this.resolve(`${PACKAGE_FOLDER}/bin/start.mjs`);
  }

  readText(relativePath: string): string {
    return readFileSync(this.resolve(relativePath), "utf8");
  }

  writeText(relativePath: string, text: string): void {
    const target = this.resolve(relativePath);
    mkdirSync(path.dirname(target), { recursive: true });
    writeFileSync(target, text, "utf8");
  }

  /** Removes a file or folder from the copy. */
  remove(relativePath: string): void {
    rmSync(this.resolve(relativePath), { recursive: true, force: true });
  }

  dataPath(file: DataFileId): string {
    return DATA_FILE_PATHS[file];
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    // Removing the folder removes the links without following them.
    rmSync(this.root, { recursive: true, force: true });
  }
}

/** Builds a copy of the needed source tree and links node_modules. No flag is changed. */
export function buildMirror(): Mirror {
  const root = mkdtempSync(path.join(tmpdir(), "checked-facts-"));
  const real = (relative: string) => path.join(REAL_ROOT, relative);
  const copy = (relative: string) => path.join(root, relative);

  copyTree(real(`${PACKAGE_FOLDER}/bin`), copy(`${PACKAGE_FOLDER}/bin`));
  copyTree(real(`${PACKAGE_FOLDER}/src`), copy(`${PACKAGE_FOLDER}/src`));
  copyFile(real(`${PACKAGE_FOLDER}/package.json`), copy(`${PACKAGE_FOLDER}/package.json`));

  copyTree(real(`${CORE_FOLDER}/src`), copy(`${CORE_FOLDER}/src`));
  copyFile(real(`${CORE_FOLDER}/package.json`), copy(`${CORE_FOLDER}/package.json`));

  for (const app of APP_FOLDERS) {
    copyTree(real(`${app}/src`), copy(`${app}/src`));
    copyFile(real(`${app}/package.json`), copy(`${app}/package.json`));
    copyFile(real(`${app}/${HELPER_FILE}`), copy(`${app}/${HELPER_FILE}`));
  }

  const rootModules = real("node_modules");
  if (existsSync(rootModules)) symlinkSync(rootModules, copy("node_modules"), "dir");
  const ownModules = real(`${PACKAGE_FOLDER}/node_modules`);
  if (existsSync(ownModules)) symlinkSync(ownModules, copy(`${PACKAGE_FOLDER}/node_modules`), "dir");

  return new Mirror(root);
}

// ---- Flag occurrences ------------------------------------------------------

type Occurrence = { start: number; end: number; text: string; line: number };

/**
 * A fresh global pattern for a flag that is currently written as true.
 * Property flags are written as `name: true`. The sourced-value flag is the
 * last argument of a value builder call.
 */
export function flagPattern(flag: FlagName): RegExp {
  if (flag === "nfpa_checked") {
    return /\b((?:makeTableValue|makeChecked)\b[^\n]*?,\s*)true(\s*\))/g;
  }
  return new RegExp(`\\b(${flag}\\s*:\\s*)true\\b(,?)`, "g");
}

function isCommentLine(source: string, index: number): boolean {
  const lineStart = source.lastIndexOf("\n", index - 1) + 1;
  const head = source.slice(lineStart, index).trimStart();
  return head.startsWith("//") || head.startsWith("*") || head.startsWith("/*");
}

function findOccurrences(source: string, flag: FlagName): Occurrence[] {
  const found: Occurrence[] = [];
  for (const match of source.matchAll(flagPattern(flag))) {
    const start = match.index ?? 0;
    if (isCommentLine(source, start)) continue;
    const line = source.slice(0, start).split("\n").length;
    found.push({ start, end: start + match[0].length, text: match[0], line });
  }
  return found;
}

/** How many times the flag is written as true in a data file of the copy. */
export function countFlag(mirror: Mirror, file: DataFileId, flag: FlagName): number {
  return findOccurrences(mirror.readText(mirror.dataPath(file)), flag).length;
}

function replaced(flag: FlagName, text: string, replacement: Replacement): string {
  const literal = {
    false: "false",
    string: JSON.stringify("true"),
    number: "1",
    null: "null",
  } as const;
  if (flag === "nfpa_checked") {
    const match = /^([\s\S]*?)(,\s*)true(\s*\))$/.exec(text);
    if (match === null) throw new Error("unexpected shape of a sourced-value call");
    const [, head, comma, close] = match;
    return replacement === "remove" ? `${head}${close}` : `${head}${comma}${literal[replacement]}${close}`;
  }
  const match = /^(\w+\s*:\s*)true(,?)$/.exec(text);
  if (match === null) throw new Error("unexpected shape of a flag property");
  const [, head, comma] = match;
  return replacement === "remove" ? "" : `${head}${literal[replacement]}${comma}`;
}

/**
 * Changes exactly one flag in one data file of the copy to a value that is not
 * the boolean true, and records which occurrence changed. A second change on the
 * same copy is refused.
 */
export function changeFlag(
  mirror: Mirror,
  spec: { file: DataFileId; flag: FlagName; occurrence: number; replacement: Replacement },
): FlagChange {
  if (mirror.change !== undefined) throw new Error("this copy already has one flag change");
  const target = mirror.dataPath(spec.file);
  const source = mirror.readText(target);
  const all = findOccurrences(source, spec.flag);
  const hit = all[spec.occurrence];
  if (hit === undefined) {
    throw new Error(`no occurrence ${spec.occurrence} of ${spec.flag} in ${spec.file} (found ${all.length})`);
  }
  const after = replaced(spec.flag, hit.text, spec.replacement);
  mirror.writeText(target, source.slice(0, hit.start) + after + source.slice(hit.end));
  mirror.change = {
    file: spec.file,
    flag: spec.flag,
    occurrence: spec.occurrence,
    totalOccurrences: all.length,
    replacement: spec.replacement,
    line: hit.line,
    before: hit.text,
    after,
  };
  return mirror.change;
}

// ---- Names-file helpers ----------------------------------------------------

export type NamesEntry = { key: string; shortDescription: string; checked: boolean; printed?: string };
export type NamesFileId = "names2026" | "names2023";
export type DuplicateMode = "sameKey" | "differentKey";

function renderNamesFile(source: string, entries: readonly NamesEntry[]): string {
  const body = JSON.stringify(entries, null, 2);
  const pattern = /entries:\s*\[[\s\S]*\],?\s*\};?\s*$/;
  if (!pattern.test(source)) throw new Error("unexpected shape of a names file");
  return source.replace(pattern, () => `entries: ${body},\n};\n`);
}

/** Replaces the entry list of a names file in the copy. */
export function setNamesEntries(mirror: Mirror, file: NamesFileId, entries: readonly NamesEntry[]): void {
  const target = mirror.dataPath(file);
  mirror.writeText(target, renderNamesFile(mirror.readText(target), entries));
}

/**
 * Duplicates one entry of a names file in the copy, for the ambiguity tests.
 * Both the original and the duplicate are written as checked, so the pair is
 * in scope. With "sameKey" the duplicate has the same name and the same key.
 * With "differentKey" it has the same name and a key that no entry uses.
 * The caller passes the file's current entries (read from the real data) and
 * the position of the entry to duplicate.
 */
export function duplicateNamesEntry(
  mirror: Mirror,
  spec: { file: NamesFileId; entries: readonly NamesEntry[]; index: number; mode: DuplicateMode },
): { original: NamesEntry; duplicate: NamesEntry } {
  const chosen = spec.entries[spec.index];
  if (chosen === undefined) throw new Error(`no entry at position ${spec.index}`);
  const original: NamesEntry = { ...chosen, checked: true };
  let key = original.key;
  if (spec.mode === "differentKey") {
    const used = new Set(spec.entries.map((entry) => entry.key));
    let n = 1;
    key = `${original.key}-copy`;
    while (used.has(key)) key = `${original.key}-copy-${(n += 1)}`;
  }
  const duplicate: NamesEntry = { ...chosen, checked: true, key };
  const entries = spec.entries.map((entry, i) => (i === spec.index ? original : entry));
  entries.splice(spec.index + 1, 0, duplicate);
  setNamesEntries(mirror, spec.file, entries);
  return { original, duplicate };
}
