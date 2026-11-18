// Fixed vocabulary of the server. No import from the SDK. The two lookup
// method labels are not here: they are imported from the app model where used.

export const TOOL_NAMES = {
  listCalculators: "list_calculators",
  getCheckedValue: "get_checked_value",
  runCalculator: "run_calculator",
  checkName: "check_name",
  validateCodeTrail: "validate_code_trail",
  validateDataSet: "validate_data_set",
  checkReadingLevel: "check_reading_level",
  checkTerm: "check_term",
} as const;

export type ToolName = (typeof TOOL_NAMES)[keyof typeof TOOL_NAMES];

export const TOOL_NAME_LIST: readonly ToolName[] = [
  TOOL_NAMES.listCalculators,
  TOOL_NAMES.getCheckedValue,
  TOOL_NAMES.runCalculator,
  TOOL_NAMES.checkName,
  TOOL_NAMES.validateCodeTrail,
  TOOL_NAMES.validateDataSet,
  TOOL_NAMES.checkReadingLevel,
  TOOL_NAMES.checkTerm,
];

/** Key of the server entry in the Kiro settings file. */
export const MCP_ENTRY_KEY = "checked-facts";

export const STATUS = {
  notInData: "not_in_checked_data",
  found: "found",
  listed: "listed",
  calculated: "calculated",
  validated: "validated",
  measured: "measured",
} as const;

export const GATE_PASSES = "passes";
export const GATE_DOES_NOT_PASS = "does not pass";
export const LEVEL_KEYWORD = "keyword";
export const NOT_RECORDED = "not recorded";
export const NOT_APPLICABLE = "not applicable";

export const VERDICT_PASS = "pass";
export const VERDICT_FAIL = "fail";

export const SOURCE_KINDS = {
  drill: "drill",
  calculator: "calculator",
  namesFile: "names_file",
} as const;

export const TARGET_DRILLS = "drills";
