import { useId, useMemo } from "react";
import { LABELS, STATUS_WORDS, drawnCountText } from "../../copy/strings";
import type { DiagramVM } from "../../logic/diagramModel";
import { Hatch, hatchFill } from "./Hatch";

/** One conductor size to draw. Area comes from the Data_Set; none is hardcoded here. */
export type ConduitConductor = {
  key: string;
  label: string;
  count: number;
  /** Table area for one conductor, in the same unit as allowedArea. */
  area: number;
};

export type ConduitDiagramProps = {
  vm: DiagramVM;
  conductors: readonly ConduitConductor[];
  /** Allowed fill area, same unit as the conductor areas. Drawn as the dashed ring. */
  allowedArea: number;
};

/** Drawing geometry, exported so tests can check circles against the conduit wall. */
export const CONDUIT_GEOMETRY = { cx: 120, cy: 112, outerR: 100 } as const;

const SIZE = 240;
const CX = SIZE / 2;
const CY = 112;
const OUTER_R = 100;
/** Drawing proportion only: how large the dashed ring is inside the pipe wall. */
const RING_R = 80;
/** Drawing proportion only: circle size against the ring, so a full ring still packs without overlap. */
const DRAW_SCALE = 0.8;
/** Clear space kept between circles, and between a circle and the wall, in drawing units. */
const GAP = 2;
const GRID_STEP = 2;
/** Hard cap on circles drawn so a bad input cannot flood the DOM. */
const MAX_CIRCLES = 120;

type Dot = { key: string; x: number; y: number; r: number };

/** Candidate centers on a grid, nearest the middle first. Built once. */
const CANDIDATES: readonly { x: number; y: number; d: number }[] = (() => {
  const out: { x: number; y: number; d: number }[] = [];
  const n = Math.floor(OUTER_R / GRID_STEP);
  for (let i = -n; i <= n; i++) {
    for (let j = -n; j <= n; j++) {
      const x = i * GRID_STEP;
      const y = j * GRID_STEP;
      const d = Math.hypot(x, y);
      if (d <= OUTER_R) out.push({ x, y, d });
    }
  }
  out.sort((a, b) => a.d - b.d || a.x - b.x || a.y - b.y);
  return out;
})();

/** Total number of conductors the conductor list asks for. */
export function conductorTotal(conductors: readonly ConduitConductor[]): number {
  let total = 0;
  for (const c of conductors) if (c.area > 0 && c.count > 0) total += Math.floor(c.count);
  return total;
}

/**
 * Radius scales with the square root of area so circle area tracks table area.
 * Circles never overlap and always sit inside the conduit wall. When the count is too
 * high to draw cleanly, the result holds only the circles that fit.
 */
export function conductorDots(conductors: readonly ConduitConductor[], allowedArea: number): Dot[] {
  if (!(allowedArea > 0)) return [];
  const flat: { key: string; r: number }[] = [];
  for (const c of conductors) {
    if (!(c.area > 0) || !(c.count > 0)) continue;
    const r = RING_R * DRAW_SCALE * Math.sqrt(c.area / allowedArea);
    for (let i = 0; i < Math.floor(c.count) && flat.length < MAX_CIRCLES; i++) {
      flat.push({ key: `${c.key}-${i}`, r });
    }
  }
  // Largest first, so the biggest circles sit near the center.
  flat.sort((a, b) => b.r - a.r);
  const placed: Dot[] = [];
  const failedAt: number[] = [];
  for (const f of flat) {
    // A circle at least as large as one that already failed cannot fit either.
    if (failedAt.some((r) => f.r >= r)) continue;
    const reach = OUTER_R - GAP - f.r;
    let hit: { x: number; y: number } | null = null;
    for (const cand of CANDIDATES) {
      if (cand.d > reach) break;
      const x = CX + cand.x;
      const y = CY + cand.y;
      if (placed.every((p) => Math.hypot(p.x - x, p.y - y) >= p.r + f.r + GAP)) {
        hit = { x, y };
        break;
      }
    }
    if (hit === null) failedAt.push(f.r);
    else placed.push({ key: f.key, x: hit.x, y: hit.y, r: f.r });
  }
  return placed;
}

export function ConduitDiagram({ vm, conductors, allowedArea }: ConduitDiagramProps) {
  const uid = useId();
  const titleId = `${uid}-title`;
  const descId = `${uid}-desc`;
  const hatchId = `${uid}-hatch`;
  const part = vm.parts[0];
  const state = part?.state ?? "idle";
  const over = state === "over";
  const within = state === "within";
  const dots = useMemo(() => conductorDots(conductors, allowedArea), [conductors, allowedArea]);
  const total = conductorTotal(conductors);

  const wallClass = over ? "stroke-over" : "stroke-ink";
  const ringClass = over ? "stroke-over" : "stroke-primary";
  const dotClass = over ? "fill-over-tint stroke-over" : "fill-surface stroke-ink";
  const stateWord = over ? STATUS_WORDS.limit.over : within ? STATUS_WORDS.limit.within : LABELS.nothingToJudge;
  const stateClass = over ? "fill-over" : within ? "fill-ok" : "fill-muted";

  return (
    <svg
      role="img"
      aria-labelledby={`${titleId} ${descId}`}
      viewBox={`0 0 ${SIZE} 268`}
      className="w-full max-w-xs"
      data-state={state}
    >
      <title id={titleId}>{vm.title}</title>
      <desc id={descId}>{vm.description}</desc>
      <Hatch id={hatchId} />

      {/* Conduit wall. Hatched and heavier when over the limit. */}
      <circle
        cx={CX}
        cy={CY}
        r={OUTER_R}
        fill={over ? hatchFill(hatchId) : "none"}
        strokeWidth={over ? 4 : 2}
        className={wallClass}
        data-testid="conduit-wall"
      />

      {/* Allowed fill area. */}
      <circle
        cx={CX}
        cy={CY}
        r={RING_R}
        fill="none"
        strokeWidth={2}
        strokeDasharray="6 4"
        className={ringClass}
        data-testid="conduit-limit-ring"
      />

      {dots.map((d) => (
        <circle
          key={d.key}
          cx={d.x}
          cy={d.y}
          r={d.r}
          strokeWidth={1.5}
          className={dotClass}
          data-testid="conductor-circle"
        />
      ))}

      {/* State icon and words. Color is never the only signal. */}
      <g data-testid="conduit-state" transform={`translate(${CX - 62} 256)`}>
        {over ? (
          <g className="stroke-over" fill="none" strokeWidth={2.5} strokeLinecap="round" data-testid="icon-over">
            <path d="M0 -9 L9 7 L-9 7 Z" />
            <path d="M0 -3 V2" />
          </g>
        ) : within ? (
          <path
            d="M-8 0 L-2 6 L9 -7"
            fill="none"
            strokeWidth={2.5}
            strokeLinecap="round"
            className="stroke-ok"
            data-testid="icon-within"
          />
        ) : null}
        <text x={18} y={5} fontSize={14} fontWeight={700} className={stateClass}>
          {stateWord}
        </text>
      </g>
      {vm.overflowText ? (
        <text x={CX} y={CY + OUTER_R + 14} textAnchor="middle" fontSize={12} className="fill-over">
          {vm.overflowText}
        </text>
      ) : null}
      {allowedArea > 0 && dots.length < total ? (
        <text
          x={CX}
          y={CY + OUTER_R + 30}
          textAnchor="middle"
          fontSize={12}
          className="fill-ink"
          data-testid="conduit-drawn-count"
        >
          {drawnCountText(dots.length, total)}
        </text>
      ) : null}
    </svg>
  );
}

export default ConduitDiagram;
