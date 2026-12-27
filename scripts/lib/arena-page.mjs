import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { bytesOf, servePages as serve } from "./town-page.mjs";

export { bytesOf };

/**
 * Like the town's `servePages`, with a cache for this run alone: several of these run at once and would empty each other's.
 * three.quarks is named with three: found only later, it would get a second copy of it, without the shaders it adds.
 */
export async function servePages() {
  const cacheDir = mkdtempSync(path.join(tmpdir(), "arena-page-"));
  const { open, close } = await serve([{ name: "own-cache", config: () => ({ cacheDir, optimizeDeps: { entries: ["scripts/arena-workshop.html"], include: ["three", "three.quarks"] } }) }]);
  return {
    open,
    async close() {
      await close();
      rmSync(cacheDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    },
  };
}
