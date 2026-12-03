import { useId } from "react";
import { toDiagramVM, type CalcOk } from "../../logic/diagramModel";
import { LABELS, UNITS } from "../../copy/strings";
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

// Geometry (viewBox 0 0 360 120): a fill meter. One wide bar stands for the box volume. Its right end is the
// limit. The fill grows from the left. Over the limit the limit moves left and an overflow stretch takes
// the space after it. All text is 12 units or larger.
const VIEW_W = 360;
const VIEW_H = 120;
const BAR_X = 16;
const BAR_END = 344;
const OVERFLOW_W = 72;
const BAR_Y = 38;
const BAR_H = 26;
const STATE_Y = 15;
const ABOVE_Y = 31;
const BELOW_Y = 84;
const LEGEND_Y = 94;
const LEGEND_SLOT = 82;
const LEGEND_SWATCH = 10;
const LEGEND_TEXT_DX = 14;

/**
 * Box fill meter. The fill length follows fillShare; over-limit never relies on color alone.
 * Within the limit the segments are drawn in the live color with a level line at the end of the fill;
 * over the limit they stay ink under the hatch, and an overflow stretch with a dashed fault outline
 * shows how far the load passes the limit.
 */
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

  const bandClass = over ? "fill-ink" : "fill-live";
  const limitX = over ? BAR_END - OVERFLOW_W : BAR_END;
  const fillW = (limitX - BAR_X) * (over ? 1 : share);
  const fillEnd = BAR_X + fillW;

  const numberText = (value: number | undefined): string | null =>
    typeof value === "number" ? formatWithUnit(value, UNITS.boxVolume) : null;
  const keyLines: Array<{ line: string; y: number }> = [];
  const volumeText = numberText(result.numbers.boxVolume);
  if (volumeText !== null) keyLines.push({ line: `${LABELS.boxVolume}: ${volumeText}`, y: BELOW_Y });
  const roomText = over ? null : numberText(result.numbers.remaining);
  if (roomText !== null) keyLines.push({ line: `${LABELS.roomLeft}: ${roomText}`, y: ABOVE_Y });

  const breakdown = result.breakdown ?? {};
  const total = BANDS.reduce((sum, b) => sum + Math.max(0, breakdown[b.key] ?? 0), 0);

  let cursor = BAR_X;
  const segments = BANDS.map((b) => {
    const amount = Math.max(0, breakdown[b.key] ?? 0);
    const w = total > 0 ? (amount / total) * fillW : 0;
    const x = cursor;
    cursor += w;
    return { ...b, amount, x, w };
  });
  const drawn = segments.filter((b) => b.w > 0);

  return (
    <svg
      role="img"
      aria-labelledby={`${titleId} ${descId}`}
      viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
      className="dcc-box-meter h-auto w-full"
      data-state={over ? "over" : "ok"}
    >
      <title id={titleId}>{vm.title}</title>
      <desc id={descId}>{vm.description}</desc>
      <Hatch id={patternId} />

      {/* The bar: the box volume. The empty part of it is the room left. */}
      <rect data-testid="box-track" x={BAR_X} y={BAR_Y} width={limitX - BAR_X} height={BAR_H} className="fill-panel" />

      {segments.map((b) =>
        b.w > 0 ? (
          <rect
            key={b.key}
            data-band={b.key}
            x={b.x}
            y={BAR_Y}
            width={b.w}
            height={BAR_H}
            className={bandClass}
            fillOpacity={b.opacity}
          />
        ) : null,
      )}

      {/* A divider between each pair of segments that are drawn. */}
      {drawn.slice(1).map((b) => (
        <line
          key={`divider-${b.key}`}
          data-divider={b.key}
          x1={b.x}
          x2={b.x}
          y1={BAR_Y}
          y2={BAR_Y + BAR_H}
          className="stroke-bg"
          strokeWidth={2}
        />
      ))}

      {!over && fillW > 0 && share < 1 ? (
        <line
          data-testid="box-level"
          x1={fillEnd}
          x2={fillEnd}
          y1={BAR_Y - 4}
          y2={BAR_Y + BAR_H + 4}
          className="stroke-ink"
          strokeWidth={2}
        />
      ) : null}

      {over ? (
        <rect
          data-testid="box-hatch"
          x={BAR_X}
          y={BAR_Y}
          width={limitX - BAR_X}
          height={BAR_H}
          fill={hatchFill(patternId)}
          fillOpacity={0.5}
        />
      ) : null}

      <rect
        data-testid="box-outline"
        x={BAR_X}
        y={BAR_Y}
        width={limitX - BAR_X}
        height={BAR_H}
        fill="none"
        className={over ? "stroke-over" : "stroke-ink"}
        strokeWidth={over ? 4 : 2}
        strokeDasharray={over ? "8 4" : undefined}
      />

      {over ? (
        <g data-testid="box-overflow">
          <rect
            x={limitX}
            y={BAR_Y}
            width={OVERFLOW_W}
            height={BAR_H}
            fill={hatchFill(patternId)}
            className="stroke-over"
            strokeWidth={2}
            strokeDasharray="8 4"
          />
          <text x={BAR_END} y={ABOVE_Y} textAnchor="end" fontSize="12" fontWeight="700" className="fill-over">
            {vm.overflowText}
          </text>
        </g>
      ) : null}

      {/* The limit: a bold end line at the right end of the bar. */}
      <line
        data-testid="box-limit"
        x1={limitX}
        x2={limitX}
        y1={BAR_Y - 6}
        y2={BAR_Y + BAR_H + 6}
        className={over ? "stroke-over" : "stroke-ink"}
        strokeWidth={4}
      />

      {/* Box volume under the end line, and room left over the empty stretch. */}
      {keyLines.map(({ line, y }) => (
        <text key={line} data-key-line="" x={limitX} y={y} textAnchor="end" fontSize="12" className="fill-ink">
          {line}
        </text>
      ))}

      {/* State words and icon */}
      {over ? (
        <g data-testid="box-over-marker">
          <path d={`M${BAR_X} ${STATE_Y + 2} l9 -15 l9 15 z`} className="fill-over" />
          <text x={BAR_X + 9} y={STATE_Y} textAnchor="middle" fontSize="12" fontWeight="700" className="fill-on-primary">
            !
          </text>
          <text x={BAR_X + 24} y={STATE_Y} fontSize="12" fontWeight="700" className="fill-over">
            Over the limit
          </text>
        </g>
      ) : (
        <text x={BAR_X} y={STATE_Y} fontSize="12" className="fill-ink">
          {part?.state === "within" ? "Within the limit" : ""}
        </text>
      )}

      {/* Legend: one row, each entry a swatch, its label, and its number. An entry at 0 stays, dimmed. */}
      {BANDS.map((b, i) => {
        const amount = Math.max(0, breakdown[b.key] ?? 0);
        const x = BAR_X + i * LEGEND_SLOT;
        return (
          <g
            key={b.key}
            data-legend={b.key}
            className="dcc-box-legend-item"
            opacity={amount === 0 ? 0.55 : undefined}
            data-dim={amount === 0 ? "" : undefined}
          >
            <rect
              x={x}
              y={LEGEND_Y}
              width={LEGEND_SWATCH}
              height={LEGEND_SWATCH}
              className={`${bandClass} stroke-ink`}
              fillOpacity={b.opacity}
              strokeWidth={1}
            />
            <text x={x + LEGEND_TEXT_DX} y={LEGEND_Y + 9} fontSize="12" className="fill-ink font-label">
              <tspan x={x + LEGEND_TEXT_DX}>{`${b.label}: `}</tspan>
              <tspan x={x + LEGEND_TEXT_DX} dy="12">
                {formatWithUnit(amount, UNITS.boxVolume) ?? ""}
              </tspan>
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export default BoxDiagram;
