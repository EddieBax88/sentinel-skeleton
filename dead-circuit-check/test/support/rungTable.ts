// A typed copy of the table of Requirement 1 criterion 14, with the motor Meter words of Change M1.
// The em dash is a state (fault) here, not a word. Shared by the model and the rendered tests.

import type { Status } from "../../src/logic/calc/result";
import type { DiagramKind } from "../../src/logic/diagramModel";

export type St = Status | null;

export interface TableRow {
  readonly group: "fill" | "motor";
  /** "none" is no result; otherwise the Check statuses, first then second. */
  readonly input: "none" | readonly St[];
  readonly states: readonly string[];
  readonly lit: boolean;
  readonly word: string;
  readonly meter: string | undefined;
}

export const TABLE: readonly TableRow[] = [
  { group: "fill", input: "none", states: ["open"], lit: false, word: "No result yet", meter: undefined },
  { group: "fill", input: ["within"], states: ["closed"], lit: true, word: "", meter: "Within the limit" },
  { group: "fill", input: ["over"], states: ["fault"], lit: false, word: "Open circuit", meter: "Over the limit" },
  { group: "motor", input: "none", states: ["open", "unpowered"], lit: false, word: "No result yet", meter: undefined },
  { group: "motor", input: ["within", "within"], states: ["closed", "closed"], lit: true, word: "", meter: "Both checks clear" },
  { group: "motor", input: ["within", "over"], states: ["closed", "fault"], lit: false, word: "Open circuit", meter: "Breaker check: Over the maximum" },
  { group: "motor", input: ["within", null], states: ["closed", "open"], lit: false, word: "No result yet", meter: undefined },
  { group: "motor", input: ["over", "within"], states: ["fault", "unpowered"], lit: false, word: "Open circuit", meter: "Conductor check: Too small" },
  { group: "motor", input: ["over", "over"], states: ["fault", "unpowered"], lit: false, word: "Open circuit", meter: "Conductor check: Too small" },
  { group: "motor", input: ["over", null], states: ["fault", "unpowered"], lit: false, word: "Open circuit", meter: "Conductor check: Too small" },
  { group: "motor", input: [null, "within"], states: ["open", "unpowered"], lit: false, word: "No result yet", meter: undefined },
  { group: "motor", input: [null, "over"], states: ["open", "unpowered"], lit: false, word: "No result yet", meter: undefined },
  { group: "motor", input: [null, null], states: ["open", "unpowered"], lit: false, word: "No result yet", meter: undefined },
];

export const kindsOf = (g: TableRow["group"]): DiagramKind[] => (g === "fill" ? ["box", "conduit"] : ["motor"]);
