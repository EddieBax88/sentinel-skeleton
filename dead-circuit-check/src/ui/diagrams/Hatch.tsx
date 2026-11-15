/**
 * Shared over-limit hatch pattern. Render once inside an <svg> and fill a shape
 * with `url(#<id>)`. Colors come from token classes (`--color-over`,
 * `--color-over-tint`), so one markup serves both themes.
 */
export const HATCH_ID = "dcc-over-hatch";

export type HatchProps = {
  /** Pattern id; override when two diagrams share one document. */
  id?: string;
};

export function hatchFill(id: string = HATCH_ID): string {
  return `url(#${id})`;
}

export function Hatch({ id = HATCH_ID }: HatchProps) {
  return (
    <defs aria-hidden="true">
      <pattern id={id} width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <rect width="8" height="8" className="fill-over-tint" />
        <line x1="0" y1="0" x2="0" y2="8" strokeWidth="3" className="stroke-over" />
      </pattern>
    </defs>
  );
}

export default Hatch;
