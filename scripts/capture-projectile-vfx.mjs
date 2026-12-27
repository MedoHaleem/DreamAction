/**
 * Headless Chrome/Edge WebGL2 3D visual capture & BEFORE/AFTER comparison harness
 * for the `three.quarks` AAA projectile overhaul.
 *
 * Usage:
 *   Capture mode:
 *     node scripts/capture-projectile-vfx.mjs <out-dir> --tag=<before|after>
 *
 *   Comparison stitcher mode:
 *     node scripts/capture-projectile-vfx.mjs --compare <before-dir> <after-dir> <out-dir>
 *
 * Outputs in capture mode (all lossless PNG):
 *   - weapons-base-<tag>.png       (3x2 contact sheet, 640x420 tiles = 1920x840)
 *   - weapons-upgraded-<tag>.png   (3x2 contact sheet, 640x420 tiles = 1920x840)
 *   - enemy-projectiles-<tag>.png  (2x2 contact sheet, 640x420 tiles = 1280x840)
 *   - hero-action-<tag>.png        (full-window 1280x720 Starry Night combat tableau)
 *
 * Outputs in compare mode (labeled lossless PNGs):
 *   - compare-weapons-base.png
 *   - compare-weapons-upgraded.png
 *   - compare-enemy-projectiles.png
 *   - compare-hero-action.png
 */
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { parseArgs } from "node:util";
import { servePages } from "./lib/town-page.mjs";

const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: {
    tag: { type: "string", default: "before" },
    compare: { type: "boolean", default: false },
  },
});

function usageAndExit(msg) {
  if (msg) console.error(msg);
  console.error(
    "Usage:\n" +
      "  node scripts/capture-projectile-vfx.mjs <out-dir> --tag=<before|after>\n" +
      "  node scripts/capture-projectile-vfx.mjs --compare <before-dir> <after-dir> <out-dir>",
  );
  process.exit(1);
}

const VIRTUAL_CAPTURE_PAGE = "/__projectile-vfx-studio.html";
const VIRTUAL_COMPARE_PAGE = "/__projectile-vfx-compare.html";

function readRequestBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on("data", (chunk) => chunks.push(chunk));
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}

function buildCaptureHtml(tag) {
  const safeTag = JSON.stringify(tag);
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>Projectile VFX Studio (${tag})</title>
    <style>html,body{margin:0;height:100%;overflow:hidden;background:#080d24;}canvas{display:block;}</style>
  </head>
  <body>
    <script type="module">
      import { createView } from "/src/ui/campaign/town/view.ts";
      import { hex } from "/src/ui/campaign/town/mesh.ts";
      import { RING } from "/src/arena/kinds.ts";
      import { ATTACKS } from "/src/arena/marionette-acts.ts";
      import { arenaFloor } from "/scripts/arena/floor.ts";
      import { createBoxes } from "/scripts/arena/boxes.ts";
      import { createGunman } from "/scripts/arena/gunman.ts";
      import { createShotEffects } from "/scripts/arena/shots.ts";
      import { createQuarksStage } from "/scripts/arena/vfx/pool.ts";
      import { createCombatVfx } from "/scripts/arena/vfx/combat.ts";
      import { CREATURES } from "/scripts/arena/creatures/index.ts";
      import { createHerd } from "/scripts/arena/creatures/herd.ts";
      import { leftPalm } from "/scripts/arena/creatures/marionette.ts";
      import { createBossEffects } from "/scripts/arena/marionette/effects.ts";
      import { acrossFloor } from "/scripts/arena/marionette/needles.ts";

      const TAG = ${safeTag};
      const DT = 1 / 60;
      const ALL_OWNED = new Set(["lamplighter", "crescent", "telescope", "nightlight", "toy", "mirror"]);
      const NONE_OWNED = new Set();

      const CYAN = hex("#7ce8ff");

      const view = await createView();
      if (!view) throw new Error("WebGL 2 unavailable");
      view.elsewhere(arenaFloor())(true);

      const boxes = createBoxes(view);
      const gunman = await createGunman(view);
      const vfxStage = createQuarksStage(view.vfx);
      const shots = createShotEffects(1337, view, vfxStage);
      const combatVfx = createCombatVfx(vfxStage);
      const intruders = createHerd(view, CREATURES.intruder, 8);
      const phones = createHerd(view, CREATURES.phone, 4);
      const marionettes = createHerd(view, CREATURES.marionette, 2);
      const bossEffects = createBossEffects(view, document.body);

      await view.warmUp();
      document.body.append(view.canvas);

      function makeHero(overrides = {}) {
        return {
          x: 0, z: 0, y: 0, was: { x: 0, z: 0, y: 0 },
          vx: 0, vz: 0, vy: 0, on: true,
          yaw: 0, pitch: 0.02,
          weapon: "lamplighter",
          drawing: 0,
          reloading: 0,
          cool: 0,
          aiming: false,
          sprinting: false,
          dodging: null,
          step: "left",
          dx: 0, dz: 0,
          diving: null,
          leap: false,
          casting: null,
          health: 100,
          lucidity: 3,
          ...overrides,
        };
      }

      function clearCreatures() {
        intruders.clear(); intruders.show();
        phones.clear(); phones.show();
        marionettes.clear(); marionettes.show();
      }

      function setIntruders(specs = []) {
        intruders.clear();
        specs.forEach((item, i) => {
          const [x, z, flash = 0, heading = Math.PI] = Array.isArray(item) ? item : [item.x, item.z, item.flash ?? 0, item.heading ?? Math.PI];
          intruders.add(
            { x, y: 0, z, heading, scale: 1 },
            { act: "idle", t: 0.4 + i * 0.22, time: 1.5, seed: i + 1, way: 0, speed: { ahead: 0, left: 0 } },
            flash,
          );
        });
        intruders.show();
      }

      function setPhones(specs = []) {
        phones.clear();
        specs.forEach((item, i) => {
          const { x, z, act = "ring", t = 0.08, heading = Math.PI, flash = 0 } = item;
          phones.add(
            { x, y: 0, z, heading, scale: 1 },
            { act, t, time: 1.8, seed: 20 + i, way: 0, speed: { ahead: 0, left: 0 } },
            flash,
          );
        });
        phones.show();
      }

      function resetScene() {
        shots.clear();
        combatVfx.clear();
        vfxStage.clear();
        boxes.clear();
        boxes.show();
        bossEffects.show(null);
        clearCreatures();
      }

      function settleGunman(hero, kick, kickLeft, owned, steps = 16, startT = 1.0) {
        let t = startT;
        for (let i = 0; i < steps; i++) {
          t += DT;
          gunman.show(hero, { x: hero.x, z: hero.z }, kick, t, DT, null, { owned, kickLeft });
        }
        return t;
      }

      /**
       * Steps frames at DT = 1/60 with full shots.show + boxes.show + view.draw
       * on every frame so both Boxes VFX and three.quarks particle/trail emitters advance
       * authentically across real frames, then snaps the canvas into a 2D canvas.
       */
      function stepAndSnap({ width, height, shot, hero, frames, startClock, mR, mL, onFrame, includeShots = true }) {
        view.resize(width, height, 1);
        let clock = startClock;
        for (let f = 0; f < frames; f++) {
          clock += DT;
          boxes.clear();
          if (onFrame) onFrame(f, DT, clock);
          if (includeShots) {
            shots.show(boxes, DT, mR, shot.eye, hero.pitch, hero.yaw, 0, mL);
          }
          combatVfx.update(DT);
          vfxStage.update(DT);
          boxes.show();
          view.draw(shot, clock, 0);
        }
        const snap = document.createElement("canvas");
        snap.width = width;
        snap.height = height;
        snap.getContext("2d").drawImage(view.canvas, 0, 0);
        return { canvas: snap, clock };
      }

      function drawTagPill(g, x, y, text) {
        g.save();
        g.font = 'bold 12px "Segoe UI", system-ui, sans-serif';
        const w = Math.ceil(g.measureText(text).width) + 16;
        g.fillStyle = TAG === "after" ? "rgba(18, 52, 74, 0.88)" : "rgba(56, 26, 26, 0.86)";
        g.fillRect(x - w, y, w, 22);
        g.strokeStyle = TAG === "after" ? "rgba(124, 232, 255, 0.85)" : "rgba(255, 176, 94, 0.78)";
        g.lineWidth = 1.5;
        g.strokeRect(x - w + 0.75, y + 0.75, w - 1.5, 20.5);
        g.fillStyle = TAG === "after" ? "#a8f4ff" : "#ffd8a8";
        g.fillText(text, x - w + 8, y + 15);
        g.restore();
      }

      function composeSheet(tiles, cols, tileW, tileH) {
        const rows = Math.ceil(tiles.length / cols);
        const sheet = document.createElement("canvas");
        sheet.width = cols * tileW;
        sheet.height = rows * tileH;
        const g = sheet.getContext("2d");
        g.fillStyle = "#070b1e";
        g.fillRect(0, 0, sheet.width, sheet.height);
        tiles.forEach(({ canvas, label }, i) => {
          const x = (i % cols) * tileW;
          const y = Math.floor(i / cols) * tileH;
          g.drawImage(canvas, x, y, tileW, tileH);
          g.strokeStyle = "rgba(255, 215, 94, 0.48)";
          g.lineWidth = 2;
          g.strokeRect(x + 1, y + 1, tileW - 2, tileH - 2);

          g.font = 'bold 15px "Segoe UI", system-ui, sans-serif';
          const textW = Math.ceil(g.measureText(label).width);
          const pillW = Math.min(tileW - 110, textW + 22);
          g.fillStyle = "rgba(7, 11, 30, 0.80)";
          g.fillRect(x + 8, y + 8, pillW, 28);
          g.strokeStyle = "rgba(255, 215, 94, 0.55)";
          g.lineWidth = 1;
          g.strokeRect(x + 8.5, y + 8.5, pillW - 1, 27);
          g.fillStyle = "#ffe8a3";
          g.fillText(label, x + 18, y + 27);
          drawTagPill(g, x + tileW - 8, y + 10, TAG.toUpperCase());
        });
        return sheet;
      }

      async function saveCanvas(canvas, filename) {
        const blob = await new Promise((resolve, reject) =>
          canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("toBlob failed for " + filename))), "image/png"),
        );
        const res = await fetch("/__save?name=" + encodeURIComponent(filename), {
          method: "POST",
          headers: { "Content-Type": "image/png" },
          body: blob,
        });
        if (!res.ok) throw new Error("Failed to save " + filename + ": " + res.status);
        return res.json();
      }

      // -----------------------------------------------------------------------
      // Sheet A: weapons-base-<tag>.png (3x2, 640x420 tiles = 1920x840)
      // -----------------------------------------------------------------------
      function captureWeaponsBase() {
        const W = 640, H = 420;
        const tiles = [];

        // 1. Lamplighter (Base)
        resetScene();
        setIntruders([[0.25, 5.8, 0.7]]);
        let hero = makeHero({ weapon: "lamplighter", pitch: 0.02 });
        let t = settleGunman(hero, 0.45, 0, NONE_OWNED, 16, 1.0);
        gunman.act("fire");
        gunman.show(hero, { x: 0, z: 0 }, 0.45, t + DT, DT, null, { owned: NONE_OWNED, kickLeft: 0 });
        let mR = gunman.muzzle();
        shots.fire({ weapon: "lamplighter", from: mR, to: [0.25, 1.32, 5.8], hit: "weak", upgraded: false, hand: "right" });
        tiles.push({
          label: "1. Lamplighter (Base)",
          canvas: stepAndSnap({
            width: W, height: H, hero, frames: 5, startClock: t, mR,
            shot: { eye: [2.45, 2.05, -1.55], at: [0.1, 1.25, 3.0], fov: 48 },
          }).canvas,
        });

        // 2. Crescent (Base — 9-pellet scatter)
        resetScene();
        setIntruders([[-1.45, 5.5, 0.6], [0.25, 5.8, 0.75], [1.65, 5.5, 0.6]]);
        hero = makeHero({ weapon: "crescent", pitch: 0.02 });
        t = settleGunman(hero, 0.55, 0, NONE_OWNED, 16, 2.0);
        gunman.act("fire");
        gunman.show(hero, { x: 0, z: 0 }, 0.55, t + DT, DT, null, { owned: NONE_OWNED, kickLeft: 0 });
        mR = gunman.muzzle();
        const basePellets = [
          { to: [-1.45, 1.35, 5.5], hit: "block", id: 1 },
          { to: [-1.05, 1.15, 5.7], hit: "air", id: null },
          { to: [-0.55, 1.48, 5.8], hit: "air", id: null },
          { to: [-0.15, 1.12, 5.8], hit: "block", id: 2 },
          { to: [0.65, 1.42, 5.7], hit: "air", id: null },
          { to: [1.10, 1.18, 5.6], hit: "air", id: null },
          { to: [1.55, 1.32, 5.5], hit: "weak", id: 3 },
          { to: [1.85, 1.50, 5.6], hit: "block", id: 3 },
        ];
        shots.fire({
          weapon: "crescent", from: mR, to: [0.25, 1.30, 5.8], hit: "weak", upgraded: false,
          more: basePellets,
        });
        tiles.push({
          label: "2. Crescent (Base — 9-Pellet Scatter)",
          canvas: stepAndSnap({
            width: W, height: H, hero, frames: 5, startClock: t, mR,
            shot: { eye: [2.7, 2.3, -1.45], at: [0.1, 1.25, 3.2], fov: 50 },
          }).canvas,
        });

        // 3. Telescope (Base — piercing starlight rail + astrolabe rings)
        resetScene();
        setIntruders([[0.2, 5.2, 0.8], [0.2, 8.4, 0.7]]);
        hero = makeHero({ weapon: "telescope", pitch: 0.01 });
        t = settleGunman(hero, 0.45, 0, NONE_OWNED, 16, 3.0);
        gunman.act("fire");
        gunman.show(hero, { x: 0, z: 0 }, 0.45, t + DT, DT, null, { owned: NONE_OWNED, kickLeft: 0 });
        mR = gunman.muzzle();
        shots.fire({
          weapon: "telescope", from: mR, to: [0.2, 1.30, 16.5], hit: "weak", upgraded: false,
          more: [
            { to: [0.2, 1.30, 5.2], hit: "weak", id: 1 },
            { to: [0.2, 1.30, 8.4], hit: "block", id: 2 },
          ],
        });
        tiles.push({
          label: "3. Telescope (Base — Starlight Rail & Astrolabes)",
          canvas: stepAndSnap({
            width: W, height: H, hero, frames: 4, startClock: t, mR,
            shot: { eye: [3.0, 2.45, -1.65], at: [0.15, 1.25, 4.4], fov: 50 },
          }).canvas,
        });

        // 4. Nightlight (Base — rapid star-projector burst across 3 pastel tints)
        resetScene();
        setIntruders([[-0.45, 5.7, 0.5], [0.55, 5.9, 0.65]]);
        hero = makeHero({ weapon: "nightlight", pitch: 0.02 });
        t = settleGunman(hero, 0.25, 0, NONE_OWNED, 16, 4.0);
        gunman.act("fire");
        gunman.show(hero, { x: 0, z: 0 }, 0.25, t + DT, DT, null, { owned: NONE_OWNED, kickLeft: 0 });
        mR = gunman.muzzle();
        const nightTargets = [
          { to: [-0.45, 1.32, 5.7], hit: "block" },
          { to: [0.55, 1.26, 5.9], hit: "weak" },
          { to: [0.10, 1.38, 5.8], hit: "block" },
        ];
        tiles.push({
          label: "4. Nightlight (Base — Star-Projector Burst)",
          canvas: stepAndSnap({
            width: W, height: H, hero, frames: 6, startClock: t, mR,
            shot: { eye: [2.5, 2.15, -1.45], at: [0.05, 1.25, 3.2], fov: 48 },
            onFrame(f) {
              if (f === 0) shots.fire({ weapon: "nightlight", from: mR, ...nightTargets[0], upgraded: false });
              if (f === 2) shots.fire({ weapon: "nightlight", from: mR, ...nightTargets[1], upgraded: false });
              if (f === 4) shots.fire({ weapon: "nightlight", from: mR, ...nightTargets[2], upgraded: false });
            },
          }).canvas,
        });

        // 5. Favorite Toy (Base — parabolic lob arc + confetti splash)
        resetScene();
        setIntruders([[0.35, 6.2, 0.75], [1.65, 6.5, 0.55], [-1.55, 5.6, 0.55]]);
        hero = makeHero({ weapon: "toy", pitch: 0.02 });
        t = settleGunman(hero, 0.55, 0, NONE_OWNED, 16, 5.0);
        gunman.act("fire");
        gunman.show(hero, { x: 0, z: 0 }, 0.55, t + DT, DT, null, { owned: NONE_OWNED, kickLeft: 0 });
        mR = gunman.muzzle();
        tiles.push({
          label: "5. Favorite Toy (Base — Lob Arc & Confetti Splash)",
          canvas: stepAndSnap({
            width: W, height: H, hero, frames: 14, startClock: t, mR,
            shot: { eye: [3.2, 2.65, -1.25], at: [0.15, 1.2, 3.8], fov: 50 },
            onFrame(f) {
              if (f === 0) {
                shots.fire({ weapon: "toy", from: mR, to: [0.35, 0.85, 6.2], hit: "block", upgraded: false });
                shots.splash({ x: 0.35, y: 0.35, z: 6.2, radius: 2.6, upgraded: false });
              }
              if (f === 10) {
                shots.fire({ weapon: "toy", from: mR, to: [0.35, 0.90, 6.2], hit: "block", upgraded: false });
              }
            },
          }).canvas,
        });

        // 6. Mirror (Base — prismatic 2-hop ricochet + glass shards)
        resetScene();
        setIntruders([[0.55, 5.0, 0.8], [2.55, 7.6, 0.7], [-2.25, 6.4, 0.75]]);
        hero = makeHero({ weapon: "mirror", pitch: 0.02 });
        t = settleGunman(hero, 0.35, 0, NONE_OWNED, 16, 6.0);
        gunman.act("fire");
        gunman.show(hero, { x: 0, z: 0 }, 0.35, t + DT, DT, null, { owned: NONE_OWNED, kickLeft: 0 });
        mR = gunman.muzzle();
        shots.fire({
          weapon: "mirror", from: mR, to: [0.55, 1.30, 5.0], hit: "weak", upgraded: false,
          bounces: [
            { from: [0.55, 1.30, 5.0], to: [2.55, 1.30, 7.6], hit: "block", id: 2 },
            { from: [2.55, 1.30, 7.6], to: [-2.25, 1.30, 6.4], hit: "weak", id: 3 },
          ],
        });
        tiles.push({
          label: "6. Mirror (Base — 2-Hop Ricochet & Shards)",
          canvas: stepAndSnap({
            width: W, height: H, hero, frames: 4, startClock: t, mR,
            shot: { eye: [3.35, 3.05, -1.55], at: [0.2, 1.25, 4.7], fov: 52 },
          }).canvas,
        });

        return composeSheet(tiles, 3, W, H);
      }

      // -----------------------------------------------------------------------
      // Sheet B: weapons-upgraded-<tag>.png (3x2, 640x420 tiles = 1920x840)
      // -----------------------------------------------------------------------
      function captureWeaponsUpgraded() {
        const W = 640, H = 420;
        const tiles = [];

        // 1. Dual Lamplighters (L+R alternating twin blaze)
        resetScene();
        setIntruders([[0.15, 5.9, 0.85]]);
        let hero = makeHero({ weapon: "lamplighter", pitch: 0.02 });
        let t = settleGunman(hero, 0.40, 0.62, ALL_OWNED, 16, 10.0);
        gunman.act("fire");
        gunman.actLeft("fire");
        gunman.show(hero, { x: 0, z: 0 }, 0.40, t + DT, DT, null, { owned: ALL_OWNED, kickLeft: 0.62 });
        let mR = gunman.muzzle();
        let mL = gunman.muzzleLeft();
        tiles.push({
          label: "1. Dual Lamplighters (L+R Twin Blaze)",
          canvas: stepAndSnap({
            width: W, height: H, hero, frames: 6, startClock: t, mR, mL,
            shot: { eye: [2.55, 2.15, -1.6], at: [0.05, 1.25, 3.1], fov: 48 },
            onFrame(f) {
              if (f === 0) shots.fire({ weapon: "lamplighter", from: mR, to: [-0.15, 1.30, 5.9], hit: "weak", upgraded: true, hand: "right" });
              if (f === 2) shots.fire({ weapon: "lamplighter", from: mL, to: [0.40, 1.34, 5.9], hit: "weak", upgraded: true, hand: "left" });
            },
          }).canvas,
        });

        // 2. Crescent Upgraded (14-pellet piercing + sweeping crescent wave)
        resetScene();
        setIntruders([[-1.7, 5.5, 0.7], [0.25, 5.9, 0.85], [1.85, 5.6, 0.7]]);
        hero = makeHero({ weapon: "crescent", pitch: 0.02 });
        t = settleGunman(hero, 0.58, 0, ALL_OWNED, 16, 11.0);
        gunman.act("fire");
        gunman.show(hero, { x: 0, z: 0 }, 0.58, t + DT, DT, null, { owned: ALL_OWNED, kickLeft: 0 });
        mR = gunman.muzzle();
        const upPellets = Array.from({ length: 13 }, (_, i) => ({
          to: [(i - 6) * 0.34 + 0.1, 1.12 + ((i % 4) - 1.5) * 0.14, 5.6 + (i % 3) * 0.2],
          hit: i % 2 === 0 ? "block" : "air",
          id: i % 2 === 0 ? (i % 3) + 1 : null,
        }));
        shots.fire({
          weapon: "crescent", from: mR, to: [0.25, 1.28, 5.9], hit: "weak", upgraded: true,
          more: upPellets,
        });
        tiles.push({
          label: "2. Crescent Upgraded (14-Pellet + Eclipse Wave)",
          canvas: stepAndSnap({
            width: W, height: H, hero, frames: 5, startClock: t, mR,
            shot: { eye: [2.85, 2.45, -1.45], at: [0.1, 1.25, 3.5], fov: 50 },
          }).canvas,
        });

        // 3. Telescope Upgraded (Constellation Resonance chain lightning)
        resetScene();
        setIntruders([[0.2, 5.6, 0.9], [0.2, 8.8, 0.8], [2.6, 7.2, 0.85], [-2.3, 7.6, 0.85]]);
        hero = makeHero({ weapon: "telescope", pitch: 0.01 });
        t = settleGunman(hero, 0.45, 0, ALL_OWNED, 16, 12.0);
        gunman.act("fire");
        gunman.show(hero, { x: 0, z: 0 }, 0.45, t + DT, DT, null, { owned: ALL_OWNED, kickLeft: 0 });
        mR = gunman.muzzle();
        shots.fire({
          weapon: "telescope", from: mR, to: [0.2, 1.30, 17.5], hit: "weak", upgraded: true,
          more: [
            { to: [0.2, 1.30, 5.6], hit: "weak", id: 1 },
            { to: [0.2, 1.30, 8.8], hit: "block", id: 2 },
          ],
          resonance: [
            { from: [0.2, 1.30, 5.6], to: [2.6, 1.30, 7.2] },
            { from: [0.2, 1.30, 5.6], to: [-2.3, 1.30, 7.6] },
            { from: [0.2, 1.30, 8.8], to: [2.6, 1.30, 7.2] },
          ],
        });
        tiles.push({
          label: "3. Telescope Upgraded (Constellation Lightning)",
          canvas: stepAndSnap({
            width: W, height: H, hero, frames: 4, startClock: t, mR,
            shot: { eye: [3.25, 2.75, -1.65], at: [0.15, 1.25, 4.6], fov: 52 },
          }).canvas,
        });

        // 4. Nightlight Upgraded (Overclocked aurora star-stream / meteor shower)
        resetScene();
        setIntruders([[-1.3, 6.1, 0.65], [0.3, 6.4, 0.75], [1.65, 6.0, 0.65]]);
        hero = makeHero({ weapon: "nightlight", pitch: 0.02 });
        t = settleGunman(hero, 0.25, 0, ALL_OWNED, 16, 13.0);
        gunman.act("fire");
        gunman.show(hero, { x: 0, z: 0 }, 0.25, t + DT, DT, null, { owned: ALL_OWNED, kickLeft: 0 });
        mR = gunman.muzzle();
        const meteorTargets = [
          { to: [-1.3, 1.28, 6.1], hit: "block" },
          { to: [1.65, 1.26, 6.0], hit: "block" },
          { to: [0.30, 1.34, 6.4], hit: "weak" },
          { to: [-0.60, 1.40, 6.2], hit: "block" },
          { to: [1.05, 1.24, 6.2], hit: "weak" },
        ];
        tiles.push({
          label: "4. Nightlight Upgraded (Aurora Star-Stream)",
          canvas: stepAndSnap({
            width: W, height: H, hero, frames: 6, startClock: t, mR,
            shot: { eye: [2.8, 2.35, -1.55], at: [0.1, 1.25, 3.6], fov: 50 },
            onFrame(f) {
              if (f < meteorTargets.length) {
                shots.fire({ weapon: "nightlight", from: mR, ...meteorTargets[f], upgraded: true });
              }
            },
          }).canvas,
        });

        // 5. Favorite Toy Upgraded (Clockwork Supernova + cluster bomblets)
        resetScene();
        setIntruders([[0.35, 6.4, 0.9], [1.9, 6.8, 0.75], [-1.75, 6.1, 0.75]]);
        hero = makeHero({ weapon: "toy", pitch: 0.02 });
        t = settleGunman(hero, 0.6, 0, ALL_OWNED, 16, 14.0);
        gunman.act("fire");
        gunman.show(hero, { x: 0, z: 0 }, 0.6, t + DT, DT, null, { owned: ALL_OWNED, kickLeft: 0 });
        mR = gunman.muzzle();
        const upClusters = [
          { x: 1.55, y: 0.78, z: 5.55, vx: 1.9, vy: 2.1, vz: -0.9, t: 0.14 },
          { x: -1.15, y: 0.62, z: 5.45, vx: -1.7, vy: 1.8, vz: -1.0, t: 0.22 },
          { x: 0.65, y: 0.92, z: 4.90, vx: 0.4, vy: 2.3, vz: -1.6, t: 0.18 },
        ];
        tiles.push({
          label: "5. Favorite Toy Upgraded (Supernova + Clusters)",
          canvas: stepAndSnap({
            width: W, height: H, hero, frames: 15, startClock: t, mR,
            shot: { eye: [3.55, 2.95, -1.2], at: [0.2, 1.28, 4.3], fov: 52 },
            onFrame(f, dt) {
              if (f === 0) {
                shots.fire({ weapon: "toy", from: mR, to: [0.35, 0.9, 6.4], hit: "block", upgraded: true });
                shots.splash({ x: 0.35, y: 0.35, z: 6.4, radius: 3.1, upgraded: true });
              }
              if (f === 11) {
                shots.fire({ weapon: "toy", from: mR, to: [0.35, 0.92, 6.4], hit: "block", upgraded: true });
              }
              if (f >= 9) {
                for (const c of upClusters) {
                  c.t += dt;
                  c.vy -= 9.5 * dt;
                  c.x += c.vx * dt;
                  c.y = Math.max(0.15, c.y + c.vy * dt);
                  c.z += c.vz * dt;
                }
                combatVfx.syncClusters(
                  upClusters.map((c, idx) => ({ id: "up-cluster-" + idx, pos: [c.x, c.y + 0.12, c.z], age: c.t })),
                );
              }
            },
          }).canvas,
        });

        // 6. Mirror Upgraded (5-hop kaleidoscope prism cascade)
        resetScene();
        setIntruders([
          [0.35, 4.6, 0.9],
          [2.75, 5.8, 0.8],
          [-2.45, 6.4, 0.8],
          [2.60, 8.3, 0.8],
          [-2.55, 9.2, 0.8],
          [0.85, 10.8, 0.9],
        ]);
        hero = makeHero({ weapon: "mirror", pitch: 0.02 });
        t = settleGunman(hero, 0.4, 0, ALL_OWNED, 16, 15.0);
        gunman.act("fire");
        gunman.show(hero, { x: 0, z: 0 }, 0.4, t + DT, DT, null, { owned: ALL_OWNED, kickLeft: 0 });
        mR = gunman.muzzle();
        shots.fire({
          weapon: "mirror", from: mR, to: [0.35, 1.30, 4.6], hit: "weak", upgraded: true,
          bounces: [
            { from: [0.35, 1.30, 4.6], to: [2.75, 1.30, 5.8], hit: "block", id: 2 },
            { from: [2.75, 1.30, 5.8], to: [-2.45, 1.30, 6.4], hit: "weak", id: 3 },
            { from: [-2.45, 1.30, 6.4], to: [2.60, 1.30, 8.3], hit: "block", id: 4 },
            { from: [2.60, 1.30, 8.3], to: [-2.55, 1.30, 9.2], hit: "weak", id: 5 },
            { from: [-2.55, 1.30, 9.2], to: [0.85, 1.30, 10.8], hit: "weak", id: 6 },
          ],
        });
        tiles.push({
          label: "6. Mirror Upgraded (5-Hop Kaleidoscope Cascade)",
          canvas: stepAndSnap({
            width: W, height: H, hero, frames: 4, startClock: t, mR,
            shot: { eye: [4.2, 4.15, -1.65], at: [0.15, 1.25, 6.1], fov: 54 },
          }).canvas,
        });

        return composeSheet(tiles, 3, W, H);
      }

      // -----------------------------------------------------------------------
      // Sheet C: enemy-projectiles-<tag>.png (2x2, 640x420 tiles = 1280x840)
      // -----------------------------------------------------------------------
      function captureEnemyProjectiles() {
        const W = 640, H = 420;
        const tiles = [];

        // 1. Phone Sonic Rings (Arena widening ember rings)
        resetScene();
        let hero = makeHero({ weapon: "lamplighter", pitch: 0.0 });
        let t = settleGunman(hero, 0, 0, NONE_OWNED, 14, 20.0);
        setPhones([
          { x: -2.05, z: 5.5, act: "ring", t: 0.08, heading: Math.PI - 0.32 },
          { x: 1.55, z: 6.4, act: "ring", t: 0.14, heading: Math.PI + 0.24 },
        ]);
        // Start 4 frames earlier and step 8 frames so final positions/radii match BEFORE 1:1 while Trail ribbons form cleanly.
        const lead1 = 4 * DT;
        const sonicRings = [
          { x: -1.45, z: 4.15, heading: Math.PI - 0.32, t: 0.14 },
          { x: -0.75, z: 2.35, heading: Math.PI - 0.32, t: 0.36 },
          { x: 1.05, z: 4.15, heading: Math.PI + 0.24, t: 0.25 },
        ].map((r) => ({
          ...r,
          x: r.x - Math.sin(r.heading) * RING.speed * lead1,
          z: r.z - Math.cos(r.heading) * RING.speed * lead1,
          t: Math.max(0.01, r.t - lead1),
        }));
        tiles.push({
          label: "1. Phone Sonic Rings (Arena Ember Hoops)",
          canvas: stepAndSnap({
            width: W, height: H, hero, frames: 8, startClock: t, mR: gunman.muzzle(), includeShots: false,
            shot: { eye: [3.45, 2.25, 0.25], at: [-0.05, 1.25, 3.9], fov: 50 },
            onFrame(_f, dt) {
              for (const r of sonicRings) {
                r.t += dt;
                r.x += Math.sin(r.heading) * RING.speed * dt;
                r.z += Math.cos(r.heading) * RING.speed * dt;
              }
              combatVfx.syncRings(
                sonicRings.map((r, idx) => ({
                  id: "phone-ring-" + idx,
                  pos: [r.x, RING.up, r.z],
                  heading: r.heading,
                  radius: Math.min(RING.radius, 0.2 + r.t * 1.6),
                  age: r.t,
                })),
              );
            },
          }).canvas,
        });

        // 2. Level Enemy Bolts & Rings (showBolt ring + orb bolts)
        resetScene();
        hero = makeHero({ weapon: "lamplighter", pitch: 0.0 });
        t = settleGunman(hero, 0, 0, NONE_OWNED, 14, 21.0);
        setPhones([{ x: -2.25, z: 5.6, act: "ring", t: 0.10, heading: Math.PI - 0.34 }]);
        setIntruders([[0.95, 6.4, 0.25], [2.15, 5.4, 0.25]]);
        const lead2 = 4 * DT;
        const levelBolts = [
          { kind: "ring", x: -1.65, y: 1.35, z: 4.25, vx: 2.6, vy: 0, vz: -8.2, r: 0.62, t: 0.18 },
          { kind: "ring", x: -0.95, y: 1.35, z: 2.35, vx: 2.6, vy: 0, vz: -8.2, r: 0.62, t: 0.42 },
          { kind: "horn-peal", x: 0.65, y: 1.48, z: 4.85, vx: -0.9, vy: 0.2, vz: -6.5, r: 0.28, t: 0.24 },
          { kind: "orb", x: 1.45, y: 1.15, z: 3.75, vx: -1.6, vy: -0.1, vz: -6.2, r: 0.32, t: 0.38 },
          { kind: "orb", x: 0.30, y: 1.32, z: 2.65, vx: -0.7, vy: 0.1, vz: -6.8, r: 0.26, t: 0.52 },
        ].map((b) => ({
          ...b,
          x: b.x - b.vx * lead2,
          y: b.y - b.vy * lead2,
          z: b.z - b.vz * lead2,
          t: Math.max(0.01, b.t - lead2),
        }));
        tiles.push({
          label: "2. Level Enemy Bolts & Rings (showBolt)",
          canvas: stepAndSnap({
            width: W, height: H, hero, frames: 8, startClock: t, mR: gunman.muzzle(), includeShots: false,
            shot: { eye: [3.55, 2.35, 0.15], at: [0.0, 1.25, 3.9], fov: 50 },
            onFrame(_f, dt) {
              for (const b of levelBolts) {
                b.t += dt;
                b.x += b.vx * dt;
                b.y += b.vy * dt;
                b.z += b.vz * dt;
              }
              combatVfx.syncBolts(
                levelBolts.map((b, idx) => ({
                  id: "lvl-bolt-" + idx,
                  kind: b.kind,
                  by: 1,
                  pos: [b.x, b.y, b.z],
                  vel: [b.vx, b.vy, b.vz],
                  radius: b.kind === "ring" ? Math.min(b.r, 0.2 + b.t * 1.6) : b.r,
                  age: b.t,
                  hasCustomMesh: false,
                })),
              );
            },
          }).canvas,
        });

        // 3. Favorite Toy Clusters & Hit/Weak-spot Sparks (w.clusters + impact bursts)
        resetScene();
        hero = makeHero({ weapon: "toy", pitch: 0.02 });
        t = settleGunman(hero, 0.2, 0, ALL_OWNED, 14, 22.0);
        setIntruders([[-1.65, 4.9, 0.95], [1.45, 5.1, 0.95]]);
        const clusters = [
          { x: -0.65, y: 0.42, z: 4.05, vx: -1.3, vy: 2.6, vz: -0.6, t: 0.10 },
          { x: 0.55, y: 0.52, z: 4.15, vx: 1.4, vy: 2.9, vz: -0.4, t: 0.14 },
          { x: -0.05, y: 0.62, z: 3.45, vx: 0.2, vy: 2.5, vz: -1.0, t: 0.18 },
          { x: 0.75, y: 0.38, z: 3.10, vx: 1.5, vy: 2.2, vz: -0.8, t: 0.22 },
        ];
        const tile3Shot = { eye: [2.85, 2.15, 0.35], at: [-0.05, 1.15, 4.3], fov: 48 };
        tiles.push({
          label: "3. Toy Clusters & Hit/Weak-Spot Sparks",
          canvas: stepAndSnap({
            width: W, height: H, hero, frames: 6, startClock: t, mR: gunman.muzzle(), includeShots: false,
            shot: tile3Shot,
            onFrame(f, dt) {
              if (f === 0) {
                // Weak-spot golden crit burst on right Intruder, Mirror cyan/crystal weak burst on left Intruder!
                combatVfx.burst([-1.65, 1.45, 4.9], "weak", { dir: [0.35, 0.35, -0.86], scale: 1.15 });
                combatVfx.burst([-1.65, 1.20, 4.9], "hit", { dir: [0.25, 0.25, -0.92], scale: 1.0 });
                combatVfx.burst([1.45, 1.45, 5.1], "mirror", { dir: [-0.35, 0.30, -0.88], scale: 1.15 });
                combatVfx.burst([1.45, 1.50, 5.1], "weak", { dir: [-0.25, 0.40, -0.88], color: CYAN, scale: 0.95 });
              }
              for (const c of clusters) {
                c.t += dt;
                c.vy -= 9.0 * dt;
                c.x += c.vx * dt;
                c.y = Math.max(0.12, c.y + c.vy * dt);
                c.z += c.vz * dt;
              }
              combatVfx.syncClusters(
                clusters.map((c, idx) => ({ id: "enemy-cluster-" + idx, pos: [c.x, c.y + 0.12, c.z], age: c.t })),
              );
            },
          }).canvas,
        });

        // 4. Marionette Boss Projectiles / Needles (scripts/arena/marionette/needles.ts + effects.ts + combatVfx)
        resetScene();
        hero = makeHero({ weapon: "lamplighter", pitch: -0.04 });
        t = settleGunman(hero, 0, 0, NONE_OWNED, 14, 23.0);
        const bossAt = { x: 0.0, z: 7.4 };
        const bossHeading = Math.PI;
        const bossMoment = {
          act: "strings", t: 1.25, time: 2.5, seed: 99, way: 0,
          speed: { ahead: 0, left: 0 }, reach: 11, phase: 1,
        };
        marionettes.clear();
        marionettes.add({ x: bossAt.x, y: 0, z: bossAt.z, heading: bossHeading, scale: 1 }, bossMoment, 0.15);
        marionettes.show();
        const [lpx, lpy, lpz] = leftPalm(bossMoment);
        const [bsin, bcos] = [Math.sin(bossHeading), Math.cos(bossHeading)];
        const palm = [bossAt.x + lpx * bcos + lpz * bsin, lpy, bossAt.z - lpx * bsin + lpz * bcos];
        const bossShot = { eye: [4.35, 2.75, -1.9], at: [0.0, 1.85, 5.2], fov: 54 };
        // Step 10 frames (back-offset by 4 frames from BEFORE's 6-frame run) so final lane timings & snare position
        // match BEFORE 1:1 while both slammed lanes cross ATTACKS.strings.falls and trigger acrossFloor needle-slams!
        const bossLead = 4 * DT;
        const bossLanes = [
          { x: -0.55, z: 3.3, heading: 0.28, t: 0.88 - bossLead, struck: false },  // crosses falls=0.85 at f=2 -> peak sparks+rings
          { x: 0.95, z: 4.5, heading: -0.92, t: 0.83 - bossLead, struck: false },  // crosses falls=0.85 at f=5 -> peak sparks+rings across foreground!
          { x: -0.15, z: 5.4, heading: 1.22, t: 0.56 - bossLead, struck: false },  // poised overhead needles + sewn seam
        ];
        const snareHeading = Math.PI - 0.18;
        const svx = Math.sin(snareHeading) * 6.0;
        const svz = Math.cos(snareHeading) * 6.0;
        const bossSnare = {
          x: 1.05 - svx * bossLead,
          z: 3.15 - svz * bossLead,
          was: { x: 1.05 - svx * (bossLead + DT), z: 3.15 - svz * (bossLead + DT) },
          heading: snareHeading,
          far: 4.4 - 6.0 * bossLead,
          caught: false,
        };
        const bossBlock = {
          id: 99, kind: "marionette",
          x: bossAt.x, z: bossAt.z, was: { ...bossAt }, heading: bossHeading,
          mood: "lunge", t: 0.9, attack: "strings", at: 1.25, rests: 0,
          health: 1100, struck: false, way: 0, pace: { ahead: 0, left: 0 },
        };
        const bossState = {
          id: 99, phase: 1, last: ["strings"], target: { ...bossAt }, reach: 11,
          lanes: bossLanes, snare: bossSnare,
        };
        const slammedLanes = new Set();
        // Step 10 frames: mirrors scripts/arena/page.ts:723-747 acrossFloor needle-slam crossings + boss-snap + snare/hand bossTrail!
        tiles.push({
          label: "4. Marionette Boss Needles & Flying Snare",
          canvas: stepAndSnap({
            width: W, height: H, hero, frames: 10, startClock: t, mR: gunman.muzzle(), includeShots: false,
            shot: bossShot,
            onFrame(f, dt, clock) {
              for (const lane of bossLanes) {
                lane.t += dt;
                if (lane.t >= ATTACKS.strings.falls && !slammedLanes.has(lane)) {
                  slammedLanes.add(lane);
                  lane.struck = true;
                  const [fromDist, untilDist] = acrossFloor(lane);
                  const span = untilDist - fromDist;
                  const [lsin, lcos] = [Math.sin(lane.heading), Math.cos(lane.heading)];
                  for (let i = 0; i < 4; i++) {
                    const d = fromDist + ((i + 0.5) / 4) * span;
                    combatVfx.burst([lane.x + lsin * d, 0.06, lane.z + lcos * d], "needle-slam", { scale: 1.15 });
                  }
                }
              }
              bossSnare.was = { x: bossSnare.x, z: bossSnare.z };
              bossSnare.x += svx * dt;
              bossSnare.z += svz * dt;
              bossSnare.far += 6.0 * dt;
              if (f === 5) {
                combatVfx.burst([bossAt.x, 2.55, bossAt.z], "boss-snap", { scale: 1.2 });
              }
              if (f % 2 === 0) {
                combatVfx.bossTrail([bossSnare.x, ATTACKS.snare.up, bossSnare.z], [svx, 0, svz], 1.25);
              }
              if (f === 3 || f === 6) {
                combatVfx.bossTrail(palm, [svx * 0.6, 0.8, svz * 0.6], 1.15);
              }
              bossEffects.show({
                boss: bossState, block: bossBlock, at: bossAt, palm, k: 1,
                eye: bossShot.eye, clock, dt,
                hero: { x: 0, z: 0, tangled: 0, bound: 0 },
              });
            },
          }).canvas,
        });
        bossEffects.show(null);

        return composeSheet(tiles, 2, W, H);
      }

      // -----------------------------------------------------------------------
      // Full-window D: hero-action-<tag>.png (1280x720 Starry Night combat tableau)
      // -----------------------------------------------------------------------
      function captureHeroAction() {
        const W = 1280, H = 720;
        resetScene();

        // Spread every visual element into its own clean lane across the 1280x720 frame
        // (Remember: from eye [+3.8, 2.65, -2.45] -> at [0, 1.3, 4.6], +X is screen-LEFT, -X is screen-RIGHT!)
        setIntruders([
          [0.25, 5.6, 0.90],   // Center: Primary Mirror weak-spot target
          [2.45, 8.6, 0.80],   // Upper-left back: Mirror bounce hop 1
          [-2.25, 8.1, 0.80],  // Upper-right back: Mirror bounce hop 2
          [2.05, 3.85, 0.85],  // Left foreground: Favorite Toy confetti splash victim
        ]);
        setPhones([
          { x: -2.45, z: 4.55, act: "ring", t: 0.08, heading: Math.PI - 0.50 },
        ]);

        const hero = makeHero({ weapon: "mirror", yaw: 0.04, pitch: 0.01 });
        const t = settleGunman(hero, 0.42, 0, ALL_OWNED, 18, 30.0);
        gunman.act("fire");
        gunman.show(hero, { x: 0, z: 0 }, 0.42, t + DT, DT, null, { owned: ALL_OWNED, kickLeft: 0 });
        const mR = gunman.muzzle();

        const heroShot = { eye: [3.85, 2.68, -2.45], at: [0.05, 1.28, 4.6], fov: 52 };
        // Start phoneRings at f=4 (3 frames earlier than BEFORE's f=7) back-offset so final positions at f=11 match BEFORE 1:1.
        const heroRingLead = 3 * DT;
        const phoneRings = [
          { x: -1.78, z: 3.35, heading: Math.PI - 0.50, t: 0.16 },
          { x: -1.12, z: 2.15, heading: Math.PI - 0.50, t: 0.34 },
        ].map((r) => ({
          ...r,
          x: r.x - Math.sin(r.heading) * RING.speed * 0.45 * heroRingLead,
          z: r.z - Math.cos(r.heading) * RING.speed * 0.45 * heroRingLead,
          t: Math.max(0.01, r.t - heroRingLead),
        }));

        const { canvas } = stepAndSnap({
          width: W, height: H, hero, frames: 12, startClock: t, mR,
          shot: heroShot,
          onFrame(f, dt) {
            if (f === 0) {
              // Start Favorite Toy splash early so its confetti starburst blooms cleanly on the left foreground!
              shots.splash({ x: 2.05, y: 0.30, z: 3.85, radius: 2.5, upgraded: false });
            }
            if (f === 7) {
              // Active Mirror prismatic 2-hop ricochet + Lamplighter flame streak + AAA three.quarks hit sparks!
              shots.fire({
                weapon: "mirror", from: mR, to: [0.25, 1.32, 5.6], hit: "weak", upgraded: true,
                bounces: [
                  { from: [0.25, 1.32, 5.6], to: [2.45, 1.32, 8.6], hit: "block", id: 2 },
                  { from: [2.45, 1.32, 8.6], to: [-2.25, 1.32, 8.1], hit: "weak", id: 3 },
                ],
              });
              shots.fire({
                weapon: "lamplighter", from: [0.35, 1.38, 0.55], to: [2.05, 1.24, 3.85],
                hit: "block", upgraded: false, hand: "right",
              });
              combatVfx.burst([0.25, 1.42, 5.6], "mirror", { dir: [0.1, 0.25, -0.95], scale: 1.05 });
              combatVfx.burst([2.45, 1.35, 8.6], "mirror", { dir: [-0.4, 0.2, -0.88], scale: 0.95 });
              combatVfx.burst([2.05, 0.95, 3.85], "weak", { dir: [-0.35, 0.35, -0.86], scale: 0.95 });
            }
            if (f >= 4) {
              for (const r of phoneRings) {
                r.t += dt;
                r.x += Math.sin(r.heading) * RING.speed * 0.45 * dt;
                r.z += Math.cos(r.heading) * RING.speed * 0.45 * dt;
              }
              combatVfx.syncRings(
                phoneRings.map((r, idx) => ({
                  id: "hero-ring-" + idx,
                  pos: [r.x, RING.up, r.z],
                  heading: r.heading,
                  radius: Math.min(RING.radius, 0.2 + r.t * 1.6),
                  age: r.t,
                })),
              );
            }
          },
        });

        // Subtle studio badge in top corners of full-window tableau
        const g = canvas.getContext("2d");
        g.font = 'bold 16px "Segoe UI", system-ui, sans-serif';
        const title = "Starry Night Arena — Hero Combat Tableau (Mirror + Splash + Sonic Rings)";
        const pillW = Math.ceil(g.measureText(title).width) + 24;
        g.fillStyle = "rgba(7, 11, 30, 0.78)";
        g.fillRect(14, 14, pillW, 32);
        g.strokeStyle = "rgba(255, 215, 94, 0.58)";
        g.lineWidth = 1.25;
        g.strokeRect(14.5, 14.5, pillW - 1, 31);
        g.fillStyle = "#ffe8a3";
        g.fillText(title, 26, 36);
        drawTagPill(g, W - 14, 16, TAG.toUpperCase());

        return canvas;
      }

      window.studio = {
        ready: true,
        async captureAll() {
          const saved = [];
          const base = captureWeaponsBase();
          saved.push({ name: "weapons-base-" + TAG + ".png", ...(await saveCanvas(base, "weapons-base-" + TAG + ".png")) });

          const upgraded = captureWeaponsUpgraded();
          saved.push({ name: "weapons-upgraded-" + TAG + ".png", ...(await saveCanvas(upgraded, "weapons-upgraded-" + TAG + ".png")) });

          const enemy = captureEnemyProjectiles();
          saved.push({ name: "enemy-projectiles-" + TAG + ".png", ...(await saveCanvas(enemy, "enemy-projectiles-" + TAG + ".png")) });

          const heroAction = captureHeroAction();
          saved.push({ name: "hero-action-" + TAG + ".png", ...(await saveCanvas(heroAction, "hero-action-" + TAG + ".png")) });

          return saved;
        },
      };
    </script>
  </body>
</html>`;
}

function buildCompareHtml(pairs) {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>Projectile VFX Comparison Stitcher</title>
  </head>
  <body style="margin:0;background:#070b1e;">
    <script type="module">
      const PAIRS = ${JSON.stringify(pairs)};

      function loadImage(url) {
        return new Promise((resolve, reject) => {
          const img = new Image();
          img.onload = () => resolve(img);
          img.onerror = () => reject(new Error("Failed to load " + url));
          img.src = url;
        });
      }

      async function saveCanvas(canvas, filename) {
        const blob = await new Promise((resolve, reject) =>
          canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("toBlob failed for " + filename))), "image/png"),
        );
        const res = await fetch("/__save?name=" + encodeURIComponent(filename), {
          method: "POST",
          headers: { "Content-Type": "image/png" },
          body: blob,
        });
        if (!res.ok) throw new Error("Failed to save " + filename + ": " + res.status);
        return res.json();
      }

      function drawBanner(g, x, y, w, h, label, accent, bg) {
        g.fillStyle = bg;
        g.fillRect(x, y, w, h);
        g.fillStyle = accent;
        g.fillRect(x, y + h - 3, w, 3);
        g.font = 'bold 18px "Segoe UI", system-ui, sans-serif';
        g.fillStyle = accent;
        g.fillText(label, x + 16, y + 25);
      }

      window.compareStudio = {
        ready: true,
        async stitchAll() {
          const results = [];
          for (const pair of PAIRS) {
            const [beforeImg, afterImg] = await Promise.all([
              loadImage("/__img/before/" + encodeURIComponent(pair.beforeFile)),
              loadImage("/__img/after/" + encodeURIComponent(pair.afterFile)),
            ]);
            const headerH = 52;
            const subH = 38;
            const pad = 16;
            const gap = 16;

            const canvas = document.createElement("canvas");
            let g;
            if (pair.layout === "stacked") {
              const contentW = Math.max(beforeImg.width, afterImg.width);
              canvas.width = contentW + pad * 2;
              canvas.height = headerH + pad + subH + beforeImg.height + gap + subH + afterImg.height + pad;
              g = canvas.getContext("2d");
              g.fillStyle = "#060919";
              g.fillRect(0, 0, canvas.width, canvas.height);

              // Top title bar
              g.fillStyle = "#0e1533";
              g.fillRect(0, 0, canvas.width, headerH);
              g.fillStyle = "#ffd75e";
              g.fillRect(0, headerH - 2, canvas.width, 2);
              g.font = 'bold 22px "Segoe UI", system-ui, sans-serif';
              g.fillStyle = "#fff4cf";
              g.fillText(pair.title, pad, 34);

              const y1 = headerH + pad;
              drawBanner(g, pad, y1, contentW, subH, "BEFORE — Procedural Boxes Baseline (" + pair.beforeFile + ")", "#ffb38a", "#26141a");
              g.drawImage(beforeImg, pad, y1 + subH);

              const y2 = y1 + subH + beforeImg.height + gap;
              drawBanner(g, pad, y2, contentW, subH, "AFTER — three.quarks AAA Overhaul (" + pair.afterFile + ")", "#8cf0ff", "#0e2436");
              g.drawImage(afterImg, pad, y2 + subH);
            } else {
              const colW = Math.max(beforeImg.width, afterImg.width);
              const colH = Math.max(beforeImg.height, afterImg.height);
              canvas.width = pad + colW + gap + colW + pad;
              canvas.height = headerH + pad + subH + colH + pad;
              g = canvas.getContext("2d");
              g.fillStyle = "#060919";
              g.fillRect(0, 0, canvas.width, canvas.height);

              g.fillStyle = "#0e1533";
              g.fillRect(0, 0, canvas.width, headerH);
              g.fillStyle = "#ffd75e";
              g.fillRect(0, headerH - 2, canvas.width, 2);
              g.font = 'bold 22px "Segoe UI", system-ui, sans-serif';
              g.fillStyle = "#fff4cf";
              g.fillText(pair.title, pad, 34);

              const yTop = headerH + pad;
              const xLeft = pad;
              const xRight = pad + colW + gap;
              drawBanner(g, xLeft, yTop, colW, subH, "BEFORE — Boxes Baseline", "#ffb38a", "#26141a");
              g.drawImage(beforeImg, xLeft, yTop + subH);

              drawBanner(g, xRight, yTop, colW, subH, "AFTER — three.quarks AAA", "#8cf0ff", "#0e2436");
              g.drawImage(afterImg, xRight, yTop + subH);

              // Gold vertical divider
              g.fillStyle = "rgba(255, 215, 94, 0.72)";
              g.fillRect(pad + colW + Math.floor(gap / 2) - 1, yTop, 2, subH + colH);
            }

            const saved = await saveCanvas(canvas, pair.outFile);
            results.push({ name: pair.outFile, width: canvas.width, height: canvas.height, ...saved });
          }
          return results;
        },
      };
    </script>
  </body>
</html>`;
}

function findMatchingPng(dir, key, preferredTag) {
  const exact = `${key}-${preferredTag}.png`;
  if (existsSync(path.join(dir, exact))) return exact;
  const files = readdirSync(dir).filter((f) => f.startsWith(`${key}-`) && f.endsWith(".png"));
  if (files.length > 0) return files.sort()[0];
  return null;
}

async function runCapture(outDir, tag) {
  mkdirSync(outDir, { recursive: true });
  const cacheDir = mkdtempSync(path.join(tmpdir(), "projectile-vfx-"));
  const html = buildCaptureHtml(tag);

  const plugin = {
    name: "projectile-vfx-studio",
    config: () => ({ cacheDir, optimizeDeps: { entries: ["scripts/arena-workshop.html"], include: ["three", "three.quarks"] } }),
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (req.url === VIRTUAL_CAPTURE_PAGE) {
          res.setHeader("Content-Type", "text/html; charset=utf-8");
          res.end(html);
          return;
        }
        if (req.method === "POST" && req.url?.startsWith("/__save?")) {
          try {
            const parsed = new URL(req.url, "http://127.0.0.1");
            const safeName = path.basename(parsed.searchParams.get("name") || "");
            if (!safeName.endsWith(".png")) {
              res.statusCode = 400;
              res.end("Invalid filename");
              return;
            }
            const buf = await readRequestBody(req);
            const dest = path.resolve(outDir, safeName);
            writeFileSync(dest, buf);
            res.setHeader("Content-Type", "application/json");
            res.end(JSON.stringify({ path: dest, bytes: buf.length }));
          } catch (err) {
            res.statusCode = 500;
            res.end(String(err));
          }
          return;
        }
        next();
      });
    },
  };

  const { open, close } = await servePages([plugin]);
  let page;
  try {
    page = await open(VIRTUAL_CAPTURE_PAGE.slice(1));
    for (let i = 0; !(await page.evaluate("Boolean(window.studio && window.studio.ready)")); i++) {
      if (i === 600) throw new Error("Projectile VFX Studio did not initialize within 60s");
      await new Promise((r) => setTimeout(r, 100));
    }
    const saved = await page.evaluate("window.studio.captureAll()");
    console.log(`Captured (${tag}):`);
    for (const item of saved) {
      console.log(`  ${item.path} (${(item.bytes / 1024).toFixed(1)} KB)`);
    }
  } finally {
    await page?.close();
    await close();
    rmSync(cacheDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
}

async function runCompare(beforeDir, afterDir, outDir) {
  if (!existsSync(beforeDir)) usageAndExit(`Before directory not found: ${beforeDir}`);
  if (!existsSync(afterDir)) usageAndExit(`After directory not found: ${afterDir}`);
  mkdirSync(outDir, { recursive: true });

  const specs = [
    { key: "weapons-base", title: "BASE WEAPONS (All 6) — BEFORE vs AFTER (three.quarks)", layout: "stacked" },
    { key: "weapons-upgraded", title: "UPGRADED WEAPONS (All 6) — BEFORE vs AFTER (three.quarks)", layout: "stacked" },
    { key: "enemy-projectiles", title: "ENEMY PROJECTILES & BOSS VFX — BEFORE vs AFTER", layout: "side-by-side" },
    { key: "hero-action", title: "STARRY NIGHT HERO COMBAT TABLEAU — BEFORE vs AFTER", layout: "side-by-side" },
  ];

  const pairs = [];
  for (const s of specs) {
    const beforeFile = findMatchingPng(beforeDir, s.key, "before");
    const afterFile = findMatchingPng(afterDir, s.key, "after");
    if (!beforeFile || !afterFile) {
      console.warn(`Skipping ${s.key}: missing ${!beforeFile ? "before" : ""}${!beforeFile && !afterFile ? " & " : ""}${!afterFile ? "after" : ""}`);
      continue;
    }
    pairs.push({ ...s, beforeFile, afterFile, outFile: `compare-${s.key}.png` });
  }
  if (pairs.length === 0) {
    throw new Error(`No matching BEFORE/AFTER PNG pairs found between ${beforeDir} and ${afterDir}`);
  }

  const cacheDir = mkdtempSync(path.join(tmpdir(), "projectile-vfx-cmp-"));
  const html = buildCompareHtml(pairs);

  const plugin = {
    name: "projectile-vfx-compare",
    config: () => ({ cacheDir }),
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (req.url === VIRTUAL_COMPARE_PAGE) {
          res.setHeader("Content-Type", "text/html; charset=utf-8");
          res.end(html);
          return;
        }
        if (req.url?.startsWith("/__img/before/")) {
          const file = path.basename(decodeURIComponent(req.url.slice("/__img/before/".length)));
          const full = path.resolve(beforeDir, file);
          if (!existsSync(full)) { res.statusCode = 404; res.end("Not found"); return; }
          res.setHeader("Content-Type", "image/png");
          res.end(readFileSync(full));
          return;
        }
        if (req.url?.startsWith("/__img/after/")) {
          const file = path.basename(decodeURIComponent(req.url.slice("/__img/after/".length)));
          const full = path.resolve(afterDir, file);
          if (!existsSync(full)) { res.statusCode = 404; res.end("Not found"); return; }
          res.setHeader("Content-Type", "image/png");
          res.end(readFileSync(full));
          return;
        }
        if (req.method === "POST" && req.url?.startsWith("/__save?")) {
          try {
            const parsed = new URL(req.url, "http://127.0.0.1");
            const safeName = path.basename(parsed.searchParams.get("name") || "");
            if (!safeName.endsWith(".png")) { res.statusCode = 400; res.end("Invalid filename"); return; }
            const buf = await readRequestBody(req);
            const dest = path.resolve(outDir, safeName);
            writeFileSync(dest, buf);
            res.setHeader("Content-Type", "application/json");
            res.end(JSON.stringify({ path: dest, bytes: buf.length }));
          } catch (err) {
            res.statusCode = 500;
            res.end(String(err));
          }
          return;
        }
        next();
      });
    },
  };

  const { open, close } = await servePages([plugin]);
  let page;
  try {
    page = await open(VIRTUAL_COMPARE_PAGE.slice(1), { gpu: false });
    for (let i = 0; !(await page.evaluate("Boolean(window.compareStudio && window.compareStudio.ready)")); i++) {
      if (i === 300) throw new Error("Compare studio did not initialize within 30s");
      await new Promise((r) => setTimeout(r, 100));
    }
    const results = await page.evaluate("window.compareStudio.stitchAll()");
    console.log("Generated comparison PNGs:");
    for (const r of results) {
      console.log(`  ${r.path} (${r.width}x${r.height}, ${(r.bytes / 1024).toFixed(1)} KB)`);
    }
  } finally {
    await page?.close();
    await close();
    rmSync(cacheDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
}

if (values.compare) {
  const [beforeDir, afterDir, outDir] = positionals;
  if (!beforeDir || !afterDir || !outDir) usageAndExit("Missing directories for --compare.");
  await runCompare(beforeDir, afterDir, outDir);
} else {
  const [outDir] = positionals;
  if (!outDir) usageAndExit("Missing <out-dir>.");
  await runCapture(outDir, values.tag);
}
