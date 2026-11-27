import { FIXED } from "../copy/strings";

/** The three playful lines, in rotation order. The words live in the copy file. */
export const WRONG_PICK_LINES: readonly string[] = [FIXED.wrongPickLine1, FIXED.wrongPickLine2, FIXED.wrongPickLine3];

// Place in the rotation for this page session. It is never shown and never saved.
let count = 0;
const given = new WeakMap<object, string>();

/** One line per wrong pick. The same pick object always gets the same line. */
export function wrongPickLine(pick: object): string {
  const seen = given.get(pick);
  if (seen !== undefined) return seen;
  const line = WRONG_PICK_LINES[count % WRONG_PICK_LINES.length] as string;
  count += 1;
  given.set(pick, line);
  return line;
}

/** Puts the rotation back at line 1. For tests. */
export function resetWrongPickLines(): void {
  count = 0;
}
