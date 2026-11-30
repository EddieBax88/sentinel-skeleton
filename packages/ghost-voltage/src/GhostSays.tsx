import type { ReactNode } from "react";
import { GhostGuide, type GhostMood } from "./GhostGuide";

export interface GhostSaysProps {
  mood: GhostMood;
  /** Changes whenever the guide says something new, so the drawing bobs once. */
  line: string | number;
  /** The guide's name, which the host supplies. */
  name: string;
  className?: string;
  /** The speech bubble itself, drawn and styled by the host. */
  children: ReactNode;
}

/** The guide next to its name and a speech bubble. */
export function GhostSays({ mood, line, name, className = "", children }: GhostSaysProps) {
  return (
    <div className={`gv-say ${className}`.trim()} data-mood={mood}>
      <GhostGuide key={`${mood}-${line}`} mood={mood} />
      <div className="gv-say-body">
        <span className="gv-name" aria-hidden="true">
          {name}
        </span>
        {children}
      </div>
    </div>
  );
}

export default GhostSays;
