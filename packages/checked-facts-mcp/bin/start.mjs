// Server launcher. Plain JavaScript so Node 20 runs it with no loader.
import { bootstrap } from "./bootstrap.mjs";

const DRAIN_CAP_MS = 1000;
const protocolOut = await bootstrap();

let shuttingDown = false;
async function failAndExit(label, cause) {
  if (shuttingDown) return;
  shuttingDown = true;
  const detail = cause instanceof Error ? (cause.stack ?? cause.message) : String(cause);
  process.stderr.write(`checked-facts-mcp: ${label}: ${detail}\n`);
  const drained = new Promise((done) => {
    try {
      protocolOut.end(done);
    } catch {
      done();
    }
  });
  const cap = new Promise((done) => setTimeout(done, DRAIN_CAP_MS));
  await Promise.race([drained, cap]);
  process.exit(1);
}

process.on("uncaughtException", (cause) => void failAndExit("uncaught exception", cause));
process.on("unhandledRejection", (cause) => void failAndExit("unhandled rejection", cause));

const serverUrl = new URL("../src/server.ts", import.meta.url).href;
const { main } = await import(serverUrl);
await main(protocolOut);
