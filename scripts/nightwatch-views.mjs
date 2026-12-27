/**
 * Photographs one Night Watch part (head|torso|canopy|arms|legs|weapons) or full assembly (nightwatch|nightwatch-body),
 * OR captures multi-frame animated motion contact sheets (`--mode=sheet`).
 *
 * Usage:
 *   node scripts/nightwatch-views.mjs <folder> <who>
 *   node scripts/nightwatch-views.mjs <folder> nightwatch --mode=sheet --acts=bedSweep,bedSlam --steps=8 --angles=front,side
 *
 * Uses a lightweight lockfile so parallel worker agents serialize headless Chrome WebGL captures cleanly.
 */
import { closeSync, mkdirSync, openSync, statSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { parseArgs } from "node:util";
import { bytesOf, servePages } from "./lib/arena-page.mjs";

const { positionals: [folder, who = "nightwatch"], values } = parseArgs({
  allowPositionals: true,
  options: {
    mode: { type: "string", default: "still" },
    views: { type: "string", default: "front,side,back,three-quarter" },
    act: { type: "string", default: "" },
    acts: { type: "string", default: "" },
    angles: { type: "string", default: "front,side" },
    steps: { type: "string", default: "8" },
    zoom: { type: "string", default: "0.88" },
    t: { type: "string", default: "0" },
    flatSize: { type: "string", default: "1024" },
    flatWide: { type: "string", default: "" },
    bg: { type: "string", default: "" },
    pad: { type: "string", default: "1.18" },
    yShift: { type: "string", default: "0" },
    flatOnly: { type: "boolean", default: false },
  },
});

if (!folder) {
  console.error("Usage: node scripts/nightwatch-views.mjs <folder> <who> [--mode=still|sheet] [--acts=...] [--angles=front,side,three-quarter]");
  process.exit(1);
}

const ANGLE_MAP = {
  front: { label: "Front", turn: 0, lift: 0.08 },
  side: { label: "Side (Left)", turn: 1.57, lift: 0.08 },
  "three-quarter": { label: "3/4 Front", turn: 0.58, lift: 0.14 },
  back: { label: "Back", turn: 3.14, lift: 0.10 },
};

const lockPath = path.join(tmpdir(), "dreamaction-nightwatch-views.lock");
async function withLock(fn) {
  let fd = null;
  for (let attempt = 0; attempt < 240; attempt++) {
    try {
      fd = openSync(lockPath, "wx");
      writeFileSync(fd, `${process.pid}\n`);
      break;
    } catch {
      try {
        if (Date.now() - statSync(lockPath).mtimeMs > 180_000) unlinkSync(lockPath);
      } catch { /* ignore */ }
      await new Promise((r) => setTimeout(r, 500));
    }
  }
  if (fd === null) throw new Error("Timed out waiting for nightwatch-views lock");
  try {
    return await fn();
  } finally {
    try { closeSync(fd); } catch { /* ignore */ }
    try { unlinkSync(lockPath); } catch { /* ignore */ }
  }
}

mkdirSync(folder, { recursive: true });

await withLock(async () => {
  const { open, close } = await servePages();
  let page;
  try {
    page = await open(`scripts/nightwatch-workshop.html?who=${encodeURIComponent(who)}`);
    const call = (name, ...args) => page.evaluate(`window.workshop.${name}(${args.map((a) => JSON.stringify(a)).join(",")})`);
    for (let i = 0; !(await page.evaluate("Boolean(window.workshop && window.workshop.ready)")); i++) {
      if (i === 600) throw new Error("Nightwatch workshop did not open within a minute");
      await new Promise((r) => setTimeout(r, 100));
    }

    if (values.mode === "sheet") {
      const allActs = await call("acts");
      const targetActs = values.acts ? values.acts.split(",") : Object.keys(allActs).filter((k) => k !== "rest");
      const targetAngles = values.angles.split(",");
      const steps = Number(values.steps);
      const zoom = Number(values.zoom);
      for (const actName of targetActs) {
        const meta = allActs[actName];
        if (!meta) throw new Error(`Unknown act ${actName}; valid: ${Object.keys(allActs).join(", ")}`);
        const { seconds, loops } = meta;
        for (const angleKey of targetAngles) {
          const cam = ANGLE_MAP[angleKey];
          if (!cam) throw new Error(`Unknown angle ${angleKey}`);
          const dataUrl = await page.evaluate(`(async () => {
            const n = ${steps}, cols = 4, rows = Math.ceil(n / cols), cell = 420;
            const c = document.createElement("canvas");
            c.width = cols * cell; c.height = rows * cell;
            const g = c.getContext("2d");
            g.fillStyle = "#0a1030"; g.fillRect(0, 0, c.width, c.height);
            for (let i = 0; i < n; i++) {
              const frac = ${loops ? "i / n" : "i / Math.max(1, n - 1)"};
              const t = ${seconds} * frac;
              const img = new Image();
              img.src = window.workshop.paint(${JSON.stringify(actName)}, t, { turn: ${cam.turn}, lift: ${cam.lift}, zoom: ${zoom}, width: cell, height: cell });
              await img.decode();
              const x = (i % cols) * cell, y = Math.floor(i / cols) * cell;
              g.drawImage(img, x, y, cell, cell);
              g.fillStyle = "rgba(10,16,48,0.74)"; g.fillRect(x + 8, y + 8, 225, 28);
              g.font = "bold 15px sans-serif"; g.fillStyle = "#ffd36a";
              g.fillText(${JSON.stringify(actName + " · " + cam.label)} + " " + t.toFixed(2) + "s", x + 14, y + 27);
            }
            return c.toDataURL("image/png");
          })()`);
          writeFileSync(path.join(folder, `${actName}-${angleKey}.png`), bytesOf(dataUrl));
        }
      }
      const check = await call("check");
      writeFileSync(path.join(folder, "check.json"), JSON.stringify(check, null, 2) + "\n");
      console.log(JSON.stringify(check, null, 2));
      return;
    }

    const flatSize = Number(values.flatSize);
    const flatWide = values.flatWide ? Number(values.flatWide) : flatSize;
    const pad = Number(values.pad);
    const yShift = Number(values.yShift);
    for (const view of values.views.split(",")) {
      const { picture } = await call("flat", view, values.act, Number(values.t), flatSize, flatWide, values.bg, pad, yShift);
      writeFileSync(path.join(folder, `${view}.png`), bytesOf(picture));
    }
    if (values.flatOnly) return;

    const sheetDataUrl = await page.evaluate(`(async () => {
      const shots = [
        { label: "Front", turn: 0, lift: 0.08, zoom: 1.05 },
        { label: "3/4 Front-Left", turn: 0.62, lift: 0.14, zoom: 1.05 },
        { label: "Left Side", turn: 1.57, lift: 0.08, zoom: 1.05 },
        { label: "Back", turn: 3.14, lift: 0.10, zoom: 1.05 },
        { label: "3/4 Front-Right", turn: -0.62, lift: 0.14, zoom: 1.05 },
        { label: "Close-Up", turn: 0.35, lift: 0.18, zoom: 1.65 },
      ];
      const cell = 512, cols = 3, rows = 2;
      const c = document.createElement("canvas");
      c.width = cell * cols; c.height = cell * rows;
      const g = c.getContext("2d");
      g.fillStyle = "#0a1030"; g.fillRect(0, 0, c.width, c.height);
      for (let i = 0; i < shots.length; i++) {
        const s = shots[i];
        const img = new Image();
        img.src = window.workshop.paint("rest", 0, { turn: s.turn, lift: s.lift, zoom: s.zoom, width: cell, height: cell });
        await img.decode();
        const x = (i % cols) * cell, y = Math.floor(i / cols) * cell;
        g.drawImage(img, x, y, cell, cell);
        g.fillStyle = "rgba(10,16,48,0.68)"; g.fillRect(x + 8, y + 8, 170, 28);
        g.font = "bold 16px sans-serif"; g.fillStyle = "#ffd36a";
        g.fillText(s.label, x + 16, y + 27);
      }
      return c.toDataURL("image/png");
    })()`);
    writeFileSync(path.join(folder, "painted-sheet.png"), bytesOf(sheetDataUrl));

    if (who === "nightwatch" || who === "nightwatch-body") {
      const seamsDataUrl = await page.evaluate(`(async () => {
        const shots = [
          { label: "Head + Yoke Seam", turn: 0.35, lift: 0.08, zoom: 2.8, aimY: 3.72 },
          { label: "Ribs + Lantern + Locks", turn: 0.25, lift: 0.06, zoom: 2.5, aimY: 3.05 },
          { label: "Back Canopy + Spine", turn: 2.75, lift: 0.12, zoom: 2.1, aimY: 3.55 },
          { label: "Pelvis + Hip Sockets", turn: 0.45, lift: 0.02, zoom: 2.8, aimY: 2.02 },
          { label: "Arms + Hands + Chains", turn: 0.52, lift: 0.04, zoom: 1.9, aimY: 1.75 },
          { label: "Knees + Feet Ground", turn: 0.42, lift: 0.06, zoom: 2.4, aimY: 0.72 },
        ];
        const cell = 512, cols = 3, rows = 2;
        const c = document.createElement("canvas");
        c.width = cell * cols; c.height = cell * rows;
        const g = c.getContext("2d");
        g.fillStyle = "#0a1030"; g.fillRect(0, 0, c.width, c.height);
        for (let i = 0; i < shots.length; i++) {
          const s = shots[i];
          const img = new Image();
          img.src = window.workshop.paint("rest", 0, { turn: s.turn, lift: s.lift, zoom: s.zoom, aimY: s.aimY, width: cell, height: cell });
          await img.decode();
          const x = (i % cols) * cell, y = Math.floor(i / cols) * cell;
          g.drawImage(img, x, y, cell, cell);
          g.fillStyle = "rgba(10,16,48,0.72)"; g.fillRect(x + 8, y + 8, 235, 28);
          g.font = "bold 16px sans-serif"; g.fillStyle = "#ffd36a";
          g.fillText(s.label, x + 16, y + 27);
        }
        return c.toDataURL("image/png");
      })()`);
      writeFileSync(path.join(folder, "seams-sheet.png"), bytesOf(seamsDataUrl));
    }

    const check = await call("check");
    writeFileSync(path.join(folder, "check.json"), JSON.stringify(check, null, 2) + "\n");
    console.log(JSON.stringify(check, null, 2));
  } finally {
    await page?.close();
    await close();
  }
});
