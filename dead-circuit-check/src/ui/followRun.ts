import { followShift } from "../logic/pageFollow";

/**
 * The page position of an element, from its offset chain. Offsets are read instead of a bounding box,
 * and no width is read here (the no-width-script guard).
 */
function pageTop(el: HTMLElement): number {
  let y = 0;
  let node: HTMLElement | null = el;
  while (node !== null) {
    y += node.offsetTop;
    node = node.offsetParent instanceof HTMLElement ? node.offsetParent : null;
  }
  return y;
}

/**
 * Scrolls the page, only as far as needed, so every given part is inside the window: smooth, or at
 * once when reduced motion is on. Parts that are missing are skipped. Used for Ghost Voltage's run
 * only; a learner working by hand never reaches it.
 */
export function followParts(parts: ReadonlyArray<Element | null | undefined>, reducedMotion: boolean): void {
  const els = parts.filter((p): p is HTMLElement => p instanceof HTMLElement);
  if (els.length === 0) return;
  const tops = els.map(pageTop);
  const bottoms = els.map((el, i) => (tops[i] as number) + el.offsetHeight);
  const shift = followShift(Math.min(...tops), Math.max(...bottoms), window.scrollY, window.innerHeight);
  if (shift !== 0) window.scrollBy({ top: shift, behavior: reducedMotion ? "auto" : "smooth" });
}

/** Puts the page back at its top at once, with no animation. Does nothing when the page is already there. */
export function scrollToTop(): void {
  if (window.scrollY !== 0) window.scrollTo({ top: 0, left: 0, behavior: "auto" });
}
