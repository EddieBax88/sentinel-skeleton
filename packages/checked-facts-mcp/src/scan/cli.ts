import path from "node:path";
import { fileURLToPath } from "node:url";
import { PACKAGE_ROOT, REPO_ROOT, repoFilePath } from "../paths";
import { SOURCE_FILES } from "../sources";
import { readBannedEntries } from "./banned";
import { scanPackage, type Violation } from "./sourceScan";

// Command line wrapper for the Source_Scan. Run it with
// `node bin/run-check.mjs scan`, which loads this module. It prints one
// stderr line per violation and sets a nonzero exit code on any failure.

const STEERING_PATH = repoFilePath(".kiro/steering/nec-rules.md");
const RULES_FILE_PATH = fileURLToPath(new URL("./rulesFile.ts", import.meta.url));
const CONTENT_RULES = new Set(["step-count", "banned-word", "pronoun"]);

function shown(file: string): string {
  return path.relative(REPO_ROOT, file) || file;
}

function report(violation: Violation): string {
  const where = violation.line > 0 ? `${shown(violation.path)}:${violation.line}` : shown(violation.path);
  return `${where}: ${violation.rule}: ${violation.token}`;
}

async function run(): Promise<void> {
  const violations = await scanPackage({
    packageRoot: PACKAGE_ROOT,
    dataModules: SOURCE_FILES.map((entry) => ({
      path: repoFilePath(entry.path),
      exportName: entry.exportName,
    })),
    steeringPath: STEERING_PATH,
    rulesFilePath: RULES_FILE_PATH,
  });
  if (violations.length === 0) {
    process.stderr.write("checked-facts-mcp: source scan passed\n");
    return;
  }
  for (const violation of violations) process.stderr.write(`${report(violation)}\n`);
  if (violations.some((violation) => violation.rule === "banned-list-unavailable")) {
    process.stderr.write("checked-facts-mcp: banned-word list is unavailable\n");
  }
  if (violations.some((violation) => CONTENT_RULES.has(violation.rule))) {
    const banned = await readBannedEntries(STEERING_PATH);
    if (banned.ok) {
      process.stderr.write("checked-facts-mcp: banned-word list read from the steering file:\n");
      for (const entry of banned.entries) process.stderr.write(`  ${entry}\n`);
    }
  }
  process.stderr.write(`checked-facts-mcp: source scan failed with ${violations.length} violation(s)\n`);
  process.exitCode = 1;
}

try {
  await run();
} catch (cause) {
  const detail = cause instanceof Error ? (cause.stack ?? cause.message) : String(cause);
  process.stderr.write(`checked-facts-mcp: source scan could not run: ${detail}\n`);
  process.exitCode = 1;
}
