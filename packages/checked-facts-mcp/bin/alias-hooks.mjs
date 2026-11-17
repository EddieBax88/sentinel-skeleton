// Resolve hook: maps the bare specifier for the shared core package to its
// source entry file, the same convention the apps use. The target is computed
// from this file's own location, never from the working folder.
const CORE_SPECIFIER = "@sentinel/skeleton-core";
const CORE_TARGET = new URL("../../skeleton-core/src/index.ts", import.meta.url).href;

export async function resolve(specifier, context, nextResolve) {
  if (specifier === CORE_SPECIFIER) {
    return nextResolve(CORE_TARGET, context);
  }
  return nextResolve(specifier, context);
}
