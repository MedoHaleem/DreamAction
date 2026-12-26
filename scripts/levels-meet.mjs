/**
 * Films the scene in which he meets the boss of a level, in the level itself, and lays the pictures out as one sheet.
 *
 *   node scripts/levels-meet.mjs <file.jpg> <train|street|pharmacy|rooftops|stairwell|bridge|opera|shuttered> [--from=0 --to=<its end + 1>] [--steps=16] [--across=4] [--width=480]
 *        --page          the whole page, with bars, flashes and the name: slower.
 *        --second        the scene of the boss's second form, where the level has one.
 *        --at=1.2,3.4    pictures of exactly these seconds instead.
 *        --eye=x,y,z --look=x,y,z --fov=45    a camera of your own instead of the scene's.
 *        --video=<file.mp4>   films all of it as well, 30 pictures a second, with its music when there is one. Takes a minute.
 *
 * It prints where the camera jumps between two pictures, and how long the slowest pictures took to prepare. Errors of the page end the script. Needs Chrome or Edge, and ffmpeg for a video.
 */
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { parseArgs } from "node:util";
import { bytesOf, servePages } from "./lib/arena-page.mjs";

const { positionals: [file, level], values } = parseArgs({
  allowPositionals: true,
  options: {
    from: { type: "string", default: "0" }, to: { type: "string" }, steps: { type: "string", default: "16" }, across: { type: "string", default: "4" }, width: { type: "string", default: "480" }, at: { type: "string" },
    page: { type: "boolean", default: false }, second: { type: "boolean", default: false }, eye: { type: "string" }, look: { type: "string" }, fov: { type: "string", default: "45" }, video: { type: "string" },
  },
});
if (!file || !level) {
  console.error("Usage: node scripts/levels-meet.mjs <file.jpg> <level> [options]; see the top of this file");
  process.exit(1);
}
const list = (text) => text.split(",").map(Number);
const [width, high] = [Number(values.width), Math.round((Number(values.width) * 9) / 16)];
mkdirSync(path.dirname(path.resolve(file)), { recursive: true });
const { open, close } = await servePages();
let page;
const frames = values.video ? mkdtempSync(path.join(tmpdir(), "levels-meet-")) : null;
try {
  page = await open(`scripts/levels.html?level=${level}`);
  for (let i = 0; !(await page.evaluate("Boolean(window.levels && window.levels.ready)")); i++) {
    if (i === 900) throw new Error(`The level did not open within a minute and a half. ${page.errors?.join("\n") ?? ""}`);
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  const size = values.page ? null : [Math.max(960, width * 2), Math.max(540, high * 2)];
  const lasts = await page.evaluate(`(() => {
    const L = levels; L.auto("good"); L.film(${size ?? "innerWidth, innerHeight"}); document.querySelector('[data-part="veil"]').hidden = true; L.meet(${values.second ? '"second"' : ""});
    const m = window.meetFilm = { ms: [], jumps: [], last: null, done: 0, t: 0 };
    m.step = () => {
      const a = performance.now(); L.frame(1 / 60); m.ms.push(performance.now() - a); m.t += 1 / 60;
      const t = L.w.meet?.t; if (t === undefined) return;
      const s = L.lens(), d = s.at.map((v, i) => v - s.eye[i]), l = Math.hypot(...d), way = d.map((v) => v / l);
      if (m.last) { const far = Math.hypot(...s.eye.map((v, i) => v - m.last.eye[i])), turn = Math.acos(Math.min(1, way.reduce((q, v, i) => q + v * m.last.way[i], 0))) * 57.3; if (far > 1.2 || turn > 9) m.jumps.push(t.toFixed(2)); }
      m.last = { eye: s.eye, way };
    };
    for (let i = 0; !L.w.meet && i < 600; i++) L.frame(1 / 60, false);
    if (!L.w.meet) throw new Error("The scene did not begin");
    m.ms.length = 0;
    ${values.eye ? `L.watch({ eye: [${list(values.eye)}], at: [${list(values.look ?? "0,1,0")}], fov: ${Number(values.fov)} });` : ""}
    return L.w.meet.plan.lasts; })()`);
  const [from, to, steps] = [Number(values.from), Number(values.to ?? lasts + 1), Number(values.steps)];
  const wanted = values.at ? list(values.at) : Array.from({ length: steps }, (_, i) => from + ((to - from) * i) / Math.max(1, steps - 1));
  const across = Math.min(Number(values.across), wanted.length);
  await page.evaluate(`(() => { const c = meetFilm.sheet = document.createElement("canvas"); c.width = ${width * across}; c.height = ${high * Math.ceil(wanted.length / across)}; meetFilm.g = c.getContext("2d"); })()`);
  const shoot = async () => values.page || values.video ? `data:image/jpeg;base64,${(await page.send("Page.captureScreenshot", { format: "jpeg", quality: 88 })).data}` : null;
  const put = async (i, picture, t) => page.evaluate(`(async () => { const x = ${(i % across) * width}, y = ${Math.floor(i / across) * high}, g = meetFilm.g; let c = document.querySelector("#level canvas");
    ${picture ? `c = new Image(); c.src = ${JSON.stringify(picture)}; await c.decode();` : "levels.frame(0);"}
    const s = Math.min(c.width / 16, c.height / 9); g.drawImage(c, (c.width - s * 16) / 2, (c.height - s * 9) / 2, s * 16, s * 9, x, y, ${width}, ${high});
    g.font = "bold 15px sans-serif"; g.fillStyle = "#fff"; g.strokeStyle = "#000"; g.lineWidth = 3; g.strokeText("${t.toFixed(2)} s", x + 8, y + 20); g.fillText("${t.toFixed(2)} s", x + 8, y + 20); })()`);
  if (frames) {
    const count = Math.round(to * 30);
    let next = 0;
    for (let i = 0; i <= count; i++) {
      await page.evaluate("(() => { meetFilm.step(); meetFilm.step(); })()");
      const picture = await shoot();
      writeFileSync(path.join(frames, `${String(i).padStart(5, "0")}.jpg`), Buffer.from(picture.split(",")[1], "base64"));
      while (next < wanted.length && (i + 1) / 30 >= wanted[next]) await put(next, picture, wanted[next++]);
    }
    const score = `scripts/arena/sound/effects/${await page.evaluate("levels.score() ?? ''")}.mp3`;
    const music = score.endsWith("/.mp3") || !existsSync(score) ? [] : ["-i", score];
    const made = spawnSync("ffmpeg", ["-v", "error", "-y", "-framerate", "30", "-i", path.join(frames, "%05d.jpg"), ...music, "-vf", "scale=1280:-2", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "22", ...(music.length ? ["-c:a", "aac", "-shortest"] : []), values.video], { encoding: "utf8" });
    if (made.status !== 0) throw new Error(made.stderr);
  } else {
    for (const [i, t] of wanted.entries()) {
      await page.evaluate(`(() => { while (meetFilm.t < ${t} - 1e-6) meetFilm.step(); if (!meetFilm.ms.length) meetFilm.step(); })()`);
      await put(i, await shoot(), t);
    }
  }
  const { picture, slow, mean, jumps } = await page.evaluate(`({ picture: meetFilm.sheet.toDataURL("image/jpeg", 0.9), jumps: meetFilm.jumps, slow: [...meetFilm.ms].sort((a, b) => b - a).slice(0, 3), mean: meetFilm.ms.reduce((a, b) => a + b, 0) / meetFilm.ms.length })`);
  writeFileSync(file, bytesOf(picture));
  console.log(`${file}: the scene lasts ${lasts} s. A picture took ${mean.toFixed(1)} ms to prepare, the slowest ${slow.map((v) => v.toFixed(0)).join(", ")}. The camera jumps at ${jumps.join(", ") || "no moment"}.`);
  if (page.errors?.length) throw new Error(page.errors.join("\n"));
} finally {
  if (frames) rmSync(frames, { recursive: true, force: true });
  await page?.close();
  await close();
}
