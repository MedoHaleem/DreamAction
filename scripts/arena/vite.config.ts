import { defineConfig, mergeConfig } from "vitest/config";
import game from "../../vite.config.ts";

/**
 * Serves the arena: `node node_modules/vite/bin/vite.js --config scripts/arena/vite.config.ts`.
 * It keeps a cache of its own, because the scripts that photograph the town empty the shared one while the page is open.
 * A save does not reload the page, or work on the town would end a fight: reload it yourself.
 */
export default mergeConfig(game, defineConfig({
  cacheDir: "node_modules/.vite-arena",
  optimizeDeps: { entries: ["scripts/arena.html", "scripts/arena-workshop.html"], include: ["three"] },
  server: { port: 5199, strictPort: true, open: false, hmr: false },
}));
