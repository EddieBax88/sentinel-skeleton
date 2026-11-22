import type { ReactNode } from "react";

/**
 * The full-width band that holds the rung. It has no padding, no width cap, and no display other than
 * block, so the Shared_View sees the whole page width.
 */
export function RungBand({ children }: { children: ReactNode }) {
  return (
    <div data-band="rung" className="w-full">
      {children}
    </div>
  );
}

export default RungBand;
