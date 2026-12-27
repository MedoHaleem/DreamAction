/**
 * Captures a 6-panel visual review sheet + metrics JSON (`check.json`) for the Stage 3 Boss Arena
 * ("The Flooded Shaft-Well / Sleepless Sanctum") for /model-3d 3-pass visual polish & critic sign-off.
 *
 * Usage:
 *   node scripts/nightwatch-arena-views.mjs <out-dir>
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { bytesOf, servePages } from "./lib/arena-page.mjs";

const outDir = process.argv[2];
if (!outDir) {
  console.error("Usage: node scripts/nightwatch-arena-views.mjs <out-dir>");
  process.exit(1);
}
mkdirSync(outDir, { recursive: true });

const SHOTS = [
  { id: "1-hero-pov", label: "1. Hero POV & Moon Framing", eye: [1.35, 1.55, -13.2], at: [0.0, 3.95, 4.2], fov: 58, chars: true },
  { id: "2-shaft-moon", label: "2. Shaft-Well & Full Moon", eye: [-2.8, 1.15, -7.8], at: [0.5, 9.6, 6.2], fov: 66, chars: true },
  { id: "3-boss-plinth", label: "3. Boss Watch-Dial Plinth & Water", eye: [4.6, 1.35, -1.6], at: [0.0, 1.35, 4.2], fov: 48, chars: true },
  { id: "4-jetty-closeup", label: "4. Broken Cobblestone Jetty & Hero", eye: [-3.8, 1.55, -7.2], at: [0.0, 0.85, -10.3], fov: 46, chars: true },
  { id: "5-gallery-closeup", label: "5. Brick Pier, Balconies & Sconce", eye: [2.2, 5.4, 1.0], at: [10.8, 6.6, 9.8], fov: 52, chars: false },
  { id: "6-aerial-overview", label: "6. High Octagonal Overview", eye: [-8.5, 12.2, -9.8], at: [0.4, 1.6, 2.2], fov: 58, chars: true },
];

const { open, close } = await servePages();
let page;
try {
  page = await open("scripts/nightwatch-arena-preview.html");
  for (let i = 0; !(await page.evaluate("Boolean(window.arenaPreview && window.arenaPreview.ready)")); i++) {
    if (i === 600) throw new Error(`Arena preview did not load. ${page.errors?.join("\n") ?? ""}`);
    await new Promise((r) => setTimeout(r, 100));
  }

  const metrics = await page.evaluate("window.arenaPreview.metrics()");
  const W = 640;
  const H = 420;
  const cols = 3;
  const rows = 2;

  await page.evaluate(`(() => {
    const c = window.__sheet = document.createElement("canvas");
    c.width = ${W * cols};
    c.height = ${H * rows};
    window.__ctx = c.getContext("2d");
    window.__ctx.fillStyle = "#060b16";
    window.__ctx.fillRect(0, 0, c.width, c.height);
  })()`);

  for (let i = 0; i < SHOTS.length; i++) {
    const s = SHOTS[i];
    const dataUrl = await page.evaluate(
      `window.arenaPreview.shoot(${JSON.stringify(s.eye)}, ${JSON.stringify(s.at)}, ${s.fov}, ${W}, ${H}, 2.4, ${s.chars})`,
    );
    writeFileSync(path.join(outDir, `${s.id}.png`), bytesOf(dataUrl));

    const gx = (i % cols) * W;
    const gy = Math.floor(i / cols) * H;
    await page.evaluate(`(async () => {
      const img = new Image();
      img.src = ${JSON.stringify(dataUrl)};
      await img.decode();
      const g = window.__ctx;
      g.drawImage(img, ${gx}, ${gy}, ${W}, ${H});
      g.fillStyle = "rgba(6, 10, 20, 0.72)";
      g.fillRect(${gx + 8}, ${gy + 8}, 310, 28);
      g.font = "bold 15px system-ui, sans-serif";
      g.fillStyle = "#ffe8b0";
      g.fillText(${JSON.stringify(s.label)}, ${gx + 16}, ${gy + 27});
    })()`);
  }

  const sheetUrl = await page.evaluate(`window.__sheet.toDataURL("image/png")`);
  writeFileSync(path.join(outDir, "arena-sheet.png"), bytesOf(sheetUrl));
  writeFileSync(path.join(outDir, "check.json"), JSON.stringify(metrics, null, 2));

  console.log(`Arena capture complete -> ${path.join(outDir, "arena-sheet.png")}`);
  console.log(`Triangles: ${metrics.triangles}, Lamps: ${metrics.lamps}, Halos: ${metrics.halos}`);
  if (page.errors?.length) throw new Error(page.errors.join("\n"));
} finally {
  await page?.close();
  await close();
}
