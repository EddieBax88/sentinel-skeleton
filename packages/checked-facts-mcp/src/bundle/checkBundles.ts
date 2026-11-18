import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { PACKAGE_ROOT_URL, REPO_ROOT_URL, repoFileUrl } from "../paths.js";
import { SOURCE_FILES } from "../sources.js";

export interface BundleFinding {
  readonly app: string;
  readonly kind:
    | "marker"
    | "read-at value"
    | "audit file unreadable"
    | "build failed"
    | "no files found to scan";
  /** Path of the offending file, relative to the app folder (marker findings only). */
  readonly file?: string;
  readonly marker?: string;
  readonly detail?: string;
}

export interface CheckBundlesOptions {
  /** Repository root as a URL ending with a slash. */
  readonly repoRootUrl: URL;
  readonly apps: readonly string[];
  readonly markers: readonly string[];
  /** Runs the app's build script; returns null on success or a reason on failure. */
  readonly build?: (appDir: string) => string | null;
  /** Read_At values of the audit records, read at run time. Empty or absent means no search. */
  readonly readAtValues?: readonly string[];
  /** Audit files that could not be read or parsed, each reported as a finding. */
  readonly auditFailures?: readonly { readonly file: string; readonly detail: string }[];
}

export interface AuditValues {
  readonly readAtValues: readonly string[];
  readonly auditFailures: readonly { readonly file: string; readonly detail: string }[];
}

/** Paths (relative to the repository root) of the audit files in the source table. */
export function auditFilePaths(): { path: string; exportName: string }[] {
  return SOURCE_FILES.filter((entry) => /\.audit\.ts$/.test(entry.path)).map((entry) => ({
    path: entry.path,
    exportName: entry.exportName,
  }));
}

/**
 * Reads the Read_At value of every record in each audit file by import. A file
 * that cannot be imported, or whose export is not a list of records with a
 * text readAt, is reported by path and contributes no values.
 */
export async function loadAuditValues(
  files: readonly { path: string; exportName: string }[] = auditFilePaths(),
  resolveUrl: (relativePath: string) => URL = repoFileUrl,
): Promise<AuditValues> {
  const readAtValues: string[] = [];
  const auditFailures: { file: string; detail: string }[] = [];
  for (const entry of files) {
    try {
      const mod: Record<string, unknown> = await import(resolveUrl(entry.path).href);
      const list = Object.hasOwn(mod, entry.exportName) ? mod[entry.exportName] : undefined;
      if (!Array.isArray(list)) throw new Error(`export ${entry.exportName} is not a list`);
      const values: string[] = [];
      for (const record of list) {
        const value = (record as { readAt?: unknown } | null)?.readAt;
        if (typeof value !== "string") throw new Error("a record has no text readAt");
        if (value.trim() !== "") values.push(value);
      }
      readAtValues.push(...values);
    } catch (cause) {
      auditFailures.push({
        file: entry.path,
        detail: cause instanceof Error ? cause.message : String(cause),
      });
    }
  }
  return { readAtValues, auditFailures };
}

export const APP_FOLDERS: readonly string[] = ["midnight-code-hunt", "dead-circuit-check"];

/**
 * Marker_Strings, read at run time from this package's package.json:
 * the package name and the key in `dependencies` that starts with the SDK scope.
 */
export function readMarkers(): string[] {
  const pkg = JSON.parse(
    readFileSync(fileURLToPath(new URL("package.json", PACKAGE_ROOT_URL)), "utf8"),
  ) as { name?: unknown; dependencies?: Record<string, unknown> };
  const markers: string[] = [];
  if (typeof pkg.name === "string" && pkg.name.length > 0) markers.push(pkg.name);
  const sdk = Object.keys(pkg.dependencies ?? {}).find((k) => k.startsWith("@modelcontextprotocol/"));
  if (sdk !== undefined) markers.push(sdk);
  if (markers.length !== 2) {
    throw new Error("could not read both marker strings from package.json");
  }
  return markers;
}

/** Default build: `<npm_execpath> run build` with the app folder as working folder. */
export function runAppBuild(appDir: string): string | null {
  const execpath = process.env.npm_execpath;
  const result =
    execpath !== undefined && execpath !== ""
      ? spawnSync(process.execPath, [execpath, "run", "build"], {
          cwd: appDir,
          stdio: ["ignore", 2, 2],
        })
      : spawnSync("npm", ["run", "build"], {
          cwd: appDir,
          stdio: ["ignore", 2, 2],
          shell: process.platform === "win32",
        });
  if (result.error !== undefined) return result.error.message;
  if (result.status !== 0) return `exit code ${String(result.status)}`;
  return null;
}

function listFiles(dir: string, prefix = ""): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const rel = prefix === "" ? entry.name : `${prefix}/${entry.name}`;
    if (entry.isDirectory()) out.push(...listFiles(`${dir}/${entry.name}`, rel));
    else if (entry.isFile()) out.push(rel);
  }
  return out.sort();
}

export function checkBundles(options: CheckBundlesOptions): BundleFinding[] {
  const build = options.build ?? runAppBuild;
  const findings: BundleFinding[] = [];
  const readAtValues = options.readAtValues ?? [];

  for (const failure of options.auditFailures ?? []) {
    findings.push({ app: "-", kind: "audit file unreadable", file: failure.file, detail: failure.detail });
  }

  for (const app of options.apps) {
    const appDir = fileURLToPath(new URL(`${app}/`, options.repoRootUrl));
    const distDir = `${appDir}dist`;

    if (!existsSync(distDir)) {
      const failure = build(appDir);
      if (failure !== null) {
        findings.push({ app, kind: "build failed", detail: failure });
        continue;
      }
    }

    let files: string[] = [];
    try {
      files = listFiles(distDir);
    } catch {
      files = [];
    }
    if (files.length === 0) {
      findings.push({ app, kind: "no files found to scan" });
      continue;
    }

    for (const file of files) {
      const bytes = readFileSync(`${distDir}/${file}`);
      for (const marker of options.markers) {
        if (bytes.includes(marker)) {
          findings.push({ app, kind: "marker", file: `dist/${file}`, marker });
        }
      }
      // One finding per file; the value itself is never copied into the finding.
      if (readAtValues.some((value) => bytes.includes(value))) {
        findings.push({ app, kind: "read-at value", file: `dist/${file}` });
      }
    }
  }
  return findings;
}

export function formatFinding(f: BundleFinding): string {
  if (f.kind === "marker") {
    return `checked-facts-mcp: app bundle check: ${f.app}: ${f.file ?? ""} contains marker ${f.marker ?? ""}`;
  }
  if (f.kind === "read-at value") {
    return `checked-facts-mcp: app bundle check: ${f.app}: ${f.file ?? ""} contains a read-at value`;
  }
  if (f.kind === "audit file unreadable") {
    return `checked-facts-mcp: app bundle check: ${f.file ?? ""} cannot be read or parsed (${f.detail ?? ""})`;
  }
  const detail = f.detail === undefined ? "" : ` (${f.detail})`;
  return `checked-facts-mcp: app bundle check: ${f.app}: ${f.kind}${detail}`;
}

/** Check both apps of the repository this package sits in. */
export async function checkRepositoryBundles(): Promise<BundleFinding[]> {
  const audit = await loadAuditValues();
  return checkBundles({
    repoRootUrl: REPO_ROOT_URL,
    apps: APP_FOLDERS,
    markers: readMarkers(),
    ...audit,
  });
}
