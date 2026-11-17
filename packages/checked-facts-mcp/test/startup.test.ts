// Feature: checked-facts-mcp
// T-startfail, T-stdout-import, T-async-throw, T-nodist, T-alias
// Validates: startup failure, channel, no-build, and alias requirements of the spec (see tasks 5.5)
import { spawn } from "node:child_process";
import { readdirSync, readFileSync, existsSync, mkdirSync, rmSync, symlinkSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { buildMirror, DATA_FILE_IDS, DATA_FILE_PATHS, REAL_ROOT, type Mirror } from "./support/mirror";
import { startServer, useSessionCleanup } from "./support/mcpClient";

useSessionCleanup({ eachTest: true });

const mirrors: Mirror[] = [];
function mirror(): Mirror {
  const m = buildMirror();
  mirrors.push(m);
  return m;
}
afterEach(() => {
  for (const m of mirrors.splice(0)) m.dispose();
});

type RunResult = { code: number | null; stdout: string; stderr: string };

/** Runs a script with Node, stdin closed, and waits for the child to end. */
function run(args: string[], cwd: string): Promise<RunResult> {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, args, { cwd, stdio: ["pipe", "pipe", "pipe"] });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (c: Buffer) => (stdout += c.toString("utf8")));
    child.stderr.on("data", (c: Buffer) => (stderr += c.toString("utf8")));
    const timer = setTimeout(() => {
      child.kill("SIGKILL");
      reject(new Error(`child did not end in time\nstderr:\n${stderr}`));
    }, 20_000);
    child.on("close", (code) => {
      clearTimeout(timer);
      resolve({ code, stdout, stderr });
    });
    child.stdin.end();
  });
}

function expectFailureWithCause(result: RunResult, cause: RegExp): void {
  expect(result.code).not.toBe(0);
  expect(result.code).not.toBeNull();
  expect(result.stdout).toBe(""); // zero bytes
  expect(result.stderr).toMatch(cause);
}

function expectProtocolOnly(stdout: string): void {
  for (const line of stdout.split("\n").filter((l) => l.trim() !== "")) {
    const parsed = JSON.parse(line) as { jsonrpc?: unknown };
    expect(parsed.jsonrpc).toBe("2.0");
  }
}

describe("T-startfail", () => {
  it.each(DATA_FILE_IDS)("a removed data file (%s) exits non-zero, names the file, writes nothing to stdout", async (id) => {
    const m = mirror();
    m.remove(DATA_FILE_PATHS[id]);
    const result = await run([m.startPath], m.root);
    expectFailureWithCause(result, new RegExp(path.basename(DATA_FILE_PATHS[id]).replace(/\./g, "\\.")));
  });

  it.each(DATA_FILE_IDS)("an unparsable data file (%s) exits non-zero, names the file, writes nothing to stdout", async (id) => {
    const m = mirror();
    m.writeText(DATA_FILE_PATHS[id], "export const broken = {{{ ;;\n");
    const result = await run([m.startPath], m.root);
    expectFailureWithCause(result, new RegExp(path.basename(DATA_FILE_PATHS[id]).replace(/\./g, "\\.")));
  });

  it("a missing tsx module exits non-zero with the install hint and empty stdout", async () => {
    const m = mirror();
    // Replace the linked root folder by a real folder that links every entry except tsx.
    const link = m.resolve("node_modules");
    const target = path.join(REAL_ROOT, "node_modules");
    rmSync(link, { force: true, recursive: true });
    mkdirSync(link);
    for (const name of readdirSync(target)) {
      if (name === "tsx") continue;
      symlinkSync(path.join(target, name), path.join(link, name));
    }
    expect(existsSync(path.join(link, "tsx"))).toBe(false);
    const result = await run([m.startPath], m.root);
    expectFailureWithCause(result, /tsx/);
    expect(result.stderr).toMatch(/npm install/);
  });

  it("an unsupported Node version exits non-zero with the cause and empty stdout", async () => {
    const m = mirror();
    m.writeText(
      "packages/checked-facts-mcp/bin/old-node.mjs",
      'Object.defineProperty(process, "versions", { value: { ...process.versions, node: "18.19.0" }, configurable: true });\n',
    );
    const result = await run(["--import", m.resolve("packages/checked-facts-mcp/bin/old-node.mjs"), m.startPath], m.root);
    expectFailureWithCause(result, /Node 20\.6 or newer is required, found 18\.19\.0/);
  });
});

describe("T-stdout-import", () => {
  it("a data file that logs at import leaves stdout as protocol lines only", async () => {
    const m = mirror();
    const file = DATA_FILE_PATHS.names2023;
    m.writeText(
      file,
      `console.log("noise at import");\nconsole.info("more noise");\nprocess.stdout.write("raw noise\\n");\n${m.readText(file)}`,
    );
    const session = await startServer({ args: [m.startPath], cwd: m.root, reportTiming: false });
    await session.listTools();
    session.assertStdoutIsProtocol();
    expect(session.stdoutRaw).not.toContain("noise");
    expect(session.stderr).toContain("noise at import");
  });
});

describe("T-async-throw", () => {
  it("an unhandled rejection at import exits non-zero and leaves stdout parseable", async () => {
    const m = mirror();
    const file = DATA_FILE_PATHS.names2023;
    m.writeText(file, `Promise.reject(new Error("late failure"));\n${m.readText(file)}`);
    const result = await run([m.startPath], m.root);
    expect(result.code).not.toBe(0);
    expect(result.stderr).toMatch(/late failure/);
    expectProtocolOnly(result.stdout);
  });

  it("a throw after the initialize response exits non-zero and stdout stays protocol only", async () => {
    const m = mirror();
    const file = DATA_FILE_PATHS.names2023;
    m.writeText(file, `setTimeout(() => { throw new Error("delayed failure"); }, 700);\n${m.readText(file)}`);
    const session = await startServer({ args: [m.startPath], cwd: m.root, reportTiming: false });
    const deadline = Date.now() + 10_000;
    while (!session.childExited && Date.now() < deadline) await new Promise((r) => setTimeout(r, 50));
    expect(session.childExited).toBe(true);
    expect(session.childExitCode).not.toBe(0);
    expect(session.stderr).toMatch(/delayed failure/);
    session.assertStdoutIsProtocol();
  });
});

describe("T-nodist", () => {
  it("starts in a copy that has no dist folder anywhere", async () => {
    const m = mirror();
    const found: string[] = [];
    const walk = (dir: string, depth: number): void => {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        if (entry.name === "node_modules" || entry.isSymbolicLink()) continue;
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          if (entry.name === "dist") found.push(full);
          else if (depth < 8) walk(full, depth + 1);
        }
      }
    };
    walk(m.root, 0);
    expect(found).toEqual([]);
    const session = await startServer({ args: [m.startPath], cwd: m.root, reportTiming: false });
    expect((await session.listTools()).length).toBeGreaterThan(0);
  });
});

describe("T-alias", () => {
  const APPS = ["midnight-code-hunt", "dead-circuit-check"] as const;
  const SPECIFIER = "@sentinel/skeleton-core";

  async function hookTarget(): Promise<string> {
    const hooks = (await import(pathToFileURL(path.join(REAL_ROOT, "packages/checked-facts-mcp/bin/alias-hooks.mjs")).href)) as {
      resolve: (s: string, c: object, next: (s: string, c: object) => unknown) => Promise<unknown>;
    };
    let seen = "";
    await hooks.resolve(SPECIFIER, {}, (s) => {
      seen = s;
      return {};
    });
    return fileURLToPath(seen);
  }

  it.each(APPS)("the hook target equals the paths target in %s/tsconfig.json", async (app) => {
    const config = JSON.parse(readFileSync(path.join(REAL_ROOT, app, "tsconfig.json"), "utf8")) as {
      compilerOptions: { baseUrl?: string; paths: Record<string, string[]> };
    };
    const entries = config.compilerOptions.paths[SPECIFIER];
    expect(entries).toHaveLength(1);
    const base = path.resolve(REAL_ROOT, app, config.compilerOptions.baseUrl ?? ".");
    expect(await hookTarget()).toBe(path.resolve(base, entries[0]));
  });

  it("a core symbol imports through the hook in a copy", async () => {
    const m = mirror();
    m.writeText(
      "packages/checked-facts-mcp/bin/probe.mjs",
      [
        'import { bootstrap } from "./bootstrap.mjs";',
        "await bootstrap();",
        `const core = await import("${SPECIFIER}");`,
        'process.stderr.write(`probe:${typeof core.defineCalcPlugin}:${typeof core.defineCodeTrail}\\n`);',
        "",
      ].join("\n"),
    );
    const result = await run([m.resolve("packages/checked-facts-mcp/bin/probe.mjs")], m.root);
    expect(result.stderr).toContain("probe:function:function");
    expect(result.code).toBe(0);
  });
});
