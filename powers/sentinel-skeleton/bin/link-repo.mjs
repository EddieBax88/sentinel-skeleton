// Run from the clone: node powers/sentinel-skeleton/bin/link-repo.mjs
// Records the clone in .config/sentinel-skeleton/repo-root under the home folder,
// so the launcher can find the clone when the power is installed as a copy.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { climb, writePointer } from "./find-repo.mjs";

const here = fs.realpathSync(path.dirname(fileURLToPath(import.meta.url)));
const root = climb(here);

if (root === null) {
  process.stderr.write(
    "link-repo.mjs: this copy is not inside a clone of the repository, so nothing was written. " +
      "Run it from the clone, or set SENTINEL_SKELETON_ROOT instead.\n",
  );
  process.exitCode = 1;
} else {
  const file = writePointer(os.homedir(), root);
  console.log("link-repo.mjs wrote " + root + " to " + file);
}
