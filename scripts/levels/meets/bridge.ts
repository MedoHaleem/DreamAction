import type * as THREE from "three";
import { Quaternion } from "three";
import { RIVER as R } from "../../../src/levels/meets/bridge";
import { createHerd } from "../../arena/creatures/herd";
import { createDome } from "../../arena/midnight/scene-dome";
import { createStrokes } from "../../arena/midnight/scene-strokes";
import type { Creature, Moment } from "../../arena/creatures/rig";
import { creature as leviathan } from "../creatures/leviathan";
import { staging } from "../places/bridge-weather";
import { createBed } from "./bridge-bed";
import { body, course, LONG } from "./bridge-body";
import { eye, gaze } from "./bridge-eye";
import { domeAt, lightAt, LIT, moodAt, paletteAt } from "./bridge-light";
import { actsAt, CUTS, shotAt } from "./bridge-shots";
import { bagAt, bodyAt, breathesAt, eyeAt, faceAt, levelAt, neckAt, waveAt, weatherAt } from "./bridge-stage";
import { createSpray } from "./bridge-spray";
import { paintRiver } from "./bridge-strokes";
import { createWall } from "./bridge-wall";
import { held, mix, smooth, soft } from "./camera";
import type { Meet } from "./meet";

/** The storm holds its breath, the river goes, and what lay under it gets up with all of the water: the Leviathan. */
const STILL: Moment = { act: "idle", t: 0, time: 0, seed: 0, way: 1, speed: { ahead: 0, left: 0 } };

/** How full the bag under its chin is: slack, it leaves the face to the eyes and the teeth. And what its face does. */
const look = { full: 1, straight: 0, nod: 0, jaw: null as number | null, burns: 1 };
const [LEVEL, turned] = [new Quaternion(), new Quaternion()];
const guest: Creature = { ...leviathan, pose(rig, act, t, moment) {
  leviathan.pose(rig, act, t, moment);
  rig.size("pouch", look.full);
  const head = rig.turns[rig.at("head")]!;
  head.slerp(LEVEL, look.straight).multiply(turned.set(Math.sin(look.nod / 2), 0, 0, Math.cos(look.nod / 2)));
  if (look.jaw !== null) rig.turn("jaw", (look.jaw - 1) * 0.4);
}, glow(act, t, moment) {
  // As bright as in the fight it would be a flat disc this near.
  const own = leviathan.glow(act, t, moment);
  return { ...own, weak: own.weak * look.burns };
} };

export const meet: Meet = {
  plan: {
    cuts: CUTS, shot: shotAt, stare: actsAt, score: "meet-leviathan",
    title: {
      word: "THE LEVIATHAN", from: R.name + 0.12, color: "#eafff6", shine: "#1d8f86", line: "#ff5a2e", order: "left", waits: 0.025, takes: 0.42,
      flash: "radial-gradient(circle at 62% 34%, #ffffff 0 9%, #a8f2e2 38%, #1d6f70cc 78%, #0000)",
      // They come up out of the water, blurred by it, and the waves go on through them until it is calm.
      letter(k, i, _count, t) {
        const [up, calm] = [1 - (1 - k) ** 3, Math.exp(-Math.max(0, t - 0.1) * 1.9)];
        const rocks = Math.sin(i * 0.85 - t * 9) * calm;
        return {
          opacity: smooth(0, 0.45, k), filter: k < 1 ? `blur(${(7 * (1 - k) ** 1.5).toFixed(2)}px)` : "",
          transform: `translateY(${(0.85 * (1 - up) + 0.2 * rocks).toFixed(3)}em) rotate(${(7 * Math.cos(i * 0.85 - t * 9) * calm).toFixed(2)}deg) skewX(${(14 * (1 - up) * Math.sin(i * 1.7 + t * 14)).toFixed(2)}deg) scaleY(${(1 + 0.5 * (1 - up)).toFixed(3)})`,
        };
      },
    },
    curtain: {
      // In the held breath the bars draw together, and the wave tears them open.
      squeeze: (t) => 0.5 * soft(R.breath, R.wave - 0.2, t) * (1 - smooth(R.wave, R.wave + 0.12, t)),
      flash: (t) => (t < R.flash ? 0 : 0.8 * Math.exp(-(t - R.flash) * 18)),
    },
  },
  create(kit) {
    const { view } = kit;
    const [bed, wall] = [createBed(kit), createWall(view)];
    const [bodies, eyes, necks] = [createHerd(view, body, 3), createHerd(view, eye, 1), createHerd(view, guest, 1)];
    const layers = [createStrokes(view), createStrokes(view), createStrokes(view)] as const;
    const air = createSpray(view);
    const dome = createDome(view, { hot: LIT, heading: 3.33, up: 0.25 });
    // Its colours may only be told when it is made; these change on the way.
    const colors = ((view.scene.children.at(-1) as THREE.Mesh).material as THREE.RawShaderMaterial).uniforms.uViolet!.value as THREE.Vector3[];
    // Drawn once while the page opens, so that nothing has to be made ready when it is needed.
    for (const one of [bodies, eyes, necks]) one.show();
    // And each part of the scene is gone through once, for the same reason.
    for (let t = 0.1; t < R.ends; t += 0.55) paintRiver({ water: layers[0].strokes, spray: layers[1].strokes, light: layers[2].strokes, air: air.spray }, { t, clock: t, hero: { x: 0, y: 0, z: 0 }, lens: [0, 0, 0] });
    for (const { strokes } of layers) strokes.clear();
    air.spray.count = 0;
    staging.at = weatherAt;
    return {
      show({ t, clock, hero, eye: lens }) {
        const weather = weatherAt(t);
        for (const one of [bodies, eyes, necks]) one.clear();
        bed.show(t, levelAt(t), weather.burns, held(t - R.wave));
        wall.show(waveAt(t));
        const lies = bodyAt(t);
        const heaves = breathesAt(t);
        if (lies) for (let i = 0; i < 3; i++) {
          Object.assign(course, { path: lies.path, far: lies.far - i * (LONG - 0.5) * lies.size, size: lies.size * (1 + 0.07 * heaves), nose: i === 0 ? lies.nose : 0, low: lies.low });
          bodies.add({ x: 0, z: 0, heading: 0 }, { ...STILL, reach: lies.fins * (0.9 + 0.12 * Math.sin(clock * 3 + i)) });
        }
        if (t > R.below - 0.2 && t < R.breath) {
          const opens = smooth(R.opens, R.opens + 0.16, t) * (1 - 0.85 * Math.exp(-(((t - R.opens - 0.5) / 0.05) ** 2)));
          // It looks about, and then at him.
          const finds = soft(R.opens + 0.35, R.opens + 0.6, t);
          // Under closed lids it lies straight, or it would show through them.
          Object.assign(gaze, { open: opens, x: mix(0.5, -0.15, finds) * opens, z: mix(0.9, 0.4, finds) * opens });
          const [x, y, z] = eyeAt(t);
          eyes.add({ x, y: y + 0.9 + 0.12 * heaves, z, heading: Math.PI / 2, scale: 1 + 0.07 * heaves }, { ...STILL, seed: 1 });
        }
        Object.assign(look, { full: bagAt(t), burns: mix(0.17, 1, smooth(R.yields, R.stands - 0.1, t)) }, faceAt(t));
        const neck = neckAt(t);
        if (neck) necks.add({ ...neck, scale: neck.size }, { ...STILL, act: "arrive", t: neck.t, time: clock, seed: -7 });
        for (const one of [bodies, eyes, necks]) one.show();
        const mood = moodAt(t);
        kit.mood?.(mood.towards, mood.k);
        paletteAt(t).forEach((color, i) => colors[i]!.set(...color));
        dome.show(domeAt(t));
        for (const { strokes } of layers) strokes.clear();
        air.spray.count = 0;
        paintRiver({ water: layers[0].strokes, spray: layers[1].strokes, light: layers[2].strokes, air: air.spray }, { t, clock, hero, lens });
        for (const one of layers) one.show();
        air.show(lens, lightAt(t));
      },
      hide() {
        bed.show(0, null, () => 1, 0);
        wall.show(null);
        dome.show(null);
        air.spray.count = 0;
        air.show([0, 0, 0]);
        for (const one of [bodies, eyes, necks]) {
          one.clear();
          for (const mesh of one.meshes) mesh.visible = false;
        }
        for (const one of layers) {
          one.strokes.clear();
          one.show();
        }
      },
    };
  },
};
