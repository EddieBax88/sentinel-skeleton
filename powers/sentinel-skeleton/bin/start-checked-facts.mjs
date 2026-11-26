// Launcher for the checked-facts server. It finds the clone of the repository,
// then loads the server start file of that clone. Stdout belongs to the MCP
// protocol, so this file writes only to stderr.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { failureMessage, findRepo, formatLine, SERVER_ENTRY } from "./find-repo.mjs";

const launcherDir = fs.realpathSync(path.dirname(fileURLToPath(import.meta.url)));
let cwd = "";
try {
  cwd = process.cwd();
} catch {
  cwd = "unknown";
}

const found = findRepo({ env: process.env, launcherDir, cwd, home: os.homedir() });
const line = formatLine({
  rule: found.rule,
  root: found.root,
  cwd,
  launcherDir,
  pluginRoot: process.env.PLUGIN_ROOT,
});

process.stderr.write(line + "\n");
try {
  fs.appendFileSync(
    path.join(os.tmpdir(), "sentinel-skeleton-power.log"),
    new Date().toISOString() + " " + line + "\n",
  );
} catch {
  // A log failure is ignored.
}

if (found.root === null) {
  process.stderr.write(failureMessage(found) + "\n");
  process.exitCode = 1;
} else {
  await import(pathToFileURL(path.join(found.root, SERVER_ENTRY)).href);
}
