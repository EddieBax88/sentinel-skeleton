// Trail
export type { TrailLevel, TrailStep, TrailLeg, CodeTrail } from "./trail/types.js";
export { ALLOWED_LEVELS } from "./trail/types.js";
export type {
  ValidationFailure,
  ValidationResult,
  ValidatableDrill,
} from "./trail/validate.js";
export { validateCodeTrail, extractFirstNumber } from "./trail/validate.js";
export { NO_PARTS } from "./trail/grade.js";
export type {
  TrailVerdict,
  StepResult,
  GradeResult,
  DrillDef,
  UserPick,
} from "./trail/grade.js";
export { gradeTrail } from "./trail/grade.js";

// Plugin
export type {
  CalcInput,
  CalcOutput,
  Invariant,
  CalcPluginDef,
  CalcPlugin,
  InvariantReport,
} from "./plugin/types.js";
export { defineCalcPlugin } from "./plugin/defineCalcPlugin.js";
// NOTE: runInvariants is NOT exported here — it lives in the test-utils entry point only

// Drill
export type { CodeTrailDef } from "./drill/types.js";
export { defineCodeTrail } from "./drill/defineCodeTrail.js";

// Term pack
export type {
  TermStatus,
  TermEntry,
  TermPack,
  AuditRecord,
  WordingResult,
  NoWordingResult,
  LearnerResult,
} from "./termPack/types.js";
export { defineTermPack } from "./termPack/defineTermPack.js";
export { lookupTerm } from "./termPack/lookupTerm.js";
export { validateTermPack } from "./termPack/validateTermPack.js";
export { validateTermPackAudit } from "./termPack/validateTermPackAudit.js";

// Table
export type { TableValue } from "./table/types.js";
export { makeTableValue } from "./table/makeTableValue.js";

// Registry
export type { RegistryEntry, PluginRegistry } from "./registry/types.js";
export { createRegistry } from "./registry/createRegistry.js";

// Theme
export type { ThemeId, ThemeStore, ThemeRoot } from "./theme/theme.js";
export {
  THEME_IDS,
  THEME_NAMES,
  THEME_STORAGE_KEY,
  DEFAULT_THEME,
  isThemeId,
  parseTheme,
  nextTheme,
  cyclerLabel,
  browserThemeStore,
  readSavedTheme,
  saveTheme,
  applyTheme,
} from "./theme/theme.js";
