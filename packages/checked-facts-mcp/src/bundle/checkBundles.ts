import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { PACKAGE_ROOT_URL, REPO_ROOT_URL } from "../paths.js";

export interface BundleFinding {
  readonly app: string;
  readonly kind: "marker" | "build failed" | "no files found to scan";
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
    }
  }
  return findings;
}

export function formatFinding(f: BundleFinding): string {
  if (f.kind === "marker") {
    return `checked-facts-mcp: app bundle check: ${f.app}: ${f.file ?? ""} contains marker ${f.marker ?? ""}`;
  }
  const detail = f.detail === undefined ? "" : ` (${f.detail})`;
  return `checked-facts-mcp: app bundle check: ${f.app}: ${f.kind}${detail}`;
}

/** Check both apps of the repository this package sits in. */
export function checkRepositoryBundles(): BundleFinding[] {
  return checkBundles({
    repoRootUrl: REPO_ROOT_URL,
    apps: APP_FOLDERS,
    markers: readMarkers(),
  });
}
