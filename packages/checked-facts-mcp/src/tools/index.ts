import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { ZodType } from "zod";
import {
  checkNameInput,
  checkReadingLevelInput,
  checkTermInput,
  getCheckedValueInput,
  listCalculatorsInput,
  runCalculatorInput,
  validateCodeTrailInput,
  validateDataSetInput,
} from "../contracts/inputs";
import { TOOL_NAMES } from "../contracts/names";
import { outputSchemas } from "../contracts/outputs";
import type { GateState } from "../gate";
import { encodeChecked } from "../io/encode";
import { toErrorResult } from "../io/errors";
import { log } from "../io/log";
import type { NameIndex } from "../nameIndex";
import type { CalcSource, LoadedSources } from "../sources";
import type { TermIndex } from "../termIndex";
import type { AnyDataSet } from "../../../../dead-circuit-check/src/logic/filterCalculators";
import { checkName } from "./checkName";
import { checkReadingLevelTool } from "./checkReadingLevel";
import { checkTerm } from "./checkTerm";
import { getCheckedValue, type GetCheckedValueInput } from "./getCheckedValue";
import { listCalculators } from "./listCalculators";
import { runCalculator, type RunCalculatorInput } from "./runCalculator";
import { validateCodeTrailTool } from "./validateCodeTrail";
import { validateDataSetTool } from "./validateDataSet";

export type ToolContext = {
  readonly sources: LoadedSources;
  readonly gates: ReadonlyMap<AnyDataSet, GateState>;
  readonly nameIndex: NameIndex;
  readonly termIndex: TermIndex;
};

type Entry = {
  readonly name: string;
  readonly description: string;
  readonly inputSchema: Record<string, ZodType>;
  readonly schema: ZodType;
  readonly run: (args: Record<string, unknown>) => unknown;
};

function entries(ctx: ToolContext): readonly Entry[] {
  const { sources, gates, nameIndex, termIndex } = ctx;
  const dataSets: readonly AnyDataSet[] = sources.calculators.map((c: CalcSource) => c.dataSet);
  const [names2026, names2023] = sources.namesFiles;
  return [
    {
      name: TOOL_NAMES.listCalculators,
      description:
        "Lists each calculator data set with its label, its founder-checked flag, and whether it passes the production gate. Takes no input.",
      inputSchema: listCalculatorsInput,
      schema: outputSchemas.listCalculators,
      run: () => listCalculators(sources.calculators, gates),
    },
    {
      name: TOOL_NAMES.getCheckedValue,
      description:
        "Returns one stored value, its source, and its checked flag for a calculator and a dotted key. Returns the not-in-checked-data result when the calculator, the key, or the checked status is missing.",
      inputSchema: getCheckedValueInput,
      schema: outputSchemas.getCheckedValue,
      run: (args) => getCheckedValue({ dataSets, gates }, args as GetCheckedValueInput),
    },
    {
      name: TOOL_NAMES.runCalculator,
      description:
        "Runs the app's own calculator on the supplied fields and returns its result unchanged. Returns the not-in-checked-data result when the calculator is unknown or its data does not pass the gate.",
      inputSchema: runCalculatorInput,
      schema: outputSchemas.runCalculator,
      run: (args) => runCalculator({ calculators: sources.calculators, gates }, args as RunCalculatorInput),
    },
    {
      name: TOOL_NAMES.checkName,
      description:
        "Checks whether an exact name is stored in the checked data and lists where it appears, by level and source. Returns the not-in-checked-data result when the name is not found.",
      inputSchema: checkNameInput(nameIndex.editions),
      schema: outputSchemas.checkName,
      run: (args) => checkName(nameIndex, args),
    },
    {
      name: TOOL_NAMES.validateCodeTrail,
      description:
        "Runs the repository's code trail validator on a trail or drill definition and returns its failures in order.",
      inputSchema: validateCodeTrailInput,
      schema: outputSchemas.validateCodeTrail,
      run: (args) => validateCodeTrailTool(args),
    },
    {
      name: TOOL_NAMES.validateDataSet,
      description:
        "Runs the repository's data validator on one calculator data set, or on the drill library and both names files. Returns the not-in-checked-data result for an unknown calculator.",
      inputSchema: validateDataSetInput,
      schema: outputSchemas.validateDataSet,
      run: (args) =>
        validateDataSetTool({ dataSets, drills: sources.drills, names2023, names2026 }, args),
    },
    {
      name: TOOL_NAMES.checkReadingLevel,
      description:
        "Measures sentence count, word count, average sentence length, and reading grade of a text against the shared limits.",
      inputSchema: checkReadingLevelInput,
      schema: outputSchemas.checkReadingLevel,
      run: (args) => checkReadingLevelTool(args),
    },
    {
      name: TOOL_NAMES.checkTerm,
      description:
        "Returns the stored wording, edition label, and read-at sources for an exact English term from the checked term packs. Returns the not-in-checked-data result when the term is not found.",
      inputSchema: checkTermInput,
      schema: outputSchemas.checkTerm,
      run: (args) => checkTerm(termIndex, args),
    },
  ];
}

/** Register all eight tools from one table. A handler throw becomes a fixed-template error result. */
export function registerTools(server: McpServer, ctx: ToolContext): void {
  for (const entry of entries(ctx)) {
    server.registerTool(
      entry.name,
      { description: entry.description, inputSchema: entry.inputSchema },
      async (args: unknown) => {
        try {
          return encodeChecked(entry.schema, entry.run((args ?? {}) as Record<string, unknown>));
        } catch (cause) {
          log(`tool ${entry.name} failed`, cause);
          return toErrorResult(cause);
        }
      },
    );
  }
}
