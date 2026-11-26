// Pure. One marker for each trail contact of the rung, in rung order. A check contact is not a place in
// the book and gets no marker. A marker is lit if and only if its contact is drawn Closed in the frame.

import type { BookMarker } from "@sentinel/book-map";
import type { SweepFrame } from "@sentinel/trail-rung";
import type { RungContact } from "./rungModel";

export function bookMarkers(
  contacts: readonly RungContact[],
  frame: Pick<SweepFrame, "drawn">,
): readonly BookMarker[] {
  const out: BookMarker[] = [];
  contacts.forEach((c, i) => {
    if (c.kind !== "trail") return;
    const drawn = frame.drawn[i] ?? c.state;
    out.push({ key: c.key, label: c.label, value: c.pick, lit: drawn === "closed" });
  });
  return out;
}
