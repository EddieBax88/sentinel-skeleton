import type { ReactElement } from "react";
import type { RungProps, StepState } from "./types";

const FALSE_ATTR = { "aria-hidden": true, focusable: "false" } as const;

/** The contact drawing. Colors come from the stylesheet, by the data attributes. */
function ContactDrawing({ shape }: { shape: StepState }): ReactElement {
  const closed = shape === "closed";
  return (
    <svg className="tr-contact" viewBox="0 0 96 64" data-shape={shape} {...FALSE_ATTR}>
      <circle data-part="near" cx="16" cy="44" r="5" data-filled={closed} />
      <circle data-part="far" cx="80" cy="44" r="5" data-filled={closed || shape === "fault"} />
      {closed ? (
        <line data-part="bar" x1="16" y1="44" x2="80" y2="44" />
      ) : (
        <line data-part="bar" x1="16" y1="44" x2="64.5" y2="16" />
      )}
      {shape === "fault" ? (
        <g data-part="mark">
          <line x1="76" y1="24" x2="84" y2="32" />
          <line x1="84" y1="24" x2="76" y2="32" />
        </g>
      ) : null}
    </svg>
  );
}

/** The 12 by 12 mark beside the state word: check, ring, cross, dash. */
function BadgeMark({ state }: { state: StepState }): ReactElement {
  return (
    <svg className="tr-mark" viewBox="0 0 12 12" data-mark={state} {...FALSE_ATTR}>
      {state === "closed" ? <path d="M2 6.5 L5 9.5 L10 2.5" /> : null}
      {state === "open" ? <circle cx="6" cy="6" r="3.5" /> : null}
      {state === "fault" ? (
        <>
          <line x1="2.5" y1="2.5" x2="9.5" y2="9.5" />
          <line x1="9.5" y1="2.5" x2="2.5" y2="9.5" />
        </>
      ) : null}
      {state === "unpowered" ? <line x1="2" y1="6" x2="10" y2="6" /> : null}
    </svg>
  );
}

const RAYS = [0, 45, 90, 135, 180, 225, 270, 315];

function LightDrawing({ lit }: { lit: boolean }): ReactElement {
  return (
    <svg className="tr-light" viewBox="0 0 80 80" data-lit={lit} {...FALSE_ATTR}>
      <circle data-part="ring" cx="40" cy="40" r="24" />
      <circle data-part="lens" cx="40" cy="40" r="15" />
      {lit
        ? RAYS.map((deg) => (
            <line
              key={deg}
              data-part="ray"
              x1="40"
              y1="4"
              x2="40"
              y2="10"
              transform={`rotate(${deg} 40 40)`}
            />
          ))
        : (
          <g data-part="x">
            <line x1="35" y1="35" x2="45" y2="45" />
            <line x1="45" y1="35" x2="35" y2="45" />
          </g>
        )}
    </svg>
  );
}

function liveWord(on: boolean): "live" | "dead" {
  return on ? "live" : "dead";
}

/** Draws one rung. Every word comes from the props. */
export function RungView(props: RungProps): ReactElement {
  const { steps, railTags, light, meter, meterPending, frame, trailing } = props;
  const reading = frame.done ? meter : meterPending;
  const segmentLive = (j: number) => j < frame.liveSegments;
  return (
    <div className="tr-rung" data-complete={frame.done} data-lit={frame.lightLit} data-steps={steps.length}>
      <span className="tr-rail tr-rail-one" data-live={frame.railOneLive} aria-hidden="true">
        {railTags[0]}
      </span>
      <ol className="tr-steps" role="list" data-rung="">
        {steps.map((step, i) => (
          <li
            key={step.key}
            className="tr-step"
            data-state={step.state}
            data-n={step.position}
            data-in={liveWord(segmentLive(i))}
            data-out={liveWord(segmentLive(i + 1))}
          >
            <span>{step.label}</span>{" "}
            {step.pick !== undefined && step.pick !== null ? (
              <>
                <span>{step.pick}</span>{" "}
              </>
            ) : null}
            {step.detail !== undefined && step.detail !== null ? (
              <>
                <span>{step.detail}</span>{" "}
              </>
            ) : null}
            <span className="tr-badge">
              <BadgeMark state={step.state} />
              {step.stateWord}
            </span>
            <ContactDrawing shape={frame.drawn[i] ?? step.state} />
          </li>
        ))}
        {trailing !== undefined && trailing !== null ? (
          <li className="tr-note">{trailing}</li>
        ) : null}
      </ol>
      <div className="tr-end" data-in={liveWord(segmentLive(steps.length))}>
        <LightDrawing lit={frame.lightLit} />
        <span className="tr-light-label">{light.label}</span>
        {frame.lightLit ? null : <span className="tr-light-word">{light.unlitWord}</span>}
        <p className="tr-meter" data-pending={!frame.done}>
          {reading.reading}
          {reading.stateWord === undefined || reading.stateWord === "" ? null : (
            <>
              {" "}
              <br />
              {reading.stateWord}
            </>
          )}
        </p>
      </div>
      <span className="tr-rail tr-rail-two" data-live={frame.railTwoLive} aria-hidden="true">
        {railTags[1]}
      </span>
    </div>
  );
}
