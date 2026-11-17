import { readFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { readBannedEntries } from "./banned";
import { bannedEntryPattern, numberBeforeStepPattern, pronounPattern } from "./contentRules";
import { listPackageFiles } from "./packageFiles";
import {
  citationPattern,
  collectDataTokens,
  decimalPattern,
  innerSection,
  type DataTokens,
} from "./tokens";

export type RuleId =
  | "data-string"
  | "citation-token"
  | "decimal-number"
  | "step-count"
  | "banned-word"
  | "pronoun"
  | "data-file-unreadable"
  | "package-file-unreadable"
  | "banned-list-unavailable";

export type Violation = {
  /** Absolute path of the file the violation belongs to. */
  readonly path: string;
  /** One-based line number, or 0 when the violation is about a whole file. */
  readonly line: number;
  readonly rule: RuleId;
  readonly token: string;
};

/** One Source_Data_File: absolute path and the name of its export. */
export type DataModule = { readonly path: string; readonly exportName: string };

export type ScanOptions = {
  readonly packageRoot: string;
  readonly dataModules: readonly DataModule[];
  readonly steeringPath: string;
  /** Exempt from the step-count rule and the pronoun check, compared by exact resolved path. */
  readonly rulesFilePath: string;
};

function lineOf(text: string, index: number): number {
  let line = 1;
  for (let at = text.indexOf("\n"); at !== -1 && at < index; at = text.indexOf("\n", at + 1)) line += 1;
  return line;
}

async function loadDataRoots(
  modules: readonly DataModule[],
  violations: Violation[],
): Promise<unknown[]> {
  const roots: unknown[] = [];
  for (const module of modules) {
    try {
      const loaded: Record<string, unknown> = await import(pathToFileURL(module.path).href);
      if (!Object.hasOwn(loaded, module.exportName) || loaded[module.exportName] == null) {
        throw new Error(`export ${module.exportName} is missing`);
      }
      roots.push(loaded[module.exportName]);
    } catch (cause) {
      violations.push({
        path: module.path,
        line: 0,
        rule: "data-file-unreadable",
        token: (cause as Error).message,
      });
    }
  }
  return roots;
}

function scanDataTokens(file: string, text: string, data: DataTokens, out: Violation[]): void {
  for (const value of data.strings) {
    for (let at = text.indexOf(value); at !== -1; at = text.indexOf(value, at + 1)) {
      out.push({ path: file, line: lineOf(text, at), rule: "data-string", token: value });
    }
  }
  for (const match of text.matchAll(citationPattern())) {
    const token = match[0];
    if (data.citations.has(token)) {
      out.push({ path: file, line: lineOf(text, match.index), rule: "citation-token", token });
      continue;
    }
    // A table reference whose whole token is not in the data may still hold a section that is.
    const inner = innerSection(token);
    if (inner !== token && data.citations.has(inner)) {
      out.push({ path: file, line: lineOf(text, match.index), rule: "citation-token", token: inner });
    }
  }
  for (const match of text.matchAll(decimalPattern())) {
    if (data.decimals.has(Number(match[0]))) {
      out.push({ path: file, line: lineOf(text, match.index), rule: "decimal-number", token: match[0] });
    }
  }
}

function scanPattern(file: string, text: string, rule: RuleId, pattern: RegExp, out: Violation[]): void {
  for (const match of text.matchAll(pattern)) {
    out.push({ path: file, line: lineOf(text, match.index), rule, token: match[0] });
  }
}

/**
 * Scans every Package_File. Returns the violations in file order. A data file
 * that cannot be read, or a banned-word list that is unavailable, is a
 * violation too, so a pass is never reported in those cases.
 */
export async function scanPackage(options: ScanOptions): Promise<Violation[]> {
  const violations: Violation[] = [];
  const roots = await loadDataRoots(options.dataModules, violations);
  const data = collectDataTokens(roots);
  const banned = await readBannedEntries(options.steeringPath);
  if (!banned.ok) {
    violations.push({
      path: options.steeringPath,
      line: 0,
      rule: "banned-list-unavailable",
      token: banned.reason,
    });
  }
  const exempt = path.resolve(options.rulesFilePath);
  const files = await listPackageFiles(options.packageRoot);
  for (const file of files) {
    let text: string;
    try {
      text = await readFile(file, "utf8");
    } catch (cause) {
      violations.push({
        path: file,
        line: 0,
        rule: "package-file-unreadable",
        token: (cause as Error).message,
      });
      continue;
    }
    scanDataTokens(file, text, data, violations);
    if (path.resolve(file) !== exempt) {
      scanPattern(file, text, "step-count", numberBeforeStepPattern(), violations);
      scanPattern(file, text, "pronoun", pronounPattern(), violations);
    }
    if (banned.ok) {
      for (const entry of banned.entries) {
        scanPattern(file, text, "banned-word", bannedEntryPattern(entry), violations);
      }
    }
  }
  return violations;
}
