export interface ReadoutProps {
  readonly reading: string;
  readonly stateWord?: string;
}

/**
 * The reading and its state word, at the top of the Live screen's one Result card. Text only: no role, no aria attribute,
 * no heading, so it is not a live region. The heights come from fixed line heights.
 */
export function Readout({ reading, stateWord }: ReadoutProps) {
  return (
    <div
      className="pointer-events-auto flex flex-wrap items-center gap-x-3 rounded-md border border-hairline bg-plate px-4 py-2"
      data-testid="readout"
    >
      <span className="font-mono text-xl leading-7 text-ink">{reading}</span>
      {stateWord === undefined || stateWord === "" ? null : (
        <>
          {" "}
          <span className="font-label text-base uppercase leading-5 tracking-wider text-ink">{stateWord}</span>
        </>
      )}
    </div>
  );
}

export default Readout;
