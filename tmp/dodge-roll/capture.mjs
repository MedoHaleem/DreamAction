/**
 * Captures contact sheets of the banisher's dodge in scripts/arena.html.
 * Usage: node tmp/dodge-roll/capture.mjs <out-prefix> [--dir=ahead|back|right|left] [--views=side,behind,player] [--steps=12] [--total=0.52]
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { bytesOf, servePages } from "../../scripts/lib/arena-page.mjs";

const { positionals: [prefix], values } = parseArgs({
  allowPositionals: true,
  options: {
    dir: { type: "string", default: "ahead" },
    views: { type: "string", default: "side,behind,quarter" },
    steps: { type: "string", default: "12" },
    total: { type: "string", default: "0.52" },
  },
});

if (!prefix) {
  console.error("Usage: node tmp/dodge-roll/capture.mjs <out-prefix> [--dir=ahead|back|right|left] [--views=side,behind,quarter] [--steps=12] [--total=0.52]");
  process.exit(1);
}

mkdirSync(path.dirname(prefix), { recursive: true });
const steps = Number(values.steps);
const total = Number(values.total);
const dir = values.dir;
const views = values.views.split(",");

const DIR_KEYS = {
  ahead: ["KeyW"],
  back: ["KeyS"],
  right: ["KeyD"],
  left: ["KeyA"],
};

const keys = DIR_KEYS[dir] ?? ["KeyW"];

const { open, close } = await servePages();
let page;
try {
  page = await open("scripts/arena.html");
  for (let i = 0; !(await page.evaluate("Boolean(window.arena && window.arena.fight)")); i++) {
    if (i === 600) throw new Error("The arena did not open within a minute");
    await new Promise((r) => setTimeout(r, 100));
  }

  for (const viewName of views) {
    const dataUrl = await page.evaluate(`(async () => {
      const a = window.arena;
      a.begin(false);
      // Clear blocks so they don't obstruct the camera
      a.fight.blocks.length = 0;
      a.held.clear();
      a.look(0, 0.04);
      // Stabilize in running/standing pose for 0.15s
      for (const k of ${JSON.stringify(keys)}) a.held.add(k);
      for (let i = 0; i < 10; i++) a.frame(1 / 60);

      // Hide veil just in case
      const veil = document.querySelector('[data-part="veil"]');
      if (veil) veil.hidden = true;

      // Trigger dodge via keyboard event (Space)
      window.dispatchEvent(new KeyboardEvent("keydown", { code: "Space" }));
      a.frame(1 / 60);
      window.dispatchEvent(new KeyboardEvent("keyup", { code: "Space" }));

      const wide = 360, high = 270;
      const cols = Math.min(${steps}, 4);
      const rows = Math.ceil(${steps} / cols);
      const sheet = document.createElement("canvas");
      sheet.width = wide * cols;
      sheet.height = high * rows;
      const ctx = sheet.getContext("2d");
      ctx.fillStyle = "#111";
      ctx.fillRect(0, 0, sheet.width, sheet.height);

      const canvas = document.querySelector("canvas");
      const totalFrames = Math.round(${total} * 60);
      const captures = new Set();
      for (let s = 0; s < ${steps}; s++) {
        captures.add(Math.round((s * totalFrames) / Math.max(1, ${steps} - 1)));
      }
      const metrics = [];
      let slot = 0;
      const record = (f) => {
        const h = a.fight.hero;
        // Fixed tracking camera relative to hero's current drawn position
        const target = [h.x, 0.82, h.z];
        let eye;
        if (${JSON.stringify(viewName)} === "side") eye = [h.x - 3.6, 1.05, h.z + 0.15];
        else if (${JSON.stringify(viewName)} === "behind") eye = [h.x + 0.35, 1.45, h.z - 3.5];
        else eye = [h.x - 2.6, 1.55, h.z + 2.4]; // front-right three-quarter
        a.watch({ eye, at: target, fov: 46 });
        a.frame(0);
        const col = slot % cols;
        const row = Math.floor(slot / cols);
        ctx.drawImage(canvas, col * wide, row * high, wide, high);
        ctx.fillStyle = "rgba(0,0,0,0.6)";
        ctx.fillRect(col * wide + 4, row * high + 4, 210, 24);
        ctx.font = "bold 14px monospace";
        ctx.fillStyle = "#ffd75e";
        const t = (f / 60).toFixed(2);
        const ds = h.dodging === null ? "post" : "d=" + h.dodging.toFixed(2);
        ctx.fillText("t=" + t + "s " + ds + " v=" + Math.hypot(h.vx, h.vz).toFixed(1), col * wide + 10, row * high + 21);
        slot++;
        metrics.push({ frame: f, t: Number(t), dodging: h.dodging, x: Number(h.x.toFixed(2)), z: Number(h.z.toFixed(2)) });
      };

      // Record frame 0 (dodge start)
      record(0);
      for (let f = 1; f <= totalFrames; f++) {
        // Keep arena alive by preventing respawn clutter
        a.fight.blocks.length = 0;
        a.frame(1 / 60);
        if (captures.has(f) && slot < ${steps}) record(f);
      }
      return { url: sheet.toDataURL("image/png"), metrics };
    })()`);

    const outFile = `${prefix}-${dir}-${viewName}.png`;
    writeFileSync(outFile, bytesOf(dataUrl.url));
    console.log("saved", outFile, "frames:", dataUrl.metrics.length);
  }
} finally {
  await page?.close();
  await close();
}
