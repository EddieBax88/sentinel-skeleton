import { spawn, type ChildProcess } from "node:child_process";
import { HARD_LIMIT_MS, START_PATH } from "./mcpClient";

// Test helper: starts the real server as a child process and writes JSON text to
// its standard input as given. It exists for what the SDK client cannot send: a
// key written with JSON escapes, and a request whose shape is wrong. Nothing of
// the server, the transport, or the data is replaced.

export type RawOutcome = {
  kind: "result" | "rpc-error";
  isError: boolean;
  text: string;
};

export type RawSession = {
  /** Writes a tools/call request. `argumentsJson` is JSON text and is written as it is given. */
  callText(toolName: string, argumentsJson: string): Promise<RawOutcome>;
  /** Writes a tools/call request whose whole `params` is the given JSON text. */
  callParams(paramsJson: string): Promise<RawOutcome>;
  /** `JSON.stringify` of the `tools` of a tools/list answer. */
  toolsListText(): Promise<string>;
  /** Ends the child. Safe to call more than once. */
  close(): Promise<void>;
};

type Message = {
  id?: number;
  result?: { content?: Array<{ type: string; text?: string }>; isError?: boolean; tools?: unknown };
  error?: { code: number; message: string };
};

type Pending = {
  resolve: (message: Message) => void;
  reject: (error: Error) => void;
  timer: NodeJS.Timeout;
};

const live = new Set<ChildProcess>();

/** Last-resort cleanup so no child outlives the test process. */
process.once("exit", () => {
  for (const child of live) {
    try {
      child.kill("SIGKILL");
    } catch {
      // Already gone.
    }
  }
});

export async function startRawServer(): Promise<RawSession> {
  const child = spawn(process.execPath, [START_PATH], { stdio: ["pipe", "pipe", "pipe"] });
  live.add(child);
  child.stdin?.on("error", () => {
    // A write after the child ended is reported through the pending request.
  });

  let stderrText = "";
  child.stderr?.on("data", (chunk: Buffer) => {
    stderrText += chunk.toString("utf8");
  });

  const pending = new Map<number, Pending>();
  let buffer = "";
  let nextId = 1;
  let closed = false;
  let exited = false;

  const failAll = (reason: string): void => {
    for (const [id, entry] of pending) {
      clearTimeout(entry.timer);
      entry.reject(new Error(`${reason}\nstderr:\n${stderrText || "(empty)"}`));
      pending.delete(id);
    }
  };

  const exitPromise = new Promise<void>((resolve) => {
    child.once("exit", () => {
      exited = true;
      live.delete(child);
      failAll("the server ended before it answered");
      resolve();
    });
  });

  child.stdout?.on("data", (chunk: Buffer) => {
    buffer += chunk.toString("utf8");
    for (let at = buffer.indexOf("\n"); at >= 0; at = buffer.indexOf("\n")) {
      const line = buffer.slice(0, at);
      buffer = buffer.slice(at + 1);
      if (line.trim() === "") continue;
      const message = JSON.parse(line) as Message;
      if (message.id === undefined) continue;
      const entry = pending.get(message.id);
      if (entry === undefined) continue;
      pending.delete(message.id);
      clearTimeout(entry.timer);
      entry.resolve(message);
    }
  });

  const request = (method: string, paramsJson: string): Promise<Message> =>
    new Promise<Message>((resolve, reject) => {
      if (closed || exited) {
        reject(new Error("the raw session is closed"));
        return;
      }
      const id = nextId;
      nextId += 1;
      const timer = setTimeout(() => {
        pending.delete(id);
        reject(new Error(`${method} had no answer within ${HARD_LIMIT_MS} ms\nstderr:\n${stderrText || "(empty)"}`));
      }, HARD_LIMIT_MS);
      pending.set(id, { resolve, reject, timer });
      child.stdin?.write(`{"jsonrpc":"2.0","id":${id},"method":${JSON.stringify(method)},"params":${paramsJson}}\n`);
    });

  const outcomeOf = (message: Message): RawOutcome => {
    if (message.error !== undefined) {
      return { kind: "rpc-error", isError: true, text: message.error.message };
    }
    const result = message.result ?? {};
    const text = (result.content ?? [])
      .filter((item) => item.type === "text" && typeof item.text === "string")
      .map((item) => item.text as string)
      .join("");
    return { kind: "result", isError: result.isError === true, text };
  };

  const session: RawSession = {
    async callText(toolName, argumentsJson) {
      return outcomeOf(await request("tools/call", `{"name":${JSON.stringify(toolName)},"arguments":${argumentsJson}}`));
    },
    async callParams(paramsJson) {
      return outcomeOf(await request("tools/call", paramsJson));
    },
    async toolsListText() {
      const message = await request("tools/list", "{}");
      return JSON.stringify(message.result?.tools);
    },
    async close() {
      if (closed) return;
      closed = true;
      failAll("the raw session was closed");
      try {
        child.stdin?.end();
      } catch {
        // Already closed.
      }
      try {
        child.kill("SIGKILL");
      } catch {
        // Already gone.
      }
      await Promise.race([exitPromise, new Promise<void>((resolve) => setTimeout(resolve, 2000))]);
      live.delete(child);
    },
  };

  try {
    await request(
      "initialize",
      '{"protocolVersion":"2025-06-18","capabilities":{},"clientInfo":{"name":"checked-facts-raw-tests","version":"0"}}',
    );
    child.stdin?.write('{"jsonrpc":"2.0","method":"notifications/initialized"}\n');
  } catch (cause) {
    await session.close();
    throw cause;
  }
  return session;
}
