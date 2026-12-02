// Page follow for Ghost Voltage's run. Pure arithmetic: where to scroll so the bubble and the control
// the run is working on are both inside the window. No DOM and no timers here.

/** The space kept between the followed parts and the window edge, in pixels. */
export const FOLLOW_MARGIN_PX = 16;

/**
 * The distance to scroll, in pixels (negative is up), so the span from `top` to `bottom` (page
 * coordinates) sits inside the window of `viewHeight` pixels that starts at `scrollY`.
 * Nothing moves (0) when the span is already inside. When the span plus its margins is taller than the
 * window, its top is aligned to the top of the window. The page is never scrolled above its top.
 */
export function followShift(
  top: number,
  bottom: number,
  scrollY: number,
  viewHeight: number,
  margin: number = FOLLOW_MARGIN_PX,
): number {
  if (![top, bottom, scrollY, viewHeight].every(Number.isFinite) || viewHeight <= 0) return 0;
  const first = Math.min(top, bottom);
  const last = Math.max(top, bottom);
  const aboveBy = scrollY - (first - margin);
  const belowBy = last + margin - (scrollY + viewHeight);
  const tooTall = last - first + 2 * margin > viewHeight;
  let shift = 0;
  if (tooTall || aboveBy > 0) shift = first - margin - scrollY;
  else if (belowBy > 0) shift = belowBy;
  // Never ask for a position above the top of the page.
  return Math.max(shift, -scrollY);
}
