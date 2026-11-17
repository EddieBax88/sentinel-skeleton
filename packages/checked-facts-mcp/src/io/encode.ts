import type { ZodType } from "zod";

export type TextResult = {
  content: [{ type: "text"; text: string }];
};

/**
 * Compact JSON text, one text content item. Key order is the literal key order
 * of the payload object. No replacer and no spacing is used.
 */
export function encode(payload: unknown): TextResult {
  return { content: [{ type: "text", text: JSON.stringify(payload) }] };
}

/** Parse the payload with its output schema first (drift guard), then encode it. */
export function encodeChecked<T>(schema: ZodType<T>, payload: T): TextResult {
  const parsed = schema.safeParse(JSON.parse(JSON.stringify(payload)));
  if (!parsed.success) throw new Error("output does not match its schema");
  return encode(payload);
}
