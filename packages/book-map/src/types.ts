/** One marker of the picture. Every word comes from the host. */
export interface BookMarker {
  /** Stable key for the list of markers. */
  readonly key: string;
  /** Text of the marker label, from the host. */
  readonly label: string;
  /** Plain text shown under the label, from the host. Absent when there is none yet. */
  readonly value?: string;
  /** True when the marker is lit. */
  readonly lit: boolean;
}

export interface BookMapProps {
  /** The label of the picture, from the host. */
  readonly label: string;
  /** The one sentence shown beside the label, from the host. */
  readonly note: string;
  /** The markers, in the order the host gives them. */
  readonly markers: readonly BookMarker[];
}
