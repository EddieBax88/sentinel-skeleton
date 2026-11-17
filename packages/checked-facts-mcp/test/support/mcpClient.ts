import type { ChildProcess } from "node:child_process";
import { fileURLToPath } from "node:url";
import { afterAll, afterEach } from "vitest";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { ErrorCode, JSONRPC_VERSION, McpError } from "@modelcontextprotocol/sdk/types.js";

// Test helper: starts the real server as a child process and talks to it with
// the SDK client over stdio. No part of the server, client, or transport is
// replaced.

export const HARD_LIMIT_MS = 10_000;
export const SOFT_TARGET_MS = 2000;

/** Absolute path of the real launcher. */
export const START_PATH: string = fileURLToPath(new URL("../../bin/start.mjs", import.meta.url));

export type StartOptions = {
  /** Command to run. Defaults to the current Node executable. */
  command?: string;
  /** Arguments. Defaults to the absolute path of the real launcher. */
  args?: readonly string[];
  /** Extra environment values. */
  env?: Record<string, string>;
  /** Working folder of the child. */
  cwd?: string;
  /** Print the initialize time line. Defaults to true. */
  reportTiming?: boolean;
};

/** One call outcome. A thrown protocol error and `isError: true` both give isError true. */
export type Outcome = {
  isError: boolean;
  /** Joined text of the text content items. */
  text: string;
  /** The content items as received. Empty for a thrown protocol error. */
  content: ReadonlyArray<{ type: string; text?: string }>;
  /** Set when the error was thrown as a protocol error. */
  thrown: boolean;
};

export function timingLine(ms: number): string {
  const base = `initialize time: ${ms} ms (soft target ${SOFT_TARGET_MS} ms)`;
  return ms > SOFT_TARGET_MS ? `${base} exceeded` : base;
}

class CapturingTransport extends StdioClientTransport {
  constructor(
    params: ConstructorParameters<typeof StdioClientTransport>[0],
    private readonly hooks: {
      onSpawn: (pid: number | undefined) => void;
      onStdout: (chunk: Buffer) => void;
      onExit: (code: number | null, signal: NodeJS.Signals | null) => void;
      onClose: () => void;
    },
  ) {
    super(params);
  }

  override async start(): Promise<void> {
    await super.start();
    const child = (this as unknown as { _process?: ChildProcess })._process;
    if (child === undefined) return;
    this.hooks.onSpawn(child.pid);
    child.stdout?.on("data", (chunk: Buffer) => this.hooks.onStdout(chunk));
    child.on("exit", (code, signal) => this.hooks.onExit(code, signal));
    child.on("close", () => this.hooks.onClose());
  }
}

const live = new Set<ServerSession>();

/** Last-resort cleanup so no child outlives the test process. */
process.once("exit", () => {
  for (const session of live) session.killNow();
});

export class ServerSession {
  readonly client: Client;
  readonly command: string;
  /** Milliseconds from spawn to the initialize response. */
  initializeMs = 0;

  private readonly transport: CapturingTransport;
  private stdoutText = "";
  private stderrText = "";
  private exitCode: number | null = null;
  private exitSignal: NodeJS.Signals | null = null;
  private exited = false;
  private closed = false;
  private pid: number | undefined;

  private constructor(options: StartOptions) {
    const command = options.command ?? process.execPath;
    const args = options.args ?? [START_PATH];
    this.command = command;
    this.transport = new CapturingTransport(
      {
        command,
        args: [...args],
        env: options.env,
        cwd: options.cwd,
        stderr: "pipe",
      },
      {
        onSpawn: (pid) => {
          this.pid = pid;
        },
        onStdout: (chunk) => {
          this.stdoutText += chunk.toString("utf8");
        },
        onExit: (code, signal) => {
          this.exited = true;
          this.exitCode = code;
          this.exitSignal = signal;
        },
        onClose: () => {
          this.exited = true;
        },
      },
    );
    this.transport.stderr?.on("data", (chunk: Buffer) => {
      this.stderrText += chunk.toString("utf8");
    });
    this.client = new Client({ name: "checked-facts-tests", version: "0" }, { capabilities: {} });
  }

  /** Spawns the server and completes the initialize exchange, or fails with the child's report. */
  static async start(options: StartOptions = {}): Promise<ServerSession> {
    const session = new ServerSession(options);
    live.add(session);
    const t0 = process.hrtime.bigint();
    try {
      await session.client.connect(session.transport, { timeout: HARD_LIMIT_MS });
    } catch (cause) {
      throw await session.fail(`initialize failed or had no answer within 10 seconds (command: ${session.command})`, cause);
    }
    const t1 = process.hrtime.bigint();
    session.initializeMs = Math.round(Number(t1 - t0) / 1e6);
    if (session.initializeMs >= HARD_LIMIT_MS) {
      throw await session.fail("initialize took 10 seconds or more");
    }
    if (options.reportTiming !== false) console.log(timingLine(session.initializeMs));
    return session;
  }

  /** Every line the child wrote to stdout, in order. A trailing partial line is included. */
  get stdoutLines(): string[] {
    if (this.stdoutText === "") return [];
    const parts = this.stdoutText.split("\n");
    if (parts[parts.length - 1] === "") parts.pop();
    return parts;
  }

  get nonEmptyStdoutLines(): string[] {
    return this.stdoutLines.filter((line) => line.trim() !== "");
  }

  /** Raw stdout text, for byte-level checks. */
  get stdoutRaw(): string {
    return this.stdoutText;
  }

  get stderr(): string {
    return this.stderrText;
  }

  get childExitCode(): number | null {
    return this.exitCode;
  }

  get childExited(): boolean {
    return this.exited;
  }

  /** The `result` of the initialize response, read from the first stdout line. */
  get initializeResult(): Record<string, unknown> {
    const first = this.nonEmptyStdoutLines[0];
    if (first === undefined) throw new Error("no stdout line has been written");
    const message = JSON.parse(first) as { result?: Record<string, unknown> };
    if (message.result === undefined) throw new Error("the first stdout line is not a response");
    return message.result;
  }

  /**
   * Asserts that every non-empty stdout line is a JSON-RPC message and that
   * the first one is the initialize response (a response that carries the
   * server info). Throws a report naming the first bad line.
   */
  assertStdoutIsProtocol(): void {
    const lines = this.nonEmptyStdoutLines;
    if (lines.length === 0) throw new Error("stdout is empty");
    lines.forEach((line, index) => {
      let parsed: unknown;
      try {
        parsed = JSON.parse(line);
      } catch {
        throw new Error(`stdout line ${index + 1} is not JSON: ${line.slice(0, 200)}`);
      }
      const message = parsed as { jsonrpc?: unknown } | null;
      if (typeof message !== "object" || message === null || message.jsonrpc !== JSONRPC_VERSION) {
        throw new Error(`stdout line ${index + 1} is not a JSON-RPC message: ${line.slice(0, 200)}`);
      }
    });
    const first = JSON.parse(lines[0]) as { result?: { serverInfo?: unknown } };
    if (first.result === undefined || first.result.serverInfo === undefined) {
      throw new Error("the first stdout line is not the initialize response");
    }
  }

  async listTools(): Promise<Array<{ name: string; description?: string; inputSchema: unknown }>> {
    const result = await this.guard("tool listing", () => this.client.listTools(undefined, { timeout: HARD_LIMIT_MS }));
    return result.tools;
  }

  /** Calls a tool. Returns an Outcome for results and protocol errors, and fails on no answer. */
  async callTool(name: string, args?: Record<string, unknown>): Promise<Outcome> {
    let result;
    try {
      result = await this.client.callTool({ name, arguments: args }, undefined, { timeout: HARD_LIMIT_MS });
    } catch (cause) {
      if (cause instanceof McpError && cause.code !== ErrorCode.RequestTimeout && cause.code !== ErrorCode.ConnectionClosed) {
        return { isError: true, text: cause.message, content: [], thrown: true };
      }
      throw await this.fail(`call to ${name} had no answer`, cause);
    }
    const content = (Array.isArray(result.content) ? result.content : []) as Outcome["content"];
    const text = content
      .filter((item) => item.type === "text" && typeof item.text === "string")
      .map((item) => item.text as string)
      .join("");
    return { isError: result.isError === true, text, content, thrown: false };
  }

  /** Calls a tool and parses its text as JSON. Fails when the call is an error result. */
  async callJson(name: string, args?: Record<string, unknown>): Promise<unknown> {
    const outcome = await this.callTool(name, args);
    if (outcome.isError) throw new Error(`call to ${name} returned an error result: ${outcome.text}`);
    return JSON.parse(outcome.text);
  }

  /** Closes the client and kills the child. Safe to call more than once. */
  async close(): Promise<void> {
    if (this.closed) return;
    this.closed = true;
    try {
      await this.client.close();
    } catch {
      // The child is killed below either way.
    }
    this.killNow();
    live.delete(this);
  }

  /** Kills the child at once. */
  killNow(): void {
    const pid = this.pid;
    if (pid === undefined || this.exited) return;
    try {
      process.kill(pid, "SIGKILL");
    } catch {
      // Already gone.
    }
  }

  private async guard<T>(label: string, run: () => Promise<T>): Promise<T> {
    try {
      return await run();
    } catch (cause) {
      throw await this.fail(`${label} had no answer`, cause);
    }
  }

  /** Builds the failure report (exit code and stderr), kills the child, and returns the error. */
  private async fail(what: string, cause?: unknown): Promise<Error> {
    // Give a dying child a moment to flush stderr before reporting.
    if (!this.exited) await new Promise((resolve) => setTimeout(resolve, 50));
    const exit = this.exited
      ? `exit code: ${this.exitCode === null ? "none" : this.exitCode}${this.exitSignal ? ` (signal ${this.exitSignal})` : ""}`
      : "child still running (killed)";
    const reason = cause instanceof Error ? cause.message : cause === undefined ? "" : String(cause);
    const report = [what, reason && `cause: ${reason}`, exit, `stderr:\n${this.stderrText || "(empty)"}`]
      .filter((part) => part !== "" && part !== undefined)
      .join("\n");
    await this.close();
    return new Error(report);
  }
}

export async function startServer(options: StartOptions = {}): Promise<ServerSession> {
  return ServerSession.start(options);
}

/** Runs `body` with a started session and always closes it. */
export async function withSession<T>(
  options: StartOptions,
  body: (session: ServerSession) => Promise<T>,
): Promise<T> {
  const session = await ServerSession.start(options);
  try {
    return await body(session);
  } finally {
    await session.close();
  }
}

export async function closeAllSessions(): Promise<void> {
  await Promise.all([...live].map((session) => session.close()));
}

/**
 * Call once at the top of a test file so no child outlives the file, passing
 * or failing. Pass `{ eachTest: true }` for files that start one server per test.
 */
export function useSessionCleanup(options: { eachTest?: boolean } = {}): void {
  if (options.eachTest === true) {
    afterEach(async () => {
      await closeAllSessions();
    });
  }
  afterAll(async () => {
    await closeAllSessions();
  });
}
