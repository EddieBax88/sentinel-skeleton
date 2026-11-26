// Uses fictional fixtures only. Not real NEC content.
// A fictional drill that carries the founder's pick id for the "Try a Guided drill" button (D6).
// It lives in its own file, so no shared fixture list gains the id.
import type { DrillRecord } from "../../src/model/types";
import { TRY_DRILL_ID } from "../../src/ui/DrillPicker";
import { guidedKeywordSectionWhyDrill } from "./guidedDrills";

export const tryDrill: DrillRecord = {
  ...guidedKeywordSectionWhyDrill,
  def: { ...guidedKeywordSectionWhyDrill.def, id: TRY_DRILL_ID, label: "Fictional try drill" },
};
