import { spawnSync } from "node:child_process";
import { readdir, open } from "node:fs/promises";
import path from "node:path";

// Package_File: a text file at any depth under the package root, other than a
// file under a folder named node_modules, a file that version control ignores,
// and a binary file. This defines the set of scanned files. It is not a list
// that suppresses a match.

const BINARY_PROBE_BYTES = 8000;
const VCS_FOLDER = ".git";
const DEPENDENCY_FOLDER = "node_modules";

async function walk(folder: string, found: string[]): Promise<void> {
  const entries = await readdir(folder, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.isDirectory()) {
      if (entry.name === DEPENDENCY_FOLDER || entry.name === VCS_FOLDER) continue;
      await walk(path.join(folder, entry.name), found);
    } else if (entry.isFile()) {
      found.push(path.join(folder, entry.name));
    }
  }
}

/** Absolute paths that version control ignores. Empty outside a git work tree. */
function ignoredByVersionControl(packageRoot: string, files: readonly string[]): Set<string> {
  if (files.length === 0) return new Set();
  const relative = files.map((file) => path.relative(packageRoot, file).split(path.sep).join("/"));
  const result = spawnSync("git", ["check-ignore", "-z", "--stdin"], {
    cwd: packageRoot,
    input: relative.join("\0"),
    encoding: "utf8",
  });
  if (result.error !== undefined || result.status !== 0) return new Set();
  const ignored = new Set<string>();
  for (const item of result.stdout.split("\0")) {
    if (item !== "") ignored.add(path.resolve(packageRoot, item));
  }
  return ignored;
}

async function isBinary(file: string): Promise<boolean> {
  const handle = await open(file, "r");
  try {
    const buffer = Buffer.alloc(BINARY_PROBE_BYTES);
    const { bytesRead } = await handle.read(buffer, 0, BINARY_PROBE_BYTES, 0);
    return buffer.subarray(0, bytesRead).includes(0);
  } finally {
    await handle.close();
  }
}

/** Every Package_File under the package root, as absolute paths in code-unit order. */
export async function listPackageFiles(packageRoot: string): Promise<string[]> {
  const root = path.resolve(packageRoot);
  const candidates: string[] = [];
  await walk(root, candidates);
  const ignored = ignoredByVersionControl(root, candidates);
  const kept: string[] = [];
  for (const file of candidates) {
    if (ignored.has(file)) continue;
    if (await isBinary(file)) continue;
    kept.push(file);
  }
  return kept.sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
}
