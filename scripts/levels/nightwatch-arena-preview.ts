import { HERO, type Hero } from "../../src/arena/banisher";
import { WEAPONS } from "../../src/arena/weapons";
import type { CameraShot } from "../../src/ui/campaign/town/motion";
import { createView } from "../../src/ui/campaign/town/view";
import { createBoxes } from "../arena/boxes";
import { createHerd } from "../arena/creatures/herd";
import { createGunman } from "../arena/gunman";
import { creature as nightwatch } from "./creatures/nightwatch";
import { stareOf } from "./meets/hero";
import { bakeField, raise, readyMood, setField, setMood, setSky, takeMood } from "./mood";
import { buildSanctum, createSanctumRuntime } from "./places/nightwatch-arena";
import { SANCTUM, SANCTUM_MOOD } from "./places/nightwatch-arena-kit";
import { createQuarksStage } from "../arena/vfx/pool";
import { createThing, type Kit, quickOf } from "./things";

/**
 * Interactive + headless preview page for the Stage 3 Boss Arena ("The Flooded Shaft-Well").
 * Renders the modular Sanctum PaintMesh, reflective mirror water, gallery sconces & halos,
 * the Banisher standing on the broken foreground jetty, and The Night Watch on its watch-dial plinth.
 */

export function makeCutsceneHero(): Hero {
  const { x, z, heading } = SANCTUM.hero;
  return {
    x,
    z,
    was: { x, z },
    vx: 0,
    vz: 0,
    yaw: heading,
    pitch: 0,
    aiming: false,
    sprinting: false,
    diving: null,
    diveBar: 1,
    health: HERO.health,
    weapon: "lamplighter",
    shots: WEAPONS.lamplighter.shots,
    rounds: {
      lamplighter: WEAPONS.lamplighter.shots,
      crescent: WEAPONS.crescent.shots,
      telescope: WEAPONS.telescope.shots,
      nightlight: WEAPONS.nightlight.shots,
      toy: WEAPONS.toy.shots,
      mirror: WEAPONS.mirror.shots,
    },
    drawing: 0,
    cool: 0,
    reloading: 0,
    dodging: null,
    dodgeWait: 0,
    step: "back",
    dx: 0,
    dz: 0,
    safe: 0,
    lucidity: 6,
    casting: null,
    tangled: 0,
    bound: 0,
  };
}

export async function openNightwatchArenaPreview(root: HTMLElement): Promise<void> {
  const view = await createView();
  if (!view) throw new Error("This browser has no WebGL 2");
  readyMood(view);

  const built = buildSanctum();
  const boxes = createBoxes(view);
  const quick = quickOf(boxes);

  // Build static arena mesh + lightmap + swirling Starry Night sky & full moon
  view.elsewhere({ mesh: built.mesh, lamps: [], walls: [], river: false })(true);
  setField(view, bakeField(built.lamps, [], built.bounds, built.storeys));
  setMood(view, SANCTUM_MOOD);
  setSky(view, SANCTUM_MOOD.sky);

  const kit: Kit = {
    view,
    level: {} as Kit["level"],
    root,
    thing: (mesh, most) => createThing(view, mesh, most),
    quick,
    vfx: createQuarksStage(view.vfx),
    burst: () => {},
    sound: () => {},
    shake: () => {},
  };

  const runtime = createSanctumRuntime(kit, built);
  const him = await raise(view, () => createGunman(view));
  const bossHerd = createHerd(view, nightwatch, 1);

  takeMood(view);
  await view.warmUp();
  root.prepend(view.canvas);

  const hero = makeCutsceneHero();
  const hud = root.querySelector<HTMLElement>("#hud")!;

  // Compute arena mesh triangle count & world bounds
  const verts = built.mesh.data.length / 14;
  const triangles = Math.round(verts / 3);
  const bounds = { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity, minZ: Infinity, maxZ: -Infinity };
  for (let i = 0; i < built.mesh.data.length; i += 14) {
    const [x, y, z] = [built.mesh.data[i]!, built.mesh.data[i + 1]!, built.mesh.data[i + 2]!];
    if (x < bounds.minX) bounds.minX = x;
    if (x > bounds.maxX) bounds.maxX = x;
    if (y < bounds.minY) bounds.minY = y;
    if (y > bounds.maxY) bounds.maxY = y;
    if (z < bounds.minZ) bounds.minZ = z;
    if (z > bounds.maxZ) bounds.maxZ = z;
  }

  let still = false;
  let [yaw, pitch, radius] = [0.22, 0.24, 15.5];
  let dragging = false;
  view.canvas.addEventListener("pointerdown", (e) => {
    dragging = true;
    view.canvas.setPointerCapture(e.pointerId);
  });
  view.canvas.addEventListener("pointerup", () => (dragging = false));
  view.canvas.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    yaw -= e.movementX * 0.007;
    pitch = Math.max(-0.35, Math.min(1.25, pitch + e.movementY * 0.006));
  });
  view.canvas.addEventListener("wheel", (e) => {
    radius = Math.max(4, Math.min(26, radius * Math.exp(e.deltaY * 0.001)));
    e.preventDefault();
  }, { passive: false });

  const renderShot = (shot: CameraShot, t: number, showCharacters = true): void => {
    boxes.clear();
    bossHerd.clear();
    view.feet.forEach((f) => f.set(0, 0, 0, 0));

    runtime.water.show(t, 0.95 + 0.15 * Math.sin(t * 2.4));
    runtime.mist.show(t, 1.0);

    if (showCharacters) {
      him.made.setVisible(true);
      him.y = SANCTUM.hero.y;
      const stare = stareOf(5.0, { x: SANCTUM.hero.x, y: SANCTUM.hero.y, z: SANCTUM.hero.z, yaw: SANCTUM.hero.heading }, t, { stages: 1.4, ends: 15.6 }, {
        looks: [SANCTUM.boss.x, 3.1, SANCTUM.boss.z],
        wind: 0.35,
        blows: Math.PI,
      });
      him.made.show(hero, { x: SANCTUM.hero.x, z: SANCTUM.hero.z }, 0, t, 1 / 60, stare);

      bossHerd.add({ x: SANCTUM.boss.x, y: SANCTUM.boss.y, z: SANCTUM.boss.z, heading: SANCTUM.boss.heading }, {
        act: "idle",
        t: t % 8,
        time: t,
        seed: 1,
        way: 0,
        speed: { ahead: 0, left: 0 },
      });
      view.feet[0]!.set(SANCTUM.hero.x, SANCTUM.hero.z, 0.65, SANCTUM.hero.y);
      view.feet[1]!.set(SANCTUM.boss.x, SANCTUM.boss.z, 2.2, SANCTUM.boss.y);
    } else {
      him.made.setVisible(false);
    }

    bossHerd.show();
    boxes.show();
    view.draw(shot, t, 0);
  };

  const fit = (): void => view.resize(Math.round(innerWidth * devicePixelRatio), Math.round(innerHeight * devicePixelRatio), 1);
  addEventListener("resize", () => !still && fit());
  fit();

  let clock = 0;
  let last = 0;
  const loop = (now: number): void => {
    requestAnimationFrame(loop);
    if (still) return;
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0);
    last = now;
    clock += dt;
    hud.textContent = `Stage 3 Sanctum Arena · ${triangles.toLocaleString()} tris · ${built.lamps.length} lamps`;
    renderShot({
      eye: [Math.sin(yaw) * Math.cos(pitch) * radius, Math.max(0.5, 2.4 + Math.sin(pitch) * radius), Math.cos(yaw) * Math.cos(pitch) * radius - 2],
      at: [0, 3.0, 2.0],
      fov: 54,
    }, clock, true);
  };
  requestAnimationFrame(loop);

  Object.assign(window, {
    arenaPreview: {
      ready: true,
      metrics: () => ({
        triangles,
        lamps: built.lamps.length,
        halos: built.halos.length,
        bounds,
        heroAt: SANCTUM.hero,
        bossAt: SANCTUM.boss,
        waterY: SANCTUM.waterY,
      }),
      shoot(eye: [number, number, number], at: [number, number, number], fov = 52, width = 640, height = 420, t = 2.4, chars = true): string {
        still = true;
        view.resize(width, height, 1);
        renderShot({ eye, at, fov }, t, chars);
        return view.canvas.toDataURL("image/png");
      },
    },
  });
}
