import type { ReactNode } from "react";

export interface PageColumnProps {
  children: ReactNode;
}

/**
 * Gives a screen the left edge of the header and a 48rem text column.
 * Used by the screens that are not the Live_Calculator band layout.
 */
export function PageColumn({ children }: PageColumnProps) {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-2">
      <div className="flex max-w-3xl flex-col gap-2">{children}</div>
    </div>
  );
}

export default PageColumn;
