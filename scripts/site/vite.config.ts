import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig, type Plugin } from "vite";

/**
 * Builds the campaign, the levels and the arena as a site of plain files, for GitHub Pages or any other host: `npm run build`, then `npm run preview`.
 * All addresses in it are relative, so that it can lie in any folder. It publishes nothing.
 */
const ROOT = fileURLToPath(new URL("../..", import.meta.url));
const OUT = path.join(ROOT, "dist");

/** What must not reach the public: its licence leaves out some countries, and a site is open to all of them. */
const PRIVATE = /[\\/]gait-hy\.ts$/;
function keepsPrivate(): Plugin {
  return {
    name: "keeps-private",
    // Nothing asks for it outside of development, so that it falls away whole.
    transform: (_code, id) => (PRIVATE.test(id) ? { moduleSideEffects: false } : null),
    generateBundle(_options, bundle) {
      for (const chunk of Object.values(bundle)) {
        if (chunk.type !== "chunk") continue;
        const found = Object.entries(chunk.modules).find(([id, { renderedLength }]) => PRIVATE.test(id) && renderedLength > 0);
        if (found) this.error(`${found[0]} got into ${chunk.fileName}. Its licence does not allow it to be published everywhere.`);
      }
    },
  };
}

const DOOR = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>Dream Action</title>
    <script>location.replace("scripts/levels.html" + location.search);</script>
    <meta http-equiv="refresh" content="1; url=scripts/levels.html" />
  </head>
  <body><a href="scripts/levels.html">Dream Action</a></body>
</html>
`;
/** The bare address opens the menu; the pages themselves stay where they are in the project. */
function opensAtMenu(): Plugin {
  return {
    name: "opens-at-menu",
    generateBundle() {
      const add = (fileName: string, source: string): unknown => this.emitFile({ type: "asset", fileName, source });
      add("index.html", DOOR);
      // Pages would otherwise run the site through Jekyll first.
      add(".nojekyll", "\n");
      add("licences/three.txt", readFileSync(path.join(ROOT, "node_modules/three/LICENSE"), "utf8"));
      add("licences/cinzel.txt", readFileSync(path.join(ROOT, "src/assets/fonts/Cinzel-OFL.txt"), "utf8"));
    },
  };
}

export default defineConfig({
  root: ROOT,
  base: "./",
  cacheDir: path.join(ROOT, "node_modules/.vite-site"),
  plugins: [keepsPrivate(), opensAtMenu()],
  build: {
    target: "es2022",
    outDir: OUT,
    emptyOutDir: true,
    chunkSizeWarningLimit: 2_000,
    rollupOptions: { input: ["levels", "campaign", "levels-workshop", "arena", "arena-workshop"].map((page) => path.join(ROOT, `scripts/${page}.html`)) },
  },
  preview: { port: 5200, strictPort: true, open: false },
});
