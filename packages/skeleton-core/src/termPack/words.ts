// Internal helpers. Not exported from the package index.

const WHITE_SPACE_RUN = /\p{White_Space}+/u;
const EDGE_WHITE_SPACE = /^\p{White_Space}|\p{White_Space}$/u;

/** Count Words: runs of characters with no Unicode White_Space character. */
export function countWords(s: string): number {
  return s.split(WHITE_SPACE_RUN).filter((piece) => piece.length > 0).length;
}

/** True when the string starts or ends with a Unicode White_Space character. */
export function hasEdgeWhiteSpace(s: string): boolean {
  return EDGE_WHITE_SPACE.test(s);
}
