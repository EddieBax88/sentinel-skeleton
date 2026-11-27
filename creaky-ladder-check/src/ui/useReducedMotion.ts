import { useState } from "react";

const QUERY = "(prefers-reduced-motion: reduce)";

/** True when the person asks for reduced motion. Read once per mount. No matchMedia means no preference. */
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
