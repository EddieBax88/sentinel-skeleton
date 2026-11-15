/**
 * Decorative pumpkin. Inline SVG, sits behind content. Body fill uses the warm
 * motif token and the outline and face use the purple motif token. Not red,
 * not the primary color.
 */
export function Pumpkin({ className = "" }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 100 100"
      className={`pointer-events-none absolute -z-10 h-24 w-24 text-motif opacity-30 motion-safe:animate-pulse ${className}`}
    >
      <g className="text-motif-warm">
        <ellipse cx="50" cy="58" rx="40" ry="32" fill="currentColor" />
      </g>
      <g fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
        <ellipse cx="50" cy="58" rx="40" ry="32" />
        <path d="M50 26Q38 58 50 90M50 26Q62 58 50 90" />
        <path d="M50 26Q48 16 54 10" />
      </g>
      <g fill="currentColor">
        <path d="M30 50l8 10h-16z" />
        <path d="M70 50l8 10h-16z" />
        <path d="M34 74q16 10 32 0l-4-4-6 4-6-4-6 4-6-4z" />
      </g>
    </svg>
  );
}
