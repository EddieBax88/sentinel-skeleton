import type { ReactNode } from "react";
import { FIXED } from "../copy/strings";
import { GhostGuide, type GhostMood } from "./GhostGuide";

export interface GhostSaysProps {
  mood: GhostMood;
  /** Changes whenever Ghost Voltage says something new, so the ghost bobs once. */
  line: string | number;
  className?: string;
  /** The speech bubble itself; it carries the class mch-bubble. */
  children: ReactNode;
}

/** Ghost Voltage next to its name and a speech bubble. */
export function GhostSays({ mood, line, className = "", children }: GhostSaysProps) {
  return (
    <div className={`mch-say ${className}`.trim()} data-mood={mood}>
      <GhostGuide key={`${mood}-${line}`} mood={mood} />
      <div className="mch-say-body">
        <span className="mch-name" aria-hidden="true">
          {FIXED.ghostName}
        </span>
        {children}
      </div>
    </div>
  );
}

export default GhostSays;
