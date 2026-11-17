import {
  checkedItems,
  type AnyDataSet,
  type CheckedItemShape,
} from "../../../dead-circuit-check/src/logic/filterCalculators";

/**
 * Resolve a dotted key inside a data set. Each segment is split on ".", then matched
 * as an own property with no trimming, case folding, or pattern matching. Returns the
 * node only when it is one of the data set's checked items, otherwise undefined.
 */
export function resolveCheckedItem(dataSet: AnyDataSet, key: string): CheckedItemShape | undefined {
  if (key === "") return undefined;
  let node: unknown = dataSet;
  for (const segment of key.split(".")) {
    if (typeof node !== "object" || node === null) return undefined;
    if (!Object.hasOwn(node, segment)) return undefined;
    node = (node as Record<string, unknown>)[segment];
  }
  if (typeof node !== "object" || node === null) return undefined;
  const items: readonly object[] = checkedItems(dataSet);
  return items.includes(node) ? (node as CheckedItemShape) : undefined;
}
