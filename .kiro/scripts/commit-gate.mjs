// PreToolUse hook. Reads the hook event JSON on stdin. For a git commit or
// git push it runs the copy-rule and data checks and exits 2 on the first failure.
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { isCommitOrPush } from "./hook-lib.mjs";

const STEPS = [
  { cwd: "midnight-code-hunt", command: "npx vitest --run test/content" },
  { cwd: "midnight-code-hunt", command: "npx vitest --run test/data" },
  { cwd: "dead-circuit-check", command: "npx vitest --run test/content" },
  { cwd: "dead-circuit-check", command: "npx vitest --run src/data" },
  { cwd: "packages/checked-facts-mcp", command: "npm run check:source" },
];

let stdinText = "";
try {
  stdinText = readFileSync(0, "utf8");
} catch {
  stdinText = "";
}

if (!isCommitOrPush(stdinText)) process.exit(0);

const scriptDir = dirname(fileURLToPath(import.meta.url));
const top = spawnSync("git rev-parse --show-toplevel", {
  cwd: scriptDir,
  shell: true,
  encoding: "utf8",
});
const root = (top.stdout || "").trim();
if (top.status !== 0 || root === "") {
  process.stderr.write("commit gate: BLOCKED: cannot find the repo root\n");
  process.exit(2);
}

function tail(text, n) {
  const lines = text.split("\n");
  if (lines[lines.length - 1] === "") lines.pop();
  return lines.slice(-n).join("\n");
}

for (const step of STEPS) {
  const r = spawnSync(step.command, {
    cwd: join(root, step.cwd),
    shell: true,
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
  });
  if (r.status !== 0) {
    const out = (r.stdout || "") + (r.stderr || "") + (r.error ? String(r.error) + "\n" : "");
    process.stderr.write(
      "commit gate: BLOCKED by " + step.cwd + ": " + step.command + "\n" + tail(out, 40) + "\n",
    );
    process.exit(2);
  }
}

process.stdout.write("commit gate: " + STEPS.length + " of " + STEPS.length + " checks passed\n");
process.exit(0);
