/**
 * Films Stage 3's boss intro cutscene ("The Night Watch") at 30 fps 1280x720 H.264 WITH synchronized
 * `meet-nightwatch.mp3` audio AND compiles a 16-frame 4x4 visual audit contact sheet (`cutscene-sheet.jpg`).
 *
 * Usage:
 *   node scripts/nightwatch-cutscene-film.mjs <sheet.jpg> [--video=<out.mp4>] [--steps=16] [--width=480]
 */
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { parseArgs } from "node:util";
import { bytesOf, servePages } from "./lib/arena-page.mjs";

const { positionals: [sheetFile], values } = parseArgs({
  allowPositionals: true,
  options: {
    video: { type: "string" },
    steps: { type: "string", default: "16" },
    across: { type: "string", default: "4" },
    width: { type: "string", default: "480" },
  },
});

if (!sheetFile) {
  console.error("Usage: node scripts/nightwatch-cutscene-film.mjs <sheet.jpg> [--video=<out.mp4>]");
  process.exit(1);
}

const width = Number(values.width);
const high = Math.round((width * 9) / 16);
const steps = Number(values.steps);
const across = Number(values.across);

mkdirSync(path.dirname(path.resolve(sheetFile)), { recursive: true });
if (values.video) mkdirSync(path.dirname(path.resolve(values.video)), { recursive: true });

const framesDir = values.video ? mkdtempSync(path.join(tmpdir(), "nightwatch-cutscene-")) : null;
const { open, close } = await servePages();
let page;

try {
  page = await open("scripts/nightwatch-cutscene.html?film=1");
  // Set crisp 1280x720 16:9 viewport so full-page screenshots match 720p widescreen letterbox directly!
  await page.send("Emulation.setDeviceMetricsOverride", {
    width: 1280,
    height: 720,
    deviceScaleFactor: 1,
    mobile: false,
  });

  for (let i = 0; !(await page.evaluate("Boolean(window.cutscene && window.cutscene.ready)")); i++) {
    if (i === 600) throw new Error(`Cutscene page failed to load. ${page.errors?.join("\n") ?? ""}`);
    await new Promise((r) => setTimeout(r, 100));
  }

  const lasts = await page.evaluate("window.cutscene.lasts");
  const totalSec = lasts + 0.4;
  // 16 iconic storyboard timestamps covering every beat (shutter blasts, mirror water, stir, gasp, ignite, snap, 3 hitches, roar, title card, seamless return!)
  const keyTimes =
    steps === 16
      ? [0.4, 1.55, 2.25, 3.45, 4.45, 5.85, 6.95, 7.45, 7.88, 8.65, 9.55, 10.75, 11.65, 12.45, 13.45, 15.25]
      : Array.from({ length: steps }, (_, i) => (totalSec * i) / Math.max(1, steps - 1));

  await page.evaluate(`(() => {
    window.cutscene.setSize(1280, 720);
    window.cutscene.reset();
    const c = window.__sheet = document.createElement("canvas");
    c.width = ${width * across};
    c.height = ${high * Math.ceil(keyTimes.length / across)};
    window.__g = c.getContext("2d");
    window.__jumps = [];
    window.__last = null;
    window.__ms = [];
    window.__step60 = () => {
      const t0 = performance.now();
      const { t, shot } = window.cutscene.step(1 / 60);
      window.__ms.push(performance.now() - t0);
      const d = shot.at.map((v, i) => v - shot.eye[i]);
      const l = Math.hypot(...d) || 1;
      const way = d.map((v) => v / l);
      if (window.__last) {
        const far = Math.hypot(...shot.eye.map((v, i) => v - window.__last.eye[i]));
        const turn = Math.acos(Math.min(1, way.reduce((q, v, i) => q + v * window.__last.way[i], 0))) * 57.3;
        if (far > 0.6 || turn > 7) window.__jumps.push(t.toFixed(2));
      }
      window.__last = { eye: shot.eye, way };
      return t;
    };
  })()`);

  const captureJpg = async () =>
    (await page.send("Page.captureScreenshot", { format: "jpeg", quality: 90 })).data;

  const stampPanel = async (idx, b64, stampT) => {
    const x = (idx % across) * width;
    const y = Math.floor(idx / across) * high;
    const dataUrl = `data:image/jpeg;base64,${b64}`;
    await page.evaluate(`(async () => {
      const img = new Image();
      img.src = ${JSON.stringify(dataUrl)};
      await img.decode();
      const g = window.__g;
      g.drawImage(img, 0, 0, img.width, img.height, ${x}, ${y}, ${width}, ${high});
      g.fillStyle = "rgba(5, 8, 18, 0.72)";
      g.fillRect(${x + 6}, ${y + 6}, 86, 24);
      g.font = "bold 14px system-ui, sans-serif";
      g.fillStyle = "#ffe8b4";
      g.fillText("${stampT.toFixed(2)} s", ${x + 12}, ${y + 23});
    })()`);
  };

  if (framesDir) {
    const totalFrames = Math.round(totalSec * 30);
    let nextKey = 0;
    for (let f = 0; f <= totalFrames; f++) {
      if (f > 0) await page.evaluate("(() => { window.__step60(); window.__step60(); })()");
      const b64 = await captureJpg();
      writeFileSync(path.join(framesDir, `${String(f).padStart(5, "0")}.jpg`), Buffer.from(b64, "base64"));
      const curT = f / 30;
      while (nextKey < keyTimes.length && curT + 1e-4 >= keyTimes[nextKey]) {
        await stampPanel(nextKey, b64, keyTimes[nextKey]);
        nextKey++;
      }
    }

    const scoreName = await page.evaluate("window.cutscene.score ?? ''");
    const scorePath = path.join("scripts/arena/sound/effects", `${scoreName}.mp3`);
    const audioArgs = scoreName && existsSync(scorePath) ? ["-i", scorePath] : [];
    const ff = spawnSync(
      "ffmpeg",
      [
        "-v", "error", "-y",
        "-framerate", "30",
        "-i", path.join(framesDir, "%05d.jpg"),
        ...audioArgs,
        "-vf", "scale=1280:720",
        "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "20", "-movflags", "+faststart",
        ...(audioArgs.length ? ["-c:a", "aac", "-b:a", "192k", "-shortest"] : []),
        values.video,
      ],
      { encoding: "utf8" },
    );
    if (ff.status !== 0) throw new Error(`ffmpeg failed: ${ff.stderr}`);
  } else {
    let curT = 0;
    for (let i = 0; i < keyTimes.length; i++) {
      const targetT = keyTimes[i];
      curT = await page.evaluate(`(() => { let t = ${curT}; while (t < ${targetT} - 1e-5) t = window.__step60(); return t; })()`);
      const b64 = await captureJpg();
      await stampPanel(i, b64, targetT);
    }
  }

  const report = await page.evaluate(`({
    sheet: window.__sheet.toDataURL("image/jpeg", 0.92),
    jumps: window.__jumps,
    vfx: window.cutscene.vfxStats(),
    meanMs: window.__ms.length ? window.__ms.reduce((a, b) => a + b, 0) / window.__ms.length : 0,
    maxMs: window.__ms.length ? Math.max(...window.__ms) : 0,
  })`);

  writeFileSync(sheetFile, bytesOf(report.sheet));
  console.log(`Cutscene sheet -> ${sheetFile}`);
  if (values.video) console.log(`Cutscene video -> ${values.video}`);
  console.log(`Duration: ${lasts.toFixed(2)}s | Mean frame: ${report.meanMs.toFixed(1)}ms (max ${report.maxMs.toFixed(1)}ms)`);
  console.log(`Camera jumps at: ${report.jumps.join(", ") || "none"}`);
  console.log(`QuarksStage stats: systems=${report.vfx.systems}, batches=${report.vfx.batches}, liveParticles=${report.vfx.particles}`);
  if (page.errors?.length) throw new Error(page.errors.join("\n"));
} finally {
  if (framesDir) rmSync(framesDir, { recursive: true, force: true });
  await page?.close();
  await close();
}
