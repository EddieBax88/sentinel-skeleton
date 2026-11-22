import { useId } from "react";
import type { DiagramVM, PartVM } from "../../logic/diagramModel";
import { LABELS } from "../../copy/strings";
import { ruleForPart, statusWord } from "../../logic/statusWords";
import { Hatch, hatchFill } from "./Hatch";
import { wrapWords } from "./wrap";

/**
 * Three blocks: motor, conductors, breaker. The conductors and breaker blocks are
 * each sized from table current and carry their own state, words, and marker.
 * The nameplate value is never a prop (Requirement 11.9).
 */
export type MotorDiagramProps = {
  vm: DiagramVM;
};

const W = 360;
const H = 170;
const BLOCK_W = 96;
const BLOCK_H = 70;
const BLOCK_Y = 30;
const XS = [10, 132, 254];

/** Longest line, in characters, that fits inside a block at the font size used for it. */
const INSIDE_MAX_CHARS = 14;
/** Longest line under a block, which leaves room for the marker. */
const UNDER_MAX_CHARS = 10;

function stateWord(part: PartVM): string {
  if (part.state === "idle") return LABELS.nothingToJudge;
  return statusWord(ruleForPart("motor", part.id), part.state);
}

/** Lines of text, one `<tspan>` each, so long words wrap instead of running past the block. */
function Lines({ x, y, lines, lineHeight }: { x: number; y: number; lines: string[]; lineHeight: number }) {
  return (
    <>
      {lines.map((line, i) => (
        <tspan key={i} x={x} y={y + i * lineHeight}>
          {i < lines.length - 1 ? `${line} ` : line}
        </tspan>
      ))}
    </>
  );
}

type BlockProps = {
  part: PartVM;
  x: number;
  hatchId: string;
  testId: string;
  sizedFromTable: boolean;
};

function Block({ part, x, hatchId, testId, sizedFromTable }: BlockProps) {
  const over = part.state === "over";
  const within = part.state === "within";
  const stroke = over ? "stroke-over" : "stroke-ink";
  const wordClass = over ? "fill-over" : within ? "fill-live" : "fill-muted";
  const cx = x + BLOCK_W / 2;

  return (
    <g data-testid={testId} data-state={part.state}>
      <rect
        x={x}
        y={BLOCK_Y}
        width={BLOCK_W}
        height={BLOCK_H}
        rx={6}
        fill={over ? hatchFill(hatchId) : "none"}
        strokeWidth={over ? 4 : 2}
        className={over ? stroke : within ? "stroke-live" : stroke}
        data-testid={`${testId}-box`}
      />
      {/* Solid backing so the text never sits on the red hatch. */}
      <rect
        x={x + 6}
        y={BLOCK_Y + 6}
        width={BLOCK_W - 12}
        height={BLOCK_H - 12}
        rx={3}
        className="fill-panel"
        data-testid={`${testId}-backing`}
      />
      <text x={cx} y={BLOCK_Y + 26} textAnchor="middle" fontSize={14} fontWeight={700} className="fill-ink">
        {part.label}
      </text>
      {sizedFromTable ? (
        <text
          x={cx}
          y={BLOCK_Y + 42}
          textAnchor="middle"
          fontSize={10}
          className="fill-muted"
          data-testid={`${testId}-sized-from`}
        >
          <Lines x={cx} y={BLOCK_Y + 42} lines={wrapWords(LABELS.sizedFromTable, INSIDE_MAX_CHARS)} lineHeight={12} />
        </text>
      ) : null}

      {/* Marker and words under the block. Color is never the only signal. */}
      <g transform={`translate(${x + 8} ${BLOCK_Y + BLOCK_H + 24})`}>
        {part.marker === "hatch" ? (
          <g className="stroke-over" fill="none" strokeWidth={2.5} strokeLinecap="round" data-testid={`${testId}-icon-over`}>
            <path d="M0 -9 L9 7 L-9 7 Z" />
            <path d="M0 -3 V2" />
          </g>
        ) : part.marker === "check" ? (
          <path
            d="M-8 0 L-2 6 L9 -7"
            fill="none"
            strokeWidth={2.5}
            strokeLinecap="round"
            className="stroke-live"
            data-testid={`${testId}-icon-within`}
          />
        ) : null}
        <text
          x={part.marker === "none" ? -8 : 16}
          y={5}
          fontSize={11}
          fontWeight={700}
          className={wordClass}
          data-testid={`${testId}-words`}
        >
          <Lines
            x={part.marker === "none" ? -8 : 16}
            y={5}
            lines={wrapWords(sizedFromTable ? stateWord(part) : LABELS.setsTableCurrent, UNDER_MAX_CHARS)}
            lineHeight={13}
          />
        </text>
      </g>
    </g>
  );
}

export function MotorDiagram({ vm }: MotorDiagramProps) {
  const uid = useId();
  const titleId = `${uid}-title`;
  const descId = `${uid}-desc`;
  const hatchId = `${uid}-hatch`;

  const byId = (id: string, fallback: string): PartVM =>
    vm.parts.find((p) => p.id === id) ?? { id, label: fallback, state: "idle", stateText: "", marker: "none" };
  const motor = byId("motor", "Motor");
  const conductors = byId("conductors", "Conductors");
  const breaker = byId("breaker", "Breaker");

  return (
    <svg
      role="img"
      aria-labelledby={`${titleId} ${descId}`}
      viewBox={`0 0 ${W} ${H}`}
      className="w-full max-w-md"
      data-testid="motor-diagram"
    >
      <title id={titleId}>{vm.title}</title>
      <desc id={descId}>{vm.description}</desc>
      <Hatch id={hatchId} />

      {/* Links between the blocks. */}
      <path
        d={`M${XS[0]! + BLOCK_W} ${BLOCK_Y + BLOCK_H / 2} H${XS[1]!} M${XS[1]! + BLOCK_W} ${BLOCK_Y + BLOCK_H / 2} H${XS[2]!}`}
        fill="none"
        strokeWidth={2}
        className="stroke-ink"
      />

      <Block part={motor} x={XS[0]!} hatchId={hatchId} testId="motor-block" sizedFromTable={false} />
      <Block part={conductors} x={XS[1]!} hatchId={hatchId} testId="conductors-block" sizedFromTable />
      <Block part={breaker} x={XS[2]!} hatchId={hatchId} testId="breaker-block" sizedFromTable />
    </svg>
  );
}

export default MotorDiagram;
