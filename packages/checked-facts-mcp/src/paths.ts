import { fileURLToPath, pathToFileURL } from "node:url";

// Every location in the package comes from this file's own URL. The working
// folder of the process is never read.

/** URL of the repository root folder (ends with a slash). */
export const REPO_ROOT_URL: URL = new URL("../../../", import.meta.url);

/** URL of the package folder (ends with a slash). */
export const PACKAGE_ROOT_URL: URL = new URL("../", import.meta.url);

/** Absolute path of the repository root. */
export const REPO_ROOT: string = fileURLToPath(REPO_ROOT_URL);

/** Absolute path of the package folder. */
export const PACKAGE_ROOT: string = fileURLToPath(PACKAGE_ROOT_URL);

/** File URL for a path given relative to the repository root, with forward slashes. */
export function repoFileUrl(relativePath: string): URL {
  return new URL(relativePath, REPO_ROOT_URL);
}

/** Absolute path for a path given relative to the repository root. */
export function repoFilePath(relativePath: string): string {
  return fileURLToPath(repoFileUrl(relativePath));
}

/** File URL for an absolute path. */
export function urlOfPath(absolutePath: string): URL {
  return pathToFileURL(absolutePath);
}
