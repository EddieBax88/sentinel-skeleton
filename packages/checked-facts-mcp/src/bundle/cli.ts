import { checkRepositoryBundles, formatFinding } from "./checkBundles.js";

const findings = await checkRepositoryBundles();
if (findings.length > 0) {
  for (const finding of findings) process.stderr.write(`${formatFinding(finding)}\n`);
  process.exitCode = 1;
} else {
  process.stdout.write("checked-facts-mcp: app bundle check passed\n");
}
