import type { BookMarker } from "@sentinel/book-map";
import type { SweepFrame } from "@sentinel/trail-rung";
import type { RungContact } from "./rung";

/**
 * Pure. One marker for each contact of the rung, in rung order. A marker is lit if and only if its
 * contact is drawn Closed in the frame the rung is drawing. The value is the English pick text.
 */
export function bookMarkers(
  contacts: readonly RungContact[],
  frame: Pick<SweepFrame, "drawn">,
): readonly BookMarker[] {
  return contacts.map((c, i) => {
    const drawn = frame.drawn[i] ?? c.state;
    const marker: BookMarker = { key: `c${c.position}`, label: c.stepLabel, lit: drawn === "closed" };
    return c.pickText !== undefined ? { ...marker, value: c.pickText } : marker;
  });
}
