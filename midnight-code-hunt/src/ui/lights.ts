import { createContext, useContext } from "react";

/** The page's lights. The Shell provides it; a screen rendered alone gets one that does nothing. */
export interface Lights {
  set(on: boolean): void;
}

export const LightsContext = createContext<Lights>({ set: () => {} });

export function useLights(): Lights {
  return useContext(LightsContext);
}
