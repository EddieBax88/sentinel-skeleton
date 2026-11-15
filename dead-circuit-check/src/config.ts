// Reads import.meta.env exactly once; the rest of the app imports these constants.
import { parseSwitcherUrl } from "./logic/switcher";

/** Validated App 1 address, or null when unset or invalid (Req 18). */
export const SWITCHER_URL: string | null = parseSwitcherUrl(
  import.meta.env.VITE_MIDNIGHT_CODE_HUNT_URL,
);
