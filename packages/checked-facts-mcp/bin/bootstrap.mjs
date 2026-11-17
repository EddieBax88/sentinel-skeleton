// Plain-JavaScript bootstrap shared by every launcher in this folder.
// Order: version check, stdout guard, tsx, then the alias hook.
import { register } from "node:module";
import { Writable } from "node:stream";

const PREFIX = "checked-facts-mcp:";
const MIN_MAJOR = 20;
const MIN_MINOR = 6;

/** Returns true when the given Node version string is 20.6 or newer. */
export function isSupportedNode(version) {
  const [major, minor] = String(version).split(".").map((part) => Number.parseInt(part, 10));
  if (!Number.isInteger(major) || !Number.isInteger(minor)) return false;
  return major > MIN_MAJOR || (major === MIN_MAJOR && minor >= MIN_MINOR);
}

function fail(message) {
  process.stderr.write(`${PREFIX} ${message}\n`);
  process.exit(1);
}

function guardStdout() {
  const realWrite = process.stdout.write.bind(process.stdout);
  const toStderr = (...args) => process.stderr.write(...args);
  process.stdout.write = toStderr;
  console.log = console.error;
  console.info = console.error;
  console.debug = console.error;
  return new Writable({
    write(chunk, _encoding, callback) {
      realWrite(chunk, callback);
    },
  });
}

/**
 * Installs the guard and the loaders. Returns a writable that writes to the
 * saved real stdout. Exits 1 with a stderr message on an old Node or a
 * missing dependency.
 */
export async function bootstrap() {
  if (!isSupportedNode(process.versions.node)) {
    fail(`Node ${MIN_MAJOR}.${MIN_MINOR} or newer is required, found ${process.versions.node}.`);
  }
  const protocolOut = guardStdout();
  let registerTsx;
  try {
    ({ register: registerTsx } = await import("tsx/esm/api"));
  } catch (cause) {
    if (cause && cause.code === "ERR_MODULE_NOT_FOUND") {
      fail("the tsx module is missing. Run npm install at the repository root, then start again.");
    }
    throw cause;
  }
  registerTsx();
  register(new URL("./alias-hooks.mjs", import.meta.url));
  return protocolOut;
}
