// Stop hook. Runs the checks for the files that are changed but not yet committed.
// Exits 1 on the first failure so the failure goes back to the agent.
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { pathsFromPorcelain, planChecks } from "./hook-lib.mjs";

function tail(text, n) {
  const lines = text.split("\n");
  if (lines[lines.length - 1] === "") lines.pop();
  return lines.slice(-n).join("\n");
}

const scriptDir = dirname(fileURLToPath(import.meta.url));
const top = spawnSync("git rev-parse --show-toplevel", {
  cwd: scriptDir,
  shell: true,
  encoding: "utf8",
});
const root = (top.stdout || "").trim();
if (top.status !== 0 || root === "") {
  process.stderr.write("turn check: FAILED: cannot find the repo root\n");
  process.exit(1);
}

const status = spawnSync("git status --porcelain --untracked-files=all", {
  cwd: root,
  shell: true,
  encoding: "utf8",
  maxBuffer: 64 * 1024 * 1024,
});
if (status.status !== 0) {
  process.stderr.write("turn check: FAILED: git status did not run\n" + tail(status.stderr || "", 40) + "\n");
  process.exit(1);
}

const steps = planChecks(pathsFromPorcelain(status.stdout || ""));

if (steps.length === 0) {
  process.stdout.write("turn check: no changed files to check\n");
  process.exit(0);
}

for (const step of steps) {
  const r = spawnSync(step.command, {
    cwd: join(root, step.cwd),
    shell: true,
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
  });
  if (r.status !== 0) {
    const out = (r.stdout || "") + (r.stderr || "") + (r.error ? String(r.error) + "\n" : "");
    process.stderr.write(
      "turn check: FAILED at " + step.cwd + ": " + step.command + "\n" + tail(out, 40) + "\n",
    );
    process.exit(1);
  }
}

process.stdout.write("turn check: " + steps.length + " of " + steps.length + " checks passed\n");
process.exit(0);
