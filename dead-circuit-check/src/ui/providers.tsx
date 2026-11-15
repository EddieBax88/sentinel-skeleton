import { createContext, useContext } from "react";

/** Posts a message to the polite live region. */
export type Announce = (message: string) => void;
export const AnnouncerContext = createContext<Announce>(() => {});
export function useAnnouncer(): Announce {
  return useContext(AnnouncerContext);
}
