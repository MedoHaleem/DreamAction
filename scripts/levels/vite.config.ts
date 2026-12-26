import { defineConfig, mergeConfig } from "vitest/config";
import game from "../../vite.config.ts";

/**
 * Serves the levels: `node node_modules/vite/bin/vite.js --config scripts/levels/vite.config.ts`, then http://localhost:5198/.
 * It keeps a cache of its own, and a save does not reload the page, like the arena's.
 * Tests: `node node_modules/vitest/vitest.mjs run --config scripts/levels/vite.config.ts`.
 */
export default mergeConfig(game, defineConfig({
  cacheDir: "node_modules/.vite-levels",
  plugins: [{
    name: "levels-first",
    // No page lies at the bare address: whoever opens it wants the levels.
    configureServer: ({ middlewares }) => void middlewares.use((request, answer, next) => {
      if (request.url !== "/") return next();
      answer.writeHead(302, { Location: "/scripts/levels.html" }).end();
    }),
  }],
  optimizeDeps: { entries: ["scripts/levels.html", "scripts/levels-workshop.html"], include: ["three"] },
  server: { port: 5198, strictPort: true, open: false, hmr: false },
}));
