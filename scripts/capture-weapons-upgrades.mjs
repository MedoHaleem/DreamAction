/**
 * Headless Chrome/Edge 3D visual capture script for all 6 upgraded weapons, dual-wielding Lamplighter
 * poses (front, side, 3/4, firing, reload, sprint, dive), sculpted 3D attachments, and upgraded VFX.
 *
 * Usage:
 *   node scripts/capture-weapons-upgrades.mjs <out-dir> [--tag=iter-1]
 *
 * Writes three high-resolution contact sheets into <out-dir>:
 *   - dual-wield-<tag>.jpg  (8-tile sheet: front, left, right, 3/4, fire L+R, reload, sprint, dive)
 *   - models-<tag>.jpg      (6-tile close-up portrait sheet: all 6 upgraded weapon 3D models)
 *   - vfx-<tag>.jpg         (6-tile action VFX sheet: all 6 upgraded weapon shots & impacts)
 */
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { parseArgs } from "node:util";
import { bytesOf, servePages } from "./lib/town-page.mjs";

const { positionals: [outDir], values } = parseArgs({
  allowPositionals: true,
  options: {
    tag: { type: "string", default: "iter-1" },
  },
});

if (!outDir) {
  console.error("Usage: node scripts/capture-weapons-upgrades.mjs <out-dir> [--tag=iter-1]");
  process.exit(1);
}

const VIRTUAL_PAGE = "/__weapons-upgrades-studio.html";
const HTML = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>Weapons Upgrades Studio</title>
    <style>html,body{margin:0;height:100%;overflow:hidden;background:#0a1030;}canvas{display:block;}</style>
  </head>
  <body>
    <script type="module">
      import { createView } from "/src/ui/campaign/town/view.ts";
      import { arenaFloor } from "/scripts/arena/floor.ts";
      import { createBoxes } from "/scripts/arena/boxes.ts";
      import { createGunman } from "/scripts/arena/gunman.ts";
      import { createShotEffects } from "/scripts/arena/shots.ts";
      import { CREATURES } from "/scripts/arena/creatures/index.ts";
      import { createHerd } from "/scripts/arena/creatures/herd.ts";

      const view = await createView();
      if (!view) throw new Error("WebGL 2 unavailable");
      view.elsewhere(arenaFloor())(true);
      const boxes = createBoxes(view);
      const gunman = await createGunman(view);
      const shots = createShotEffects(1337);
      const intruders = createHerd(view, CREATURES.intruder, 6);
      await view.warmUp();
      document.body.append(view.canvas);

      const ALL_OWNED = new Set(["lamplighter", "crescent", "telescope", "nightlight", "toy", "mirror"]);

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

      function renderTile(width, height, shot, clock) {
        view.resize(width, height, 1);
        view.draw(shot, clock, 0);
        const snap = document.createElement("canvas");
        snap.width = width;
        snap.height = height;
        snap.getContext("2d").drawImage(view.canvas, 0, 0);
        return snap;
      }

      function composeSheet(tiles, cols, tileW, tileH) {
        const rows = Math.ceil(tiles.length / cols);
        const sheet = document.createElement("canvas");
        sheet.width = cols * tileW;
        sheet.height = rows * tileH;
        const g = sheet.getContext("2d");
        g.fillStyle = "#080d24";
        g.fillRect(0, 0, sheet.width, sheet.height);
        tiles.forEach(({ canvas, label }, i) => {
          const x = (i % cols) * tileW;
          const y = Math.floor(i / cols) * tileH;
          g.drawImage(canvas, x, y, tileW, tileH);
          g.strokeStyle = "rgba(255,215,94,0.45)";
          g.lineWidth = 2;
          g.strokeRect(x + 1, y + 1, tileW - 2, tileH - 2);
          g.fillStyle = "rgba(8,13,36,0.72)";
          g.fillRect(x + 8, y + 8, Math.min(tileW - 16, label.length * 10 + 22), 28);
          g.font = "bold 16px system-ui, sans-serif";
          g.fillStyle = "#ffe596";
          g.fillText(label, x + 16, y + 27);
        });
        return sheet.toDataURL("image/jpeg", 0.92);
      }

      function resetEnemies(positions = []) {
        intruders.clear();
        positions.forEach(([x, z], i) => {
          intruders.add(
            { x, y: 0, z, heading: Math.PI, scale: 1 },
            { act: "idle", t: 0.4 + i * 0.2, time: 1.5, seed: i + 1, way: 0, speed: { ahead: 0, left: 0 } },
            0,
          );
        });
        intruders.show();
      }

      function settleGunman(hero, kick, kickLeft, owned, steps = 18, dt = 1 / 60, startT = 1.0) {
        let t = startT;
        for (let i = 0; i < steps; i++) {
          t += dt;
          gunman.show(hero, { x: hero.x, z: hero.z }, kick, t, dt, null, { owned, kickLeft });
        }
        return t;
      }

      window.studio = {
        ready: true,

        captureDualWield() {
          const W = 520, H = 390;
          const tiles = [];
          const owned = ALL_OWNED;
          resetEnemies([]);

          // 1. Front close-up (verify symmetry, barrel direction, grip alignment)
          shots.clear(); boxes.clear(); boxes.show();
          let hero = makeHero({ weapon: "lamplighter", pitch: 0.0 });
          let t = settleGunman(hero, 0, 0, owned, 20, 1 / 60, 1.0);
          tiles.push({ label: "1. Front Close-up", canvas: renderTile(W, H, { eye: [0.0, 1.44, 1.75], at: [0.0, 1.38, 0.35], fov: 36 }, t) });

          // 2. Left Side Profile (verify left gun uprightness & grip fit)
          tiles.push({ label: "2. Left Side Profile", canvas: renderTile(W, H, { eye: [1.55, 1.44, 0.45], at: [0.08, 1.38, 0.42], fov: 36 }, t) });

          // 3. Right Side Profile (compare with right gun)
          tiles.push({ label: "3. Right Side Profile", canvas: renderTile(W, H, { eye: [-1.55, 1.44, 0.45], at: [-0.08, 1.38, 0.42], fov: 36 }, t) });

          // 4. 3/4 Gunslinger Stance (full upper body + twin barrels)
          tiles.push({ label: "4. 3/4 Gunslinger", canvas: renderTile(W, H, { eye: [1.35, 1.58, 1.85], at: [0.0, 1.28, 0.25], fov: 40 }, t) });

          // 5. Over-Shoulder Firing Left + Right alternating shots with VFX
          shots.clear();
          hero = makeHero({ weapon: "lamplighter", pitch: 0.02 });
          t = settleGunman(hero, 0.35, 0.72, owned, 8, 1 / 60, 1.5);
          gunman.act("fire");
          gunman.actLeft("fire");
          gunman.show(hero, { x: 0, z: 0 }, 0.35, t + 0.03, 0.03, null, { owned, kickLeft: 0.72 });
          const mR = gunman.muzzle();
          const mL = gunman.muzzleLeft();
          shots.fire({ weapon: "lamplighter", from: mR, to: [-0.25, 1.35, 6.5], hit: "weak", upgraded: true, hand: "right" });
          shots.fire({ weapon: "lamplighter", from: mL, to: [0.35, 1.38, 6.2], hit: "weak", upgraded: true, hand: "left" });
          boxes.clear();
          shots.show(boxes, 0.03, mR, [-0.55, 1.65, -2.1], 0.02, 0, 0, mL);
          boxes.clear();
          shots.show(boxes, 0.035, mR, [-0.55, 1.65, -2.1], 0.02, 0, 0, mL);
          boxes.show();
          tiles.push({ label: "5. Firing L+R (Over-Shoulder)", canvas: renderTile(W, H, { eye: [-0.55, 1.65, -2.1], at: [0.0, 1.38, 2.2], fov: 48 }, t + 0.03) });

          // 6. Twin-Pistol Reload (both cylinders swung open & glowing)
          shots.clear(); boxes.clear(); boxes.show();
          hero = makeHero({ weapon: "lamplighter", reloading: 0.9 });
          t = settleGunman(hero, 0, 0, owned, 24, 1 / 60, 2.0);
          tiles.push({ label: "6. Twin-Pistol Reload", canvas: renderTile(W, H, { eye: [0.85, 1.52, 1.45], at: [0.0, 1.32, 0.32], fov: 38 }, t) });

          // 7. Dual-Wield Low-Ready Sprint Carry
          hero = makeHero({ weapon: "lamplighter", sprinting: true, vx: 0, vz: 6.2 });
          t = settleGunman(hero, 0, 0, owned, 28, 1 / 60, 3.0);
          tiles.push({ label: "7. Dual-Wield Sprint", canvas: renderTile(W, H, { eye: [1.65, 1.48, 1.65], at: [0.0, 1.05, 0.15], fov: 44 }, t) });

          // 8. Dual-Wield Max Payne Shootdodge (mid-air firing!)
          hero = makeHero({
            weapon: "lamplighter",
            vx: -4.2, vz: 0.4,
            diving: { t: 0.28, phase: "air", dx: -0.99, dz: 0.14, y: 0.36, step: "left", launchYaw: 0 },
          });
          t = settleGunman(hero, 0.25, 0.55, owned, 14, 1 / 60, 4.0);
          tiles.push({ label: "8. Dual-Wield Shootdodge", canvas: renderTile(W, H, { eye: [1.35, 1.55, 2.25], at: [0.0, 0.92, 0.1], fov: 46 }, t) });
          // Let dive controller finish blending out cleanly before subsequent captures.
          hero = makeHero({ weapon: "lamplighter" });
          settleGunman(hero, 0, 0, owned, 20, 1 / 60, 4.5);

          return composeSheet(tiles, 4, W, H);
        },

        captureModels() {
          const W = 560, H = 420;
          const tiles = [];
          const owned = ALL_OWNED;
          shots.clear(); boxes.clear(); boxes.show();
          resetEnemies([]);

          const specs = [
            { weapon: "lamplighter", title: "Lamplighter — Twin Flame Filigree", eye: [0.95, 1.5, 1.42], at: [0.0, 1.4, 0.45], fov: 34 },
            { weapon: "crescent", title: "Crescent — Lunar Blades & Eclipse Halo", eye: [0.92, 1.52, 1.25], at: [-0.04, 1.42, 0.46], fov: 34 },
            { weapon: "telescope", title: "Telescope — Concentric Astrolabe Rings", eye: [1.08, 1.56, 1.48], at: [-0.04, 1.42, 0.56], fov: 36 },
            { weapon: "nightlight", title: "Nightlight — Star-Carousel Crown", eye: [0.92, 1.56, 1.24], at: [-0.04, 1.44, 0.46], fov: 34 },
            { weapon: "toy", title: "Favorite Toy — Wind-Up Key & Mortar Crown", eye: [0.96, 1.52, 1.28], at: [-0.04, 1.42, 0.46], fov: 35 },
            { weapon: "mirror", title: "Mirror — Floating Prism Shards & Halo", eye: [0.95, 1.52, 1.38], at: [-0.04, 1.42, 0.56], fov: 34 },
          ];

          for (const s of specs) {
            const hero = makeHero({ weapon: s.weapon, pitch: 0.0 });
            const t = settleGunman(hero, 0, 0, owned, 22, 1 / 60, 1.4);
            tiles.push({ label: s.title, canvas: renderTile(W, H, { eye: s.eye, at: s.at, fov: s.fov }, t) });
          }
          return composeSheet(tiles, 3, W, H);
        },

        captureVFX() {
          const W = 580, H = 400;
          const tiles = [];
          const owned = ALL_OWNED;

          // 1. Upgraded Lamplighter VFX (dual barrels + double-helix ribbons + impact halo)
          shots.clear();
          resetEnemies([[0.0, 6.2]]);
          let hero = makeHero({ weapon: "lamplighter", pitch: 0.02 });
          let t = settleGunman(hero, 0.35, 0.55, owned, 14, 1 / 60, 1.0);
          let mR = gunman.muzzle();
          let mL = gunman.muzzleLeft();
          shots.fire({ weapon: "lamplighter", from: mR, to: [-0.2, 1.25, 6.2], hit: "weak", upgraded: true, hand: "right" });
          shots.fire({ weapon: "lamplighter", from: mL, to: [0.25, 1.28, 6.2], hit: "weak", upgraded: true, hand: "left" });
          boxes.clear();
          shots.show(boxes, 0.04, mR, [2.6, 2.2, -1.6], 0.02, 0, 0, mL);
          boxes.clear();
          shots.show(boxes, 0.045, mR, [2.6, 2.2, -1.6], 0.02, 0, 0, mL);
          boxes.show();
          tiles.push({ label: "1. Lamplighter — Twin Helix Embers", canvas: renderTile(W, H, { eye: [2.6, 2.2, -1.6], at: [0.0, 1.2, 3.2], fov: 48 }, t) });

          // 2. Upgraded Crescent VFX (sweeping golden-silver Eclipse Crescent Energy Wave!)
          shots.clear();
          resetEnemies([[-1.3, 6.2], [0.0, 6.5], [1.3, 6.2]]);
          hero = makeHero({ weapon: "crescent", pitch: 0.02 });
          t = settleGunman(hero, 0.5, 0, owned, 14, 1 / 60, 1.2);
          mR = gunman.muzzle();
          shots.fire({
            weapon: "crescent", from: mR, to: [0, 1.25, 6.5], hit: "block", upgraded: true,
            more: Array.from({ length: 8 }, (_, i) => ({ to: [(i - 3.5) * 0.45, 1.15 + ((i % 3) - 1) * 0.16, 6.3], hit: i % 2 === 0 ? "block" : "air", id: i + 1 })),
          });
          boxes.clear();
          shots.show(boxes, 0.05, mR, [2.8, 2.5, -1.4], 0.02, 0, 0);
          boxes.clear();
          shots.show(boxes, 0.045, mR, [2.8, 2.5, -1.4], 0.02, 0, 0);
          boxes.show();
          tiles.push({ label: "2. Crescent — Eclipse Energy Wave", canvas: renderTile(W, H, { eye: [2.8, 2.5, -1.4], at: [0.0, 1.2, 3.5], fov: 50 }, t) });

          // 3. Upgraded Telescope VFX (Celestial Singularity Rail-Lance + Constellation Lightning!)
          shots.clear();
          resetEnemies([[0.0, 6.2], [2.4, 7.4], [-2.2, 8.0]]);
          hero = makeHero({ weapon: "telescope", pitch: 0.01 });
          t = settleGunman(hero, 0.4, 0, owned, 14, 1 / 60, 1.4);
          mR = gunman.muzzle();
          shots.fire({
            weapon: "telescope", from: mR, to: [0, 1.28, 18.0], hit: "weak", upgraded: true,
            more: [{ to: [0, 1.28, 6.2], hit: "weak", id: 1 }],
            resonance: [
              { from: [0, 1.28, 6.2], to: [2.4, 1.28, 7.4] },
              { from: [0, 1.28, 6.2], to: [-2.2, 1.28, 8.0] },
            ],
          });
          boxes.clear();
          shots.show(boxes, 0.055, mR, [3.2, 2.7, -1.6], 0.01, 0, 0);
          boxes.show();
          tiles.push({ label: "3. Telescope — Rail-Lance & Lightning", canvas: renderTile(W, H, { eye: [3.2, 2.7, -1.6], at: [0.0, 1.25, 4.4], fov: 52 }, t) });

          // 4. Upgraded Nightlight VFX (Meteor Shower — curving shooting stars + fireworks!)
          shots.clear();
          resetEnemies([[-0.8, 6.8], [0.8, 7.0]]);
          hero = makeHero({ weapon: "nightlight", pitch: 0.02 });
          t = settleGunman(hero, 0.2, 0, owned, 14, 1 / 60, 1.6);
          mR = gunman.muzzle();
          for (let i = 0; i < 4; i++) {
            shots.fire({ weapon: "nightlight", from: mR, to: [(i - 1.5) * 0.7, 1.2 + (i % 2) * 0.2, 6.8], hit: "block", upgraded: true });
            boxes.clear();
            shots.show(boxes, 0.022, mR, [2.7, 2.3, -1.5], 0.02, 0, 0);
          }
          boxes.show();
          tiles.push({ label: "4. Nightlight — Meteor Shower", canvas: renderTile(W, H, { eye: [2.7, 2.3, -1.5], at: [0.0, 1.25, 3.6], fov: 48 }, t) });

          // 5. Upgraded Favorite Toy VFX (Clockwork Supernova — comet + supernova dome!)
          shots.clear();
          resetEnemies([[0.0, 6.6], [1.4, 6.8], [-1.3, 6.5]]);
          hero = makeHero({ weapon: "toy", pitch: 0.02 });
          t = settleGunman(hero, 0.55, 0, owned, 14, 1 / 60, 1.8);
          mR = gunman.muzzle();
          shots.fire({ weapon: "toy", from: mR, to: [0.0, 0.85, 6.6], hit: "block", upgraded: true });
          shots.splash({ x: 0.0, y: 0.4, z: 6.6, radius: 3.0, upgraded: true });
          boxes.clear();
          shots.show(boxes, 0.06, mR, [3.4, 2.9, -1.2], 0.02, 0, 0);
          boxes.clear();
          shots.show(boxes, 0.12, mR, [3.4, 2.9, -1.2], 0.02, 0, 0);
          // Also fire a second comet mid-flight so both arcing comet AND supernova dome shine together!
          shots.fire({ weapon: "toy", from: mR, to: [0.0, 0.9, 6.6], hit: "block", upgraded: true });
          boxes.clear();
          shots.show(boxes, 0.035, mR, [3.4, 2.9, -1.2], 0.02, 0, 0);
          boxes.clear();
          shots.show(boxes, 0.035, mR, [3.4, 2.9, -1.2], 0.02, 0, 0);
          boxes.show();
          tiles.push({ label: "5. Favorite Toy — Clockwork Supernova", canvas: renderTile(W, H, { eye: [3.4, 2.9, -1.2], at: [0.0, 1.25, 4.2], fov: 52 }, t) });

          // 6. Upgraded Mirror VFX (Kaleidoscope Sovereign — triple helices + portal diamonds!)
          shots.clear();
          resetEnemies([[0.0, 5.8], [2.6, 7.6], [-2.2, 8.8]]);
          hero = makeHero({ weapon: "mirror", pitch: 0.02 });
          t = settleGunman(hero, 0.35, 0, owned, 14, 1 / 60, 2.0);
          mR = gunman.muzzle();
          shots.fire({
            weapon: "mirror", from: mR, to: [0, 1.25, 5.8], hit: "weak", upgraded: true,
            bounces: [
              { from: [0, 1.25, 5.8], to: [2.6, 1.28, 7.6], hit: "block", id: 2 },
              { from: [2.6, 1.28, 7.6], to: [-2.2, 1.25, 8.8], hit: "weak", id: 3 },
            ],
          });
          boxes.clear();
          shots.show(boxes, 0.04, mR, [3.3, 2.8, -1.6], 0.02, 0, 0);
          boxes.clear();
          shots.show(boxes, 0.045, mR, [3.3, 2.8, -1.6], 0.02, 0, 0);
          boxes.show();
          tiles.push({ label: "6. Mirror — Kaleidoscope Sovereign", canvas: renderTile(W, H, { eye: [3.3, 2.8, -1.6], at: [0.0, 1.25, 4.6], fov: 52 }, t) });

          return composeSheet(tiles, 3, W, H);
        },
      };
    </script>
  </body>
</html>`;

const cacheDir = mkdtempSync(path.join(tmpdir(), "weapons-upgrades-"));
const plugin = {
  name: "weapons-upgrades-studio",
  config: () => ({ cacheDir, optimizeDeps: { entries: ["scripts/arena-workshop.html"], include: ["three"] } }),
  configureServer(server) {
    server.middlewares.use((req, res, next) => {
      if (req.url === VIRTUAL_PAGE) {
        res.setHeader("Content-Type", "text/html; charset=utf-8");
        res.end(HTML);
        return;
      }
      next();
    });
  },
};

mkdirSync(outDir, { recursive: true });
const { open, close } = await servePages([plugin]);
let page;
try {
  page = await open(VIRTUAL_PAGE.slice(1));
  for (let i = 0; !(await page.evaluate("Boolean(window.studio && window.studio.ready)")); i++) {
    if (i === 600) throw new Error("Studio did not initialize within 60s");
    await new Promise((r) => setTimeout(r, 100));
  }

  const dualData = await page.evaluate("window.studio.captureDualWield()");
  const modelsData = await page.evaluate("window.studio.captureModels()");
  const vfxData = await page.evaluate("window.studio.captureVFX()");

  const dualPath = path.resolve(outDir, `dual-wield-${values.tag}.jpg`);
  const modelsPath = path.resolve(outDir, `models-${values.tag}.jpg`);
  const vfxPath = path.resolve(outDir, `vfx-${values.tag}.jpg`);

  writeFileSync(dualPath, bytesOf(dualData));
  writeFileSync(modelsPath, bytesOf(modelsData));
  writeFileSync(vfxPath, bytesOf(vfxData));

  console.log(`Captured:\n  ${dualPath}\n  ${modelsPath}\n  ${vfxPath}`);
  if (page.errors?.length) throw new Error(`Page errors:\n${page.errors.join("\n")}`);
} finally {
  await page?.close();
  await close();
  rmSync(cacheDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
