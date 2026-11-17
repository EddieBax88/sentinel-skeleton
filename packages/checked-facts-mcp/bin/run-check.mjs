// Launcher for the package checks: `scan` and `bundle`.
import { fileURLToPath } from "node:url";
import { bootstrap } from "./bootstrap.mjs";

const TARGETS = {
  scan: new URL("../src/scan/cli.ts", import.meta.url),
  bundle: new URL("../src/bundle/cli.ts", import.meta.url),
};

const [subcommand, ...rest] = process.argv.slice(2);
const target = Object.hasOwn(TARGETS, subcommand ?? "") ? TARGETS[subcommand] : undefined;
if (target === undefined) {
  process.stderr.write("checked-facts-mcp: usage: run-check.mjs scan|bundle\n");
  process.exit(1);
}

await bootstrap();
// The check modules read their arguments from argv, so hand them the rest.
process.argv = [process.argv[0], fileURLToPath(target), ...rest];
await import(target.href);
