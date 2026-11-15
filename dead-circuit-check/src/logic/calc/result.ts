// Shared result types for every calculator. Pure types only.

export type Status = "within" | "over";

/** order: from data rank (breaker: rating). */
export type Candidate = { key: string; label: string; status: Status; order: number };

/** status null: nothing chosen to judge. */
export type PartResult = { id: string; label: string; status: Status | null };

export type CalcResult =
  | { kind: "invalid"; message: string; field?: string }
  | {
      kind: "ok";
      calcId: string;
      overall: Status | null;
      /** box and conduit: [fill]; motor: [conductors, breaker] */
      parts: readonly PartResult[];
      /** every intermediate, named */
      numbers: Readonly<Record<string, number>>;
      /** data entries the math read */
      usedKeys: Readonly<Record<string, string>>;
      /** box: four category amounts */
      breakdown?: Readonly<Record<string, number>>;
      /** for Pick the size and the Live size marks */
      candidates: Readonly<Record<string, readonly Candidate[]>>;
    };
