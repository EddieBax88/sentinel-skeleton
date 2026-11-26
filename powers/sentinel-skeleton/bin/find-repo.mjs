// Helpers that find the clone of the sentinel-skeleton repository.
// Nothing in this file writes to the protocol stream of the server.
import fs from "node:fs";
import path from "node:path";

/** A folder is the clone when it holds this file. */
export const SERVER_ENTRY = path.join("packages", "checked-facts-mcp", "bin", "start.mjs");

export function isClone(dir) {
  try {
    return fs.statSync(path.join(dir, SERVER_ENTRY)).isFile();
  } catch {
    return false;
  }
}

/** Tries start, then each folder above it. Returns the clone or null. */
export function climb(start) {
  if (typeof start !== "string" || start === "") return null;
  let dir = path.resolve(start);
  for (;;) {
    if (isClone(dir)) return dir;
    const up = path.dirname(dir);
    if (up === dir) return null;
    dir = up;
  }
}

export function pointerPath(home) {
  return path.join(home, ".config", "sentinel-skeleton", "repo-root");
}

/** First line of the pointer file, or null when it is missing or empty. */
export function readPointer(home) {
  try {
    const first = fs.readFileSync(pointerPath(home), "utf8").split("\n")[0].trim();
    return first === "" ? null : first;
  } catch {
    return null;
  }
}

export function writePointer(home, root) {
  const file = pointerPath(home);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, root + "\n");
  return file;
}

/**
 * Applies the four rules in order and takes the first that finds the clone.
 * Returns { rule, root, badEnv }. The rule is env, launcher, cwd, pointer or none.
 * When the variable is set but wrong, the rule is env, root is null, and badEnv
 * holds the value. The later rules are then not tried.
 */
export function findRepo({ env, launcherDir, cwd, home }) {
  const set = env.SENTINEL_SKELETON_ROOT;
  if (typeof set === "string" && set !== "") {
    const dir = path.resolve(set);
    return isClone(dir) ? { rule: "env", root: dir } : { rule: "env", root: null, badEnv: set };
  }
  const fromLauncher = climb(launcherDir);
  if (fromLauncher) return { rule: "launcher", root: fromLauncher };
  const fromCwd = climb(cwd);
  if (fromCwd) return { rule: "cwd", root: fromCwd };
  const pointed = readPointer(home);
  if (pointed && isClone(path.resolve(pointed))) return { rule: "pointer", root: path.resolve(pointed) };
  return { rule: "none", root: null };
}

export function formatLine({ rule, root, cwd, launcherDir, pluginRoot }) {
  return (
    "sentinel-skeleton power: rule=" + rule +
    " root=" + (root || "none") +
    " cwd=" + cwd +
    " launcher=" + launcherDir +
    " plugin_root=" + (pluginRoot === undefined ? "unset" : pluginRoot)
  );
}

/** One plain line that tells the reader what failed and how to fix it. */
export function failureMessage(found) {
  if (found.badEnv !== undefined) {
    return (
      "sentinel-skeleton power: SENTINEL_SKELETON_ROOT is set to " + found.badEnv +
      " and that folder is not the clone. Point it at the clone, or unset it."
    );
  }
  return (
    "sentinel-skeleton power: the clone of the repository was not found. " +
    "Fix it in one of two ways: run node powers/sentinel-skeleton/bin/link-repo.mjs from the clone, " +
    "or set SENTINEL_SKELETON_ROOT to the clone folder."
  );
}
