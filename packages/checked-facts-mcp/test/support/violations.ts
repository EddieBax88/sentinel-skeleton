import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { extractBannedEntries } from "../../src/scan/banned";
import { PRONOUN_WORDS, STEP_PHRASE_SAMPLES } from "../../src/scan/rulesFile";
import { scanPackage, type DataModule, type Violation } from "../../src/scan/sourceScan";
import { collectDataTokens, type DataTokens } from "../../src/scan/tokens";
import { SOURCE_FILES } from "../../src/sources";

// Violating text for the Source_Scan tests. Every piece is read at run time
// from the Rules_File lists, the steering file, or the imported data. No
// violating word, phrase, or value is typed in this file, and a test names a
// rule only by its identifier.

const REPO = fileURLToPath(new URL("../../../../", import.meta.url));
const PACKAGE = fileURLToPath(new URL("../../", import.meta.url));

export const REAL_PACKAGE_ROOT: string = PACKAGE;
export const STEERING_PATH: string = path.join(REPO, ".kiro/steering/nec-rules.md");
export const RULES_FILE_PATH: string = path.join(PACKAGE, "src/scan/rulesFile.ts");

export const DATA_MODULES: readonly DataModule[] = SOURCE_FILES.map((entry) => ({
  path: path.join(REPO, entry.path),
  exportName: entry.exportName,
}));

/** The steering file text, read now. */
export function steeringText(): string {
  return readFileSync(STEERING_PATH, "utf8");
}

/** Banned entries, extracted from the steering file text. */
export function bannedEntries(): string[] {
  return extractBannedEntries(steeringText());
}

export function pronounSamples(): readonly string[] {
  return PRONOUN_WORDS;
}

export function stepPhraseSamples(): readonly string[] {
  return STEP_PHRASE_SAMPLES;
}

/** Tokens gathered from the real data, with the same collector the scan uses. */
export async function dataTokens(): Promise<DataTokens> {
  const roots: unknown[] = [];
  for (const module of DATA_MODULES) {
    const loaded: Record<string, unknown> = await import(pathToFileURL(module.path).href);
    roots.push(loaded[module.exportName]);
  }
  return collectDataTokens(roots);
}

export type DataSamples = {
  readonly dataString: string;
  readonly citation: string;
  readonly decimal: string;
};

/** One plain string, one citation-shaped token, and one decimal value number from the data. */
export async function dataSamples(): Promise<DataSamples> {
  const tokens = await dataTokens();
  const dataString = [...tokens.strings].find((value) => !/\s\n/.test(value) && !value.includes("\n"));
  const citation = [...tokens.citations].find((value) => !value.includes(" "));
  const decimal = [...tokens.decimals][0];
  if (dataString === undefined || citation === undefined || decimal === undefined) {
    throw new Error("the data holds no sample of one class");
  }
  return { dataString, citation, decimal: String(decimal) };
}

export type TempPackage = {
  readonly root: string;
  /** Writes a text file under the temporary package folder and returns its absolute path. */
  write(relative: string, text: string): string;
  /** Runs the scan on the folder. The exempt path is the one given, or none that exists. */
  scan(rulesFilePath?: string): Promise<Violation[]>;
  cleanup(): void;
};

/** A temporary folder that stands in for a package folder. */
export function makeTempPackage(): TempPackage {
  const root = mkdtempSync(path.join(tmpdir(), "cfm-violations-"));
  return {
    root,
    write(relative, text) {
      const target = path.join(root, relative);
      mkdirSync(path.dirname(target), { recursive: true });
      writeFileSync(target, text);
      return target;
    },
    scan(rulesFilePath = path.join(root, "no-exempt-file-here")) {
      return scanPackage({
        packageRoot: root,
        dataModules: DATA_MODULES,
        steeringPath: STEERING_PATH,
        rulesFilePath,
      });
    },
    cleanup() {
      rmSync(root, { recursive: true, force: true });
    },
  };
}

/** Lines of text that join each sample on its own line, so a scan reports a line for each. */
export function onePerLine(samples: readonly string[]): string {
  return `${samples.join("\n")}\n`;
}
