import type { ReactElement } from "react";
import type { BookMapProps, BookMarker } from "./types";

const HIDDEN = { "aria-hidden": true, focusable: "false" } as const;

/** The ribbon of one marker. A lit ribbon is solid, full height, and notched; an unlit one is a short hollow outline. */
function Ribbon({ lit }: { lit: boolean }): ReactElement {
  return (
    <svg className="bm-ribbon" viewBox="0 0 12 24" data-lit={lit} {...HIDDEN}>
      {lit ? (
        <path data-piece="ribbon" d="M2 0 H10 V24 L6 19 L2 24 Z" />
      ) : (
        <rect data-piece="outline" x="2" y="1" width="8" height="14" />
      )}
    </svg>
  );
}

/** The longest value, in characters, that is kept on one line even when it holds whitespace. */
const WHOLE_MAX = 10;

/**
 * True when a marker value is never broken across lines: it has no whitespace character, or it is
 * WHOLE_MAX characters long or shorter. Decided from the value string alone. A character is one code point.
 */
function keepsWhole(value: string): boolean {
  return !/\s/u.test(value) || [...value].length <= WHOLE_MAX;
}

function Marker({ marker }: { marker: BookMarker }): ReactElement {
  return (
    <span className="bm-marker" data-lit={marker.lit}>
      <Ribbon lit={marker.lit} />
      <span className="bm-text">
        <span className="bm-marker-label">{marker.label}</span>
        {marker.value !== undefined ? (
          <span className="bm-marker-value" data-whole={keepsWhole(marker.value) ? "true" : undefined}>
            {marker.value}
          </span>
        ) : null}
      </span>
    </span>
  );
}

/** Draws one closed book with its markers. Every word comes from the props. */
export function BookMap({ label, note, markers }: BookMapProps): ReactElement {
  return (
    <div className="bm-strip" data-markers={markers.length}>
      <p className="bm-head">
        <span className="bm-label">{label}</span>{" "}
        <span className="bm-note">{note}</span>
      </p>
      <div className="bm-book" aria-hidden="true">
        {markers.map((m) => (
          <Marker key={m.key} marker={m} />
        ))}
      </div>
    </div>
  );
}
