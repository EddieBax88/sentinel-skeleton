/**
 * Rewrites section numbers so a speech voice reads them the way the trade does:
 * "314.16" becomes "3 14 point 16", read "three fourteen point sixteen". A mixed number such as
 * "2-1/8" becomes "2 and 1/8". Everything else comes back unchanged.
 */
export function speakable(text: string): string {
  return text
    .replace(/\b(\d)(\d{2})\.(\d+)\b/g, "$1 $2 point $3")
    .replace(/\b(\d+)-(\d+)\/(\d+)\b/g, "$1 and $2/$3");
}
