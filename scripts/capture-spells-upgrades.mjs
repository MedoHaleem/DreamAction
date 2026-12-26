/**
 * Captures 4-panel contact sheets of ALL 6 UPGRADED SPELLS (player view + elevated/side showcase views)
 * in the real WebGL2 Van Gogh arena renderer.
 *
 * Usage:
 *   node scripts/capture-spells-upgrades.mjs <out-dir> [--only=sight,angel,...]
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { bytesOf, servePages } from "./lib/arena-page.mjs";

const ALL_SPELLS = ["sight", "angel", "embrace", "stand", "blanket", "collapse"];
const { positionals: [outDir], values } = parseArgs({
  allowPositionals: true,
  options: {
    only: { type: "string", default: "" },
    width: { type: "string", default: "640" },
  },
});

if (!outDir) {
  console.error("Usage: node scripts/capture-spells-upgrades.mjs <out-dir> [--only=sight,angel]");
  process.exit(1);
}

const wanted = values.only
  ? values.only.split(",").map((s) => s.trim()).filter((s) => ALL_SPELLS.includes(s))
  : ALL_SPELLS;
const panelW = Number(values.width);

mkdirSync(path.resolve(outDir), { recursive: true });

const { open, close } = await servePages();
let page;
try {
  page = await open("scripts/arena.html");
  // Wait for page bootstrap (doesn't need to start the arena loop; we create a clean showcase view).
  for (let i = 0; !(await page.evaluate("Boolean(window.arena?.fight)")); i++) {
    if (i === 600) throw new Error("The arena page did not bootstrap within a minute");
    await new Promise((resolve) => setTimeout(resolve, 100));
  }

  const results = await page.evaluate(`(async () => {
    const wanted = ${JSON.stringify(wanted)};
    const wide = ${panelW};
    const high = Math.round(wide * 9 / 16);

    // Hide existing arena DOM so our clean showcase root renders without HUD clutter.
    const oldArena = document.getElementById("arena");
    if (oldArena) oldArena.style.display = "none";

    const stage = document.createElement("div");
    stage.style.cssText = "position:fixed;inset:0;width:100%;height:100%;overflow:hidden;";
    document.body.appendChild(stage);

    const [
      { createView },
      { arenaFloor },
      { createFight },
      { createGunman },
      { CREATURES },
      { createHerd },
      { createSight },
      { createAngel },
      { createEmbrace },
      { createStand },
      { createBlanket },
      { createCollapse },
    ] = await Promise.all([
      import("/src/ui/campaign/town/view.ts"),
      import("/scripts/arena/floor.ts"),
      import("/src/arena/fight.ts"),
      import("/scripts/arena/gunman.ts"),
      import("/scripts/arena/creatures/index.ts"),
      import("/scripts/arena/creatures/herd.ts"),
      import("/scripts/arena/spells/sight.ts"),
      import("/scripts/arena/spells/angel.ts"),
      import("/scripts/arena/spells/embrace.ts"),
      import("/scripts/arena/spells/stand.ts"),
      import("/scripts/arena/spells/blanket.ts"),
      import("/scripts/arena/spells/collapse.ts"),
    ]);

    const view = await createView();
    if (!view) throw new Error("No WebGL2");
    view.elsewhere(arenaFloor())(true);
    const him = await createGunman(view);
    const herd = createHerd(view, CREATURES.intruder, 16);
    const spells = {
      sight: createSight(view, stage),
      angel: createAngel(view, stage),
      embrace: createEmbrace(view, stage),
      stand: createStand(view, stage),
      blanket: createBlanket(view, stage),
      collapse: createCollapse(view, stage),
    };
    await view.warmUp();
    stage.prepend(view.canvas);
    view.resize(wide * 2, high * 2, 1, 1);

    const hero = { x: 0, z: 0, yaw: 0 };
    const dummyHeroState = createFight(1, true).hero;
    dummyHeroState.x = 0;
    dummyHeroState.z = 0;
    dummyHeroState.was = { x: 0, z: 0 };
    dummyHeroState.yaw = 0;
    dummyHeroState.pitch = 0.04;
    dummyHeroState.lucidity = 3;

    const playerShot = (pitch = 0.08) => ({
      eye: [-0.62, 1.65, -3.1],
      at: [0, 1.65 + Math.sin(pitch) * 10, 6.9],
      fov: 62,
    });

    const hideAllSpells = (scene) => {
      for (const s of Object.values(spells)) s.show(null, scene);
    };

    const renderPanel = (g, idx, label, spellName, cast, scene, shot, foes = []) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const px = col * wide;
      const py = row * high;

      // Pose hero & foes
      him.show(dummyHeroState, { x: hero.x, z: hero.z }, 0, scene.clock, 0, null);
      him.setVisible(Math.hypot(shot.eye[0] - hero.x, shot.eye[2] - hero.z) > 0.7 || shot.eye[1] > 2.2);
      herd.clear();
      for (const f of foes) {
        herd.add(
          { x: f.x, y: f.y ?? 0, z: f.z, heading: f.heading ?? Math.PI },
          { act: f.act ?? "chase", t: f.t ?? 0.5, since: 1, speed: { ahead: 0, left: 0 } },
          f.struck ? 0.85 : 0,
        );
      }
      herd.show();

      hideAllSpells(scene);
      spells[spellName].show(cast, scene);
      view.draw(shot, scene.clock, 0);

      const c = view.canvas;
      const s = Math.min(c.width / 16, c.height / 9);
      g.drawImage(c, (c.width - s * 16) / 2, (c.height - s * 9) / 2, s * 16, s * 9, px, py, wide, high);

      // Draw crisp label bar
      g.fillStyle = "rgba(8, 12, 32, 0.72)";
      g.fillRect(px + 8, py + 8, Math.min(wide - 16, label.length * 8.2 + 18), 24);
      g.font = "bold 13px system-ui, sans-serif";
      g.fillStyle = "#ffe596";
      g.fillText(label, px + 16, py + 24);
    };

    const baseScene = (t, extra = {}) => ({
      hero,
      palm: him.palm(),
      eye: [-0.62, 1.65, -3.1],
      clock: 10 + t,
      dt: 1 / 60,
      pace: 1,
      held: null,
      upgraded: true,
      ...extra,
    });

    const out = {};

    for (const name of wanted) {
      const sheet = document.createElement("canvas");
      sheet.width = wide * 2;
      sheet.height = high * 2;
      const g = sheet.getContext("2d");
      g.fillStyle = "#080c24";
      g.fillRect(0, 0, sheet.width, sheet.height);

      if (name === "sight") {
        const foes = [{ x: -2.2, z: 7.5 }, { x: 2.0, z: 9.0 }, { x: 0, z: 11.0 }];
        const shotP = { eye: [-0.62, 1.65, -3.1], at: [0, 4.6, 12], fov: 66 };
        const shotWide = { eye: [-6.5, 5.2, -9.5], at: [0, 8.8, 22], fov: 64 };
        renderPanel(g, 0, "Sight UP | Player t=2.0s (1.75x eye + rings)", "sight", { t: 2.0, x: 0, z: 0, heading: 0 }, baseScene(2.0, { duration: 9, eye: shotP.eye }), shotP, foes);
        renderPanel(g, 1, "Sight UP | Player t=5.2s (wide open past 5s!)", "sight", { t: 5.2, x: 0, z: 0, heading: 0 }, baseScene(5.2, { duration: 9, eye: shotP.eye }), shotP, foes);
        renderPanel(g, 2, "Sight UP | Wide Showcase t=2.8s", "sight", { t: 2.8, x: 0, z: 0, heading: 0 }, baseScene(2.8, { duration: 9, eye: shotWide.eye }), shotWide, foes);
        renderPanel(g, 3, "Sight UP | Closing Drain t=8.55s", "sight", { t: 8.55, x: 0, z: 0, heading: 0 }, baseScene(8.55, { duration: 9, eye: shotP.eye }), shotP, foes);
      } else if (name === "angel") {
        // Slam at (0, 0, 7). Place 2 inside slam, and 5 OUTSIDE the 6.5m slam radius for chain lightning!
        const slam = { x: 0, z: 7 };
        const outside = [
          { x: -7.2, z: 10.2, y: 0, struck: true },
          { x: -3.2, z: 15.2, y: 0, struck: true },
          { x: 2.8, z: 15.6, y: 0, struck: true },
          { x: 7.6, z: 11.4, y: 0, struck: true },
          { x: 8.8, z: 6.2, y: 0, struck: true },
        ];
        const foes = [{ x: -1.4, z: 7.2, struck: true }, { x: 1.5, z: 6.6, struck: true }, ...outside];
        const chains = [
          { from: [slam.x, 0.45, slam.z], to: [outside[0].x, 1.15, outside[0].z], hop: 0 },
          { from: [outside[0].x, 1.15, outside[0].z], to: [outside[1].x, 1.15, outside[1].z], hop: 1 },
          { from: [outside[1].x, 1.15, outside[1].z], to: [outside[2].x, 1.15, outside[2].z], hop: 2 },
          { from: [slam.x, 0.45, slam.z], to: [outside[3].x, 1.15, outside[3].z], hop: 0 },
          { from: [outside[3].x, 1.15, outside[3].z], to: [outside[4].x, 1.15, outside[4].z], hop: 1 },
          { from: [outside[2].x, 1.15, outside[2].z], to: [outside[3].x, 1.15, outside[3].z], hop: 2 },
        ];
        const shotP = { eye: [-0.62, 2.0, -3.5], at: [0, 1.8, 10.5], fov: 66 };
        const shotHigh = { eye: [0, 14.5, -5.5], at: [0.5, 0.8, 10.5], fov: 62 };
        const shotSeraph = { eye: [4.2, 2.4, 0.4], at: [0, 2.2, 7.0], fov: 50 };
        const shotDive = { eye: [-0.62, 1.8, -3.5], at: [0, 3.2, 8.0], fov: 62 };
        renderPanel(g, 0, "Angel UP | Player Slam + Chain Lightning t=1.12s", "angel", { t: 1.12, x: 0, z: 7, heading: 0 }, baseScene(1.12, { chains, eye: shotP.eye }), shotP, foes);
        renderPanel(g, 1, "Angel UP | High View Chains Outside 6.5m t=1.18s", "angel", { t: 1.18, x: 0, z: 7, heading: 0 }, baseScene(1.18, { chains, eye: shotHigh.eye }), shotHigh, foes);
        renderPanel(g, 2, "Angel UP | 6-Wing Seraph + Storm Halo t=1.48s", "angel", { t: 1.48, x: 0, z: 7, heading: 0 }, baseScene(1.48, { chains, eye: shotSeraph.eye }), shotSeraph, foes);
        renderPanel(g, 3, "Angel UP | Sky-Fire Shaft Descent t=0.68s", "angel", { t: 0.68, x: 0, z: 7, heading: 0 }, baseScene(0.68, { chains, eye: shotDive.eye }), shotDive, foes);
      } else if (name === "embrace") {
        const held = { x: -0.6, z: 5.5, height: 1.75, radius: 0.36 };
        const extraHeld = { x: 2.3, z: 5.2, height: 1.75, radius: 0.36 };
        const lift = 0.25;
        const foes = [
          { x: held.x, z: held.z, y: lift, act: "stagger" },
          { x: extraHeld.x, z: extraHeld.z, y: lift, act: "stagger" },
        ];
        const shotP = { eye: [-0.62, 1.8, -2.8], at: [0.85, 1.5, 5.4], fov: 64 };
        const shotHigh = { eye: [5.4, 5.0, -1.2], at: [0.85, 1.5, 5.4], fov: 56 };
        renderPanel(g, 0, "Embrace UP | Player Twin Arms + Halo t=0.82s", "embrace", { t: 0.82, x: held.x, z: held.z, heading: 0 }, baseScene(0.82, { held, extraHeld, eye: shotP.eye }), shotP, foes);
        renderPanel(g, 1, "Embrace UP | 3/4 Twin Arms + Tether t=1.08s", "embrace", { t: 1.08, x: held.x, z: held.z, heading: 0 }, baseScene(1.08, { held, extraHeld, eye: shotHigh.eye }), shotHigh, foes);
        renderPanel(g, 2, "Embrace UP | Player Supernova Bloom t=1.42s", "embrace", { t: 1.42, x: held.x, z: held.z, heading: 0 }, baseScene(1.42, { held: null, extraHeld: null, eye: shotP.eye }), shotP, []);
        renderPanel(g, 3, "Embrace UP | 3/4 Supernova 6m Nova t=1.55s", "embrace", { t: 1.55, x: held.x, z: held.z, heading: 0 }, baseScene(1.55, { held: null, extraHeld: null, eye: shotHigh.eye }), shotHigh, []);
      } else if (name === "stand") {
        const foes = [{ x: -4.2, z: 6.2 }, { x: 4.5, z: 5.8 }, { x: 0, z: 8.2 }];
        const shotP = { eye: [-0.62, 1.85, -3.4], at: [0, 1.5, 5.5], fov: 66 };
        const shotHigh = { eye: [0, 12.5, -11.5], at: [0, 0.8, 1.0], fov: 58 };
        const shotSide = { eye: [11.5, 4.2, -5.0], at: [0, 1.6, 0.5], fov: 54 };
        const sanc = { x: 0, z: 0, t: 1.8, lasts: 4, radius: 5 };
        renderPanel(g, 0, "Stand UP | Player Dual Wave + 8 Spears t=0.28s", "stand", { t: 0.28, x: 0, z: 0, heading: 0 }, baseScene(0.28, { eye: shotP.eye }), shotP, foes);
        renderPanel(g, 1, "Stand UP | High 9.5m Wave + Spears t=0.42s", "stand", { t: 0.42, x: 0, z: 0, heading: 0 }, baseScene(0.42, { eye: shotHigh.eye }), shotHigh, foes);
        renderPanel(g, 2, "Stand UP | Side 8 Light-Spears t=0.62s", "stand", { t: 0.62, x: 0, z: 0, heading: 0 }, baseScene(0.62, { eye: shotSide.eye }), shotSide, foes);
        renderPanel(g, 3, "Stand UP | Lingering Sanctuary Sigil (cast=null)", "stand", null, baseScene(1.8, { sanctuary: sanc, eye: shotHigh.eye }), shotHigh, foes);
      } else if (name === "blanket") {
        const foes = [{ x: -4.6, z: 4.0 }, { x: 4.8, z: 3.6 }];
        const shotP = { eye: [-0.62, 1.65, -3.1], at: [0, 1.35, 5.5], fov: 64 };
        const shotHigh = { eye: [0, 9.8, -8.5], at: [0, 0.6, 0.5], fov: 58 };
        const shotSide = { eye: [7.5, 3.0, -4.5], at: [0, 1.1, 0], fov: 54 };
        const shotClose = { eye: [-3.2, 2.1, -3.4], at: [0, 1.15, 0.2], fov: 52 };
        renderPanel(g, 0, "Blanket UP | Player Clear Aim + Pulse t=1.8s", "blanket", { t: 1.8, x: 0, z: 0, heading: 0 }, baseScene(1.8, { duration: 9, pulseAt: 10 + 1.55, eye: shotP.eye }), shotP, foes);
        renderPanel(g, 1, "Blanket UP | High 5.5m Cocoon + Pulse t=1.92s", "blanket", { t: 1.92, x: 0, z: 0, heading: 0 }, baseScene(1.92, { duration: 9, pulseAt: 10 + 1.55, eye: shotHigh.eye }), shotHigh, foes);
        renderPanel(g, 2, "Blanket UP | Side t=6.8s (still active in 9s!)", "blanket", { t: 6.8, x: 0, z: 0, heading: 0 }, baseScene(6.8, { duration: 9, pulseAt: 10 + 6.5, eye: shotSide.eye }), shotSide, foes);
        renderPanel(g, 3, "Blanket UP | Close 3D Star-Stitched Cloak t=4.7s", "blanket", { t: 4.7, x: 0, z: 0, heading: 0 }, baseScene(4.7, { duration: 9, pulseAt: 10 + 4.5, eye: shotClose.eye }), shotClose, foes);
      } else if (name === "collapse") {
        const foes = [{ x: -2.4, z: 8.4 }, { x: 2.6, z: 7.5 }, { x: 0.4, z: 10.6 }];
        const shotP = { eye: [-0.62, 1.85, -3.2], at: [0, 1.45, 8.0], fov: 64 };
        const shotHigh = { eye: [7.8, 7.6, -2.5], at: [0, 1.2, 8.0], fov: 58 };
        const shotHighWide = { eye: [0, 13.5, -5.5], at: [0, 0.8, 8.0], fov: 60 };
        renderPanel(g, 0, "Collapse UP | Player Event Horizon + Disk t=1.35s", "collapse", { t: 1.35, x: 0, z: 8, heading: 0 }, baseScene(1.35, { duration: 3.55, eye: shotP.eye }), shotP, foes);
        renderPanel(g, 1, "Collapse UP | 3/4 Tilted Accretion Disk t=1.75s", "collapse", { t: 1.75, x: 0, z: 8, heading: 0 }, baseScene(1.75, { duration: 3.55, eye: shotHigh.eye }), shotHigh, foes);
        renderPanel(g, 2, "Collapse UP | Wave 1 Violet-Gold Burst t=2.40s", "collapse", { t: 2.40, x: 0, z: 8, heading: 0 }, baseScene(2.40, { duration: 3.55, eye: shotHighWide.eye }), shotHighWide, foes);
        renderPanel(g, 3, "Collapse UP | Wave 2 Gold Supernova 9m t=2.84s", "collapse", { t: 2.84, x: 0, z: 8, heading: 0 }, baseScene(2.84, { duration: 3.55, eye: shotHighWide.eye }), shotHighWide, []);
      }

      out[name] = sheet.toDataURL("image/jpeg", 0.9);
    }

    for (const s of Object.values(spells)) s.dispose();
    return out;
  })()`);

  for (const [name, dataUrl] of Object.entries(results)) {
    const filePath = path.resolve(outDir, `${name}.jpg`);
    writeFileSync(filePath, bytesOf(dataUrl));
    console.log(`Captured ${filePath}`);
  }

  if (page.errors?.length) throw new Error(page.errors.join("\n"));
} finally {
  await page?.close();
  await close();
}
