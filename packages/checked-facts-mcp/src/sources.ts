import { fileURLToPath } from "node:url";
import type { AuditRecord, CalcPluginDef, TermPack } from "@sentinel/skeleton-core";
import { buildBoxFill } from "../../../dead-circuit-check/src/logic/calc/boxFill";
import { buildConduitFill } from "../../../dead-circuit-check/src/logic/calc/conduitFill";
import { buildMotor } from "../../../dead-circuit-check/src/logic/calc/motor";
import type { CalcResult } from "../../../dead-circuit-check/src/logic/calc/result";
import type { Fields } from "../../../dead-circuit-check/src/logic/fields";
import type { AnyDataSet } from "../../../dead-circuit-check/src/logic/filterCalculators";
import type {
  BoxFillDataSet,
  ConduitFillDataSet,
  MotorDataSet,
} from "../../../dead-circuit-check/src/data/types";
import type { CheckedNamesFile } from "../../../midnight-code-hunt/src/logic/displayName";
import type { DrillRecord } from "../../../midnight-code-hunt/src/model/types";
import { repoFileUrl } from "./paths";

export type CalcPlugin = CalcPluginDef<Fields, CalcResult>;

/** One calculator data set with the plugin built from it once at startup. */
export type CalcSource = {
  /** The export identifier of the data object. Never a data value. */
  readonly registryKey: string;
  readonly dataSet: AnyDataSet;
  readonly plugin: CalcPlugin;
};

/** One term pack with its audit list. Paths are repository-relative. */
export type PackPair = {
  readonly packPath: string;
  readonly auditPath: string;
  readonly pack: TermPack;
  readonly audit: readonly AuditRecord[];
};

export type LoadedSources = {
  /** Sorted by registryKey in code-unit order. */
  readonly calculators: readonly CalcSource[];
  readonly namesFiles: readonly CheckedNamesFile[];
  readonly drills: readonly DrillRecord[];
  readonly boxFill: BoxFillDataSet;
  readonly conduitFill: ConduitFillDataSet;
  readonly motor: MotorDataSet;
  /** One pair per term pack data file, sorted by packPath in code point order. */
  readonly termPacks: readonly PackPair[];
};

type FileEntry = { readonly path: string; readonly exportName: string };

const BOX: FileEntry = { path: "dead-circuit-check/src/data/boxFill.data.ts", exportName: "boxFillData" };
const CONDUIT: FileEntry = {
  path: "dead-circuit-check/src/data/conduitFill.data.ts",
  exportName: "conduitFillData",
};
const MOTOR: FileEntry = { path: "dead-circuit-check/src/data/motor.data.ts", exportName: "motorData" };
const NAMES_2026: FileEntry = {
  path: "midnight-code-hunt/src/data/checkedNames2026.ts",
  exportName: "checkedNames2026",
};
const NAMES_2023: FileEntry = {
  path: "midnight-code-hunt/src/data/checkedNames2023.ts",
  exportName: "checkedNames2023",
};
const DRILLS: FileEntry = {
  path: "midnight-code-hunt/src/data/drillLibrary.ts",
  exportName: "DRILL_LIBRARY",
};

const PACK_DEAD: FileEntry = {
  path: "dead-circuit-check/src/data/termPack.es2023.ts",
  exportName: "termPackEs2023",
};
const AUDIT_DEAD: FileEntry = {
  path: "dead-circuit-check/src/data/termPack.es2023.audit.ts",
  exportName: "termPackEs2023Audit",
};
const PACK_MIDNIGHT: FileEntry = {
  path: "midnight-code-hunt/src/data/termPack.es2023.ts",
  exportName: "termPackEs2023",
};
const AUDIT_MIDNIGHT: FileEntry = {
  path: "midnight-code-hunt/src/data/termPack.es2023.audit.ts",
  exportName: "termPackEs2023Audit",
};

/** The ten Source_Data_Files by URL and export name. */
export const SOURCE_FILES: readonly FileEntry[] = [
  BOX,
  CONDUIT,
  MOTOR,
  NAMES_2026,
  NAMES_2023,
  DRILLS,
  PACK_DEAD,
  AUDIT_DEAD,
  PACK_MIDNIGHT,
  AUDIT_MIDNIGHT,
];

const PACK_PAIR_ENTRIES: readonly { readonly pack: FileEntry; readonly audit: FileEntry }[] = [
  { pack: PACK_DEAD, audit: AUDIT_DEAD },
  { pack: PACK_MIDNIGHT, audit: AUDIT_MIDNIGHT },
];

function fail(path: string, cause: unknown): never {
  const text = cause instanceof Error ? cause.message : String(cause);
  // Nothing has been written to stdout at this point.
  process.stderr.write(`checked-facts-mcp: cannot load ${path}: ${text}\n`);
  process.exit(1);
}

/** Each file is imported on its own, in its own try/catch, so a failure names that file. */
async function loadExport(entry: FileEntry): Promise<unknown> {
  const url = repoFileUrl(entry.path);
  const shownPath = fileURLToPath(url);
  try {
    const mod: Record<string, unknown> = await import(url.href);
    if (!Object.hasOwn(mod, entry.exportName) || mod[entry.exportName] == null) {
      throw new Error(`export ${entry.exportName} is missing`);
    }
    return mod[entry.exportName];
  } catch (cause) {
    return fail(shownPath, cause);
  }
}

function byKey(a: CalcSource, b: CalcSource): number {
  return a.registryKey < b.registryKey ? -1 : a.registryKey > b.registryKey ? 1 : 0;
}

/** Load all ten files, build each calculator once, and return them. Exits 1 on any load failure. */
export async function loadSources(): Promise<LoadedSources> {
  const boxFill = (await loadExport(BOX)) as BoxFillDataSet;
  const conduitFill = (await loadExport(CONDUIT)) as ConduitFillDataSet;
  const motor = (await loadExport(MOTOR)) as MotorDataSet;
  const names2026 = (await loadExport(NAMES_2026)) as CheckedNamesFile;
  const names2023 = (await loadExport(NAMES_2023)) as CheckedNamesFile;
  const drills = (await loadExport(DRILLS)) as readonly DrillRecord[];

  const termPacks: PackPair[] = [];
  for (const pair of PACK_PAIR_ENTRIES) {
    const pack = (await loadExport(pair.pack)) as TermPack;
    const audit = (await loadExport(pair.audit)) as readonly AuditRecord[];
    termPacks.push({ packPath: pair.pack.path, auditPath: pair.audit.path, pack, audit });
  }
  // Code point order, not locale order.
  termPacks.sort((a, b) => (a.packPath < b.packPath ? -1 : a.packPath > b.packPath ? 1 : 0));

  const calculators: CalcSource[] = [
    { registryKey: BOX.exportName, dataSet: boxFill, plugin: buildBoxFill(boxFill) },
    { registryKey: CONDUIT.exportName, dataSet: conduitFill, plugin: buildConduitFill(conduitFill) },
    { registryKey: MOTOR.exportName, dataSet: motor, plugin: buildMotor(motor) },
  ].sort(byKey);

  return {
    calculators,
    namesFiles: [names2026, names2023],
    drills,
    boxFill,
    conduitFill,
    motor,
    termPacks,
  };
}
