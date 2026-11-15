import { useId } from "react";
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

const SIZE = 240;
const CX = SIZE / 2;
const CY = 112;
const OUTER_R = 100;
/** Drawing proportion only: how large the dashed ring is inside the pipe wall. */
const RING_R = 80;
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
/** Hard cap on circles drawn so a bad input cannot flood the DOM. */
const MAX_CIRCLES = 120;

type Dot = { key: string; x: number; y: number; r: number };

/** Radius scales with the square root of area so circle area tracks table area. */
export function conductorDots(conductors: readonly ConduitConductor[], allowedArea: number): Dot[] {
  if (!(allowedArea > 0)) return [];
  const flat: { key: string; r: number }[] = [];
  for (const c of conductors) {
    if (!(c.area > 0) || !(c.count > 0)) continue;
    const r = RING_R * Math.sqrt(c.area / allowedArea);
    for (let i = 0; i < Math.floor(c.count) && flat.length < MAX_CIRCLES; i++) {
      flat.push({ key: `${c.key}-${i}`, r });
    }
  }
  if (flat.length === 0) return [];
  // Largest first, so the biggest circles sit near the center.
  flat.sort((a, b) => b.r - a.r);
  const avg = flat.reduce((s, d) => s + d.r, 0) / flat.length;
  const spacing = avg * 1.9;
  return flat.map((d, i) => {
    const dist = i === 0 ? 0 : spacing * Math.sqrt(i);
    const limit = Math.max(0, OUTER_R - 3 - d.r);
    const rad = Math.min(dist, limit);
    const ang = i * GOLDEN_ANGLE;
    return { key: d.key, x: CX + rad * Math.cos(ang), y: CY + rad * Math.sin(ang), r: d.r };
  });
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
  const dots = conductorDots(conductors, allowedArea);

  const wallClass = over ? "stroke-over" : "stroke-ink";
  const ringClass = over ? "stroke-over" : "stroke-primary";
  const dotClass = over ? "fill-over-tint stroke-over" : "fill-surface stroke-ink";
  const stateWord = over ? "Over the limit" : within ? "Within the limit" : "Nothing to judge yet";
  const stateClass = over ? "fill-over" : within ? "fill-ok" : "fill-muted";

  return (
    <svg
      role="img"
      aria-labelledby={`${titleId} ${descId}`}
      viewBox={`0 0 ${SIZE} 250`}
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
      <g data-testid="conduit-state" transform={`translate(${CX - 62} 236)`}>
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
    </svg>
  );
}

export default ConduitDiagram;
