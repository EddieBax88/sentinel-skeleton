// Logger that writes to standard error only. Standard output is reserved for
// protocol messages.

const PREFIX = "checked-facts-mcp";

function describe(cause: unknown): string {
  if (cause instanceof Error) return cause.stack ?? cause.message;
  return String(cause);
}

export function log(message: string, cause?: unknown): void {
  const tail = cause === undefined ? "" : `: ${describe(cause)}`;
  process.stderr.write(`${PREFIX}: ${message}${tail}\n`);
}
