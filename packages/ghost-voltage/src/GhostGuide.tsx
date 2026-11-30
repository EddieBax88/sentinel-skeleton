import "./ghost-voltage.css";

export type GhostMood = "idle" | "happy" | "sass" | "proud";

const BODY =
  "M22 118 V60 C22 33 39 18 60 18 C81 18 98 33 98 60 V118 Q92 108 85 118 Q79 128 72 118 Q66 108 60 118 Q54 128 47 118 Q41 108 35 118 Q28 128 22 118 Z";

function Eyes({ mood }: { mood: GhostMood }) {
  if (mood === "happy") {
    return (
      <>
        <path className="gh-line" d="M39 64 Q46 54 53 64" />
        <path className="gh-line" d="M67 64 Q74 54 81 64" />
      </>
    );
  }
  if (mood === "proud") {
    return (
      <>
        <path className="gh-line" d="M39 64 Q46 54 53 64" />
        <ellipse className="gh-eye" cx="74" cy="62" rx="6" ry="8" />
        <circle className="gh-shine" cx="76" cy="59" r="2" />
      </>
    );
  }
  if (mood === "sass") {
    return (
      <>
        <path className="gh-line" d="M38 63 L54 61" />
        <ellipse className="gh-eye" cx="76" cy="63" rx="6" ry="7" />
        <circle className="gh-shine" cx="78" cy="60" r="2" />
        <path className="gh-line" d="M66 48 Q74 42 83 47" />
      </>
    );
  }
  return (
    <>
      <ellipse className="gh-eye" cx="46" cy="62" rx="6" ry="8" />
      <ellipse className="gh-eye" cx="74" cy="62" rx="6" ry="8" />
      <circle className="gh-shine" cx="48" cy="59" r="2" />
      <circle className="gh-shine" cx="76" cy="59" r="2" />
    </>
  );
}

function Mouth({ mood }: { mood: GhostMood }) {
  if (mood === "happy" || mood === "proud") return <path className="gh-eye" d="M49 78 Q60 94 71 78 Z" />;
  if (mood === "sass") return <path className="gh-line" d="M50 83 Q62 86 71 77" />;
  return <path className="gh-line" d="M52 80 Q60 87 68 80" />;
}

/**
 * Ghost Voltage: a small drawing with a hard hat and a bolt. It is hidden from assistive
 * technology, because the words beside it say everything. Colors come from the host page's --ghost-* tokens.
 */
export function GhostGuide({ mood = "idle" }: { mood?: GhostMood }) {
  return (
    <svg className="gv-ghost" data-mood={mood} viewBox="0 0 120 132" aria-hidden="true" focusable="false">
      <path className="gh-body" d={BODY} />
      <path className="gh-bolt" d="M33 92 L42 92 L38 99 L46 99 L31 114 L35 103 L29 103 Z" />
      <g transform="rotate(-9 60 24)">
        <path className="gh-hat" d="M33 28 C33 6 87 6 87 28 Z" />
        <rect className="gh-hat" x="24" y="25" width="72" height="7" rx="3.5" />
        <rect className="gh-hat-ridge" x="57" y="9" width="6" height="18" rx="3" />
      </g>
      <Eyes mood={mood} />
      <Mouth mood={mood} />
      {mood === "happy" || mood === "proud" ? (
        <g className="gh-spark">
          <path d="M106 34 L109 41 L116 44 L109 47 L106 54 L103 47 L96 44 L103 41 Z" />
          <path d="M12 52 L14 56 L18 58 L14 60 L12 64 L10 60 L6 58 L10 56 Z" />
        </g>
      ) : null}
    </svg>
  );
}

export default GhostGuide;
