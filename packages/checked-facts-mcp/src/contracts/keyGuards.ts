import { REASONS, type Reason } from "../io/errors";

/** True when the value, or any object or array inside it at any depth, has an own key named __proto__. Iterative, so depth and cycles are safe. */
export function holdsOwnProtoKey(value: unknown): boolean {
  const seen = new Set<object>();
  const pending: unknown[] = [value];
  while (pending.length > 0) {
    const node = pending.pop();
    if (typeof node !== "object" || node === null || seen.has(node)) continue;
    seen.add(node);
    if (Object.hasOwn(node, "__proto__")) return true;
    for (const child of Object.values(node)) pending.push(child);
  }
  return false;
}

/** Reasons a fields value breaks its key rules. Each reason appears at most once, in a fixed order: empty, too long, refused key. */
export function fieldsKeyReasons(value: unknown, maxKeyLength: number): Reason[] {
  const reasons: Reason[] = [];
  if (typeof value === "object" && value !== null && !Array.isArray(value)) {
    const keys = Object.keys(value);
    if (keys.includes("")) reasons.push(REASONS.empty);
    if (keys.some((key) => key.length > maxKeyLength)) reasons.push(REASONS.tooLong);
  }
  if (holdsOwnProtoKey(value)) reasons.push(REASONS.unsupported);
  return reasons;
}

/** Reasons a trail or drill value is refused. */
export function trailKeyReasons(value: unknown): Reason[] {
  return holdsOwnProtoKey(value) ? [REASONS.unsupported] : [];
}
