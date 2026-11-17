// Manual fresh-clone confirmation. Not part of the package verify chain.
//
// Usage: node bin/fresh-clone-check.mjs <base-commit> <commit-to-test>
//
// It clones the repository (committed content only) into a temporary folder,
// installs, runs the root verify, and compares the result with the base commit:
//   - the core package has no diff;
//   - both apps differ only in the four files approved in task 1.1;
//   - each app's built dist output matches the dist built from the base commit
//     (same file list, same content hashes);
//   - both apps' Vitest suites pass in single-run mode.
// Every temporary folder is removed on exit, success or failure.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtempSync, readdirSync, readFileSync, rmSync, existsSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const REPO_ROOT = fileURLToPath(new URL("../../../", import.meta.url));
const CORE_DIR = "packages/skeleton-core";
const APPS = ["dead-circuit-check", "midnight-code-hunt"];
const APPROVED_APP_FILES = new Set([
  "dead-circuit-check/test/support/readingLevel.ts",
  "midnight-code-hunt/test/support/readingLevel.ts",
  "dead-circuit-check/test/content/readingLevel.test.ts",
  "midnight-code-hunt/test/content/readingLevel.test.ts",
]);
/** Everything the working tree must have committed for the check to be meaningful. */
const CHECKED_PATHS = [CORE_DIR, ...APPS];

class CheckError extends Error {}

function fail(message) {
  throw new CheckError(message);
}

function run(command, args, cwd, { capture = false } = {}) {
  const result = spawnSync(command, args, {
    cwd,
    encoding: "utf8",
    stdio: capture ? ["ignore", "pipe", "pipe"] : "inherit",
    maxBuffer: 256 * 1024 * 1024,
  });
  if (result.error) fail(`could not run ${command}: ${result.error.message}`);
  return result;
}

function git(args, cwd = REPO_ROOT) {
  const result = run("git", args, cwd, { capture: true });
  if (result.status !== 0) {
    fail(`git ${args.join(" ")} failed: ${(result.stderr || "").trim()}`);
  }
  return result.stdout;
}

function resolveCommit(ref, label) {
  const result = run("git", ["rev-parse", "--verify", `${ref}^{commit}`], REPO_ROOT, {
    capture: true,
  });
  if (result.status !== 0) fail(`${label} "${ref}" is not a commit in this repository`);
  return result.stdout.trim();
}

function requireCleanCheckedPaths() {
  const status = git(["status", "--porcelain", "--", ...CHECKED_PATHS]);
  const lines = status.split("\n").filter((line) => line.trim() !== "");
  if (lines.length > 0) {
    fail(
      "uncommitted changes under the checked paths. Commit or discard them first:\n" +
        lines.map((line) => `  ${line}`).join("\n"),
    );
  }
}

function cloneAt(commit, dir) {
  const clone = run("git", ["clone", "--quiet", "--no-checkout", REPO_ROOT, dir], REPO_ROOT, {
    capture: true,
  });
  if (clone.status !== 0) fail(`git clone failed: ${(clone.stderr || "").trim()}`);
  git(["checkout", "--quiet", "--detach", commit], dir);
}

function npm(args, cwd) {
  const result = run("npm", args, cwd);
  return result.status;
}

function installAndBuild(dir, label) {
  console.log(`\n== ${label}: npm install`);
  if (npm(["install"], dir) !== 0) fail(`${label}: npm install failed`);
  for (const app of APPS) {
    console.log(`\n== ${label}: build ${app}`);
    if (npm(["run", "build", "--workspace", app], dir) !== 0) {
      fail(`${label}: build of ${app} failed`);
    }
  }
}

function listFiles(dir) {
  const out = [];
  const walk = (current) => {
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      const full = join(current, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.isFile()) out.push(full);
    }
  };
  walk(dir);
  return out;
}

/** Map of relative path (forward slashes) to sha256 of the content. */
function hashTree(dir) {
  if (!existsSync(dir) || !statSync(dir).isDirectory()) fail(`missing build output: ${dir}`);
  const map = new Map();
  for (const file of listFiles(dir).sort()) {
    const key = relative(dir, file).split(sep).join("/");
    map.set(key, createHash("sha256").update(readFileSync(file)).digest("hex"));
  }
  return map;
}

function compareTrees(app, baseTree, testTree) {
  const problems = [];
  for (const [name, hash] of baseTree) {
    if (!testTree.has(name)) problems.push(`${app}/dist: missing in tested build: ${name}`);
    else if (testTree.get(name) !== hash) problems.push(`${app}/dist: content differs: ${name}`);
  }
  for (const name of testTree.keys()) {
    if (!baseTree.has(name)) problems.push(`${app}/dist: extra in tested build: ${name}`);
  }
  return problems;
}

function diffNames(base, test, paths) {
  const out = git(["diff", "--name-only", `${base}`, `${test}`, "--", ...paths]);
  return out.split("\n").filter((line) => line !== "");
}

function main() {
  const [baseArg, testArg, ...extra] = process.argv.slice(2);
  if (!baseArg || !testArg || extra.length > 0) {
    fail("usage: node bin/fresh-clone-check.mjs <base-commit> <commit-to-test>");
  }
  const base = resolveCommit(baseArg, "base commit");
  const test = resolveCommit(testArg, "commit to test");
  requireCleanCheckedPaths();

  const problems = [];

  // Source diffs against the base commit.
  const coreDiff = diffNames(base, test, [CORE_DIR]);
  if (coreDiff.length > 0) {
    problems.push(`${CORE_DIR} differs from base:\n${coreDiff.map((f) => `  ${f}`).join("\n")}`);
  }
  const appDiff = diffNames(base, test, APPS);
  const unexpected = appDiff.filter((file) => !APPROVED_APP_FILES.has(file));
  if (unexpected.length > 0) {
    problems.push(
      `app files differ from base beyond the four approved files:\n${unexpected
        .map((f) => `  ${f}`)
        .join("\n")}`,
    );
  }

  const testDir = mkdtempSync(join(tmpdir(), "checked-facts-clone-"));
  const baseDir = mkdtempSync(join(tmpdir(), "checked-facts-base-"));
  const cleanup = () => {
    for (const dir of [testDir, baseDir]) {
      try {
        rmSync(dir, { recursive: true, force: true });
      } catch (error) {
        console.error(`could not remove ${dir}: ${error.message}`);
      }
    }
  };
  process.once("SIGINT", () => {
    cleanup();
    process.exit(130);
  });
  process.once("SIGTERM", () => {
    cleanup();
    process.exit(143);
  });

  console.log(`fresh clone folder: ${testDir}`);
  console.log(`base clone folder: ${baseDir}`);
  try {
    cloneAt(test, testDir);
    cloneAt(base, baseDir);

    console.log("\n== fresh clone: npm install");
    if (npm(["install"], testDir) !== 0) fail("fresh clone: npm install failed");

    console.log("\n== fresh clone: npm run verify");
    if (npm(["run", "verify"], testDir) !== 0) fail("fresh clone: root npm run verify did not exit 0");

    for (const app of APPS) {
      console.log(`\n== fresh clone: single-run tests for ${app}`);
      if (npm(["run", "test", "--workspace", app], testDir) !== 0) {
        problems.push(`${app}: test suite failed in the fresh clone`);
      }
    }

    // The root verify already built each app in the fresh clone. Build the base commit now.
    installAndBuild(baseDir, "base clone");
    for (const app of APPS) {
      const tested = hashTree(join(testDir, app, "dist"));
      const original = hashTree(join(baseDir, app, "dist"));
      console.log(`${app}/dist: ${tested.size} files in tested build, ${original.size} in base build`);
      problems.push(...compareTrees(app, original, tested));
    }
  } finally {
    cleanup();
    console.log("\ntemporary folders removed");
  }

  if (problems.length > 0) fail(`fresh-clone check found problems:\n${problems.join("\n")}`);
  console.log("\nfresh-clone check passed");
}

try {
  main();
} catch (error) {
  if (error instanceof CheckError) {
    console.error(`fresh-clone-check: ${error.message}`);
    process.exit(1);
  }
  throw error;
}
