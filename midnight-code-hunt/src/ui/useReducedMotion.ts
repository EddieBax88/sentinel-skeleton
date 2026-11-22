import { useState } from "react";

const QUERY = "(prefers-reduced-motion: reduce)";

/** True when the user asks for reduced motion. Read once per mount. A missing `matchMedia` means no preference. */
export function useReducedMotion(): boolean {
  const [reduced] = useState(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
    try {
      return window.matchMedia(QUERY).matches;
    } catch {
      return false;
    }
  });
  return reduced;
}
