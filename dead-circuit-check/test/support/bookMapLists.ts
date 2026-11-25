// The lookup lists (trail rows) the shipped Data_Sets produce, read at run time.
// Used by DL-P5, DL-D2, and DU-D6. Holds no count of the shipped data.
import { shippedEntries } from "../../src/App";
import type { DiagramKind } from "../../src/logic/diagramModel";
import { availableMethods, rowsFor, type Method } from "../../src/logic/trailSets";
import type { AnyDataSet } from "../../src/logic/registry";

/** The number of Checks of each Calculator kind (rungModel.ts CHECKS). */
export const CHECK_COUNT: Readonly<Record<DiagramKind, number>> = { box: 1, conduit: 1, motor: 2 };

export function kindOf(ds: object): DiagramKind {
  return "boxes" in ds ? "box" : "conduits" in ds ? "conduit" : "motor";
}

export interface TrailCase {
  readonly dataSet: AnyDataSet;
  readonly kind: DiagramKind;
  readonly method: Method;
  /** Trail rows of the Method: the markers. */
  readonly markers: number;
  /** Trail rows plus Checks: the contacts of the rung. */
  readonly contacts: number;
}

/** Every shipped Data_Set and every Method it offers. */
export function shippedTrailCases(): TrailCase[] {
  return shippedEntries().flatMap((e) => {
    const ds = e.dataSet;
    const kind = kindOf(ds);
    return availableMethods(ds.trails).map((method) => {
      const markers = rowsFor(ds.trails, method).length;
      return { dataSet: ds, kind, method, markers, contacts: markers + CHECK_COUNT[kind] };
    });
  });
}

export function longestTrail(): number {
  return Math.max(...shippedTrailCases().map((c) => c.markers));
}
