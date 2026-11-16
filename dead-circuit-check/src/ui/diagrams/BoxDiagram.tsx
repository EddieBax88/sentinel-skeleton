import { useId } from "react";
import { toDiagramVM, type CalcOk } from "../../logic/diagramModel";
import { UNITS } from "../../copy/strings";
import { formatWithUnit } from "../../logic/format";
import { Hatch, hatchFill } from "./Hatch";

export type BoxDiagramProps = {
  result: CalcOk;
  /** The Calculator label from the Data_Set. */
  calcLabel: string;
  /** Pattern id; override when two diagrams share one document. */
  hatchId?: string;
};

const BANDS = [
  { key: "conductors", label: "Conductors", opacity: 0.9 },
  { key: "clamps", label: "Clamps", opacity: 0.65 },
  { key: "devices", label: "Devices", opacity: 0.45 },
  { key: "grounds", label: "Grounds", opacity: 0.25 },
] as const;

// Geometry (viewBox 0 0 360 220). The outline is the box limit.
const BOX_X = 16;
const BOX_Y = 44;
const BOX_W = 160;
const BOX_H = 150;
const OVERFLOW_H = 30;


/** Box cross-section. Fill height follows fillShare; over-limit never relies on color alone. */
export function BoxDiagram({ result, calcLabel, hatchId }: BoxDiagramProps) {
  const reactId = useId();
  const baseId = reactId.replace(/[^a-zA-Z0-9_-]/g, "");
  const vm = toDiagramVM(result, { kind: "box", calcLabel });
  const part = vm.parts[0];
  const over = part?.state === "over";
  const share = vm.fillShare ?? 0;
  const patternId = hatchId ?? `dcc-box-hatch-${baseId}`;
  const titleId = `${baseId}-title`;
  const descId = `${baseId}-desc`;

  const breakdown = result.breakdown ?? {};
  const total = BANDS.reduce((s, b) => s + Math.max(0, breakdown[b.key] ?? 0), 0);
  const fillH = BOX_H * share;
  const bottom = BOX_Y + BOX_H;

  let cursor = bottom;
  const bands = BANDS.map((b) => {
    const amount = Math.max(0, breakdown[b.key] ?? 0);
    const h = total > 0 ? (amount / total) * fillH : 0;
    cursor -= h;
    return { ...b, amount, y: cursor, h };
  });

  return (
    <svg
      role="img"
      aria-labelledby={`${titleId} ${descId}`}
      viewBox="0 0 360 220"
      className="h-auto w-full max-w-md"
      data-state={over ? "over" : "ok"}
    >
      <title id={titleId}>{vm.title}</title>
      <desc id={descId}>{vm.description}</desc>
      <Hatch id={patternId} />

      {bands.map((b) =>
        b.h > 0 ? (
          <rect
            key={b.key}
            data-band={b.key}
            x={BOX_X}
            y={b.y}
            width={BOX_W}
            height={b.h}
            className="fill-primary"
            fillOpacity={b.opacity}
          />
        ) : null,
      )}

      {over ? (
        <rect
          data-testid="box-hatch"
          x={BOX_X}
          y={BOX_Y}
          width={BOX_W}
          height={BOX_H}
          fill={hatchFill(patternId)}
          fillOpacity={0.5}
        />
      ) : null}

      <rect
        data-testid="box-outline"
        x={BOX_X}
        y={BOX_Y}
        width={BOX_W}
        height={BOX_H}
        fill="none"
        className={over ? "stroke-over" : "stroke-ink"}
        strokeWidth={over ? 5 : 2}
        strokeDasharray={over ? "8 4" : undefined}
      />

      {over ? (
        <g data-testid="box-overflow">
          <rect
            x={BOX_X}
            y={BOX_Y - OVERFLOW_H}
            width={BOX_W}
            height={OVERFLOW_H}
            fill={hatchFill(patternId)}
            className="stroke-over"
            strokeWidth={2}
          />
          <text
            x={BOX_X + BOX_W / 2}
            y={BOX_Y - OVERFLOW_H - 4}
            textAnchor="middle"
            fontSize="12"
            fontWeight="700"
            className="fill-over"
          >
            {vm.overflowText}
          </text>
        </g>
      ) : null}

      {/* Category bands legend */}
      {BANDS.map((b, i) => {
        const amount = Math.max(0, breakdown[b.key] ?? 0);
        const y = BOX_Y + 8 + i * 28;
        return (
          <g key={b.key} data-legend={b.key}>
            <rect
              x={184}
              y={y}
              width={16}
              height={16}
              className="fill-primary stroke-ink"
              fillOpacity={b.opacity}
              strokeWidth={1}
            />
            <text x={206} y={y + 12} fontSize="11" className="fill-ink">
              {`${b.label}: ${formatWithUnit(amount, UNITS.boxVolume) ?? ""}`.trim()}
            </text>
          </g>
        );
      })}

      {/* State words and icon */}
      {over ? (
        <g data-testid="box-over-marker">
          <path d="M200 176 l11 -20 l11 20 z" className="fill-over" />
          <text x={211} y={173} textAnchor="middle" fontSize="12" fontWeight="700" className="fill-on-primary">
            !
          </text>
          <text x={228} y={172} fontSize="12" fontWeight="700" className="fill-over">
            Over the limit
          </text>
        </g>
      ) : (
        <text x={196} y={172} fontSize="12" className="fill-ink">
          {part?.state === "within" ? "Within the limit" : ""}
        </text>
      )}
    </svg>
  );
}

export default BoxDiagram;
