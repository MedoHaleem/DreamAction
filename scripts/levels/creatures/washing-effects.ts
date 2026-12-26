import * as THREE from "three";
import type { V3 } from "../../../src/arena/fight";
import { WASHING, washing } from "../../../src/levels/foes/washing";
import { footing } from "../../../src/levels/ground";
import { ahead, type Foe, smooth } from "../../../src/levels/world";
import { FINE_STROKES, hex, PaintMesh, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Creature, facet, Rig, strike } from "../../arena/creatures/rig";
import type { Effects } from "../things";
import { armName, armWay, INK, SLEEVE } from "./washing-shape";

/** Nobody took Washing in, and it is still wet: it drips, slaps like wet cloth, and its pegs rattle over the rope. */

type Cue = readonly [second: number, sound: string, loud: number, pace: number];
const [RUSTLE, SLAP, WOOD] = ["dodge", "boss-snap", "weapon-switch"];
const CUES: Readonly<Record<string, readonly Cue[]>> = {
  rise: [[0.13, WOOD, 0.9, 1.5], [0.36, RUSTLE, 1.1, 0.8], [0.5, SLAP, 0.55, 1.5]],
  wake: [[0.02, "boss-creak", 0.8, 1.9], [0.28, RUSTLE, 0.8, 0.7], [0.5, WOOD, 1, 1.4], [0.56, WOOD, 1, 1.7], [0.64, SLAP, 0.7, 1.2]],
  // Drawn in, and then open with one clap: the clap is the warning.
  windup: [[0.02, RUSTLE, 0.8, 1.3], [0.3, SLAP, 1.1, 0.85], [0.42, "boss-creak", 0.9, 1.5]],
  wrap: [[0.02, RUSTLE, 1.4, 0.65]],
  hug: [[0.12, "boss-creak", 0.9, 1.3], [0.46, "boss-creak", 0.9, 1.45], [0.8, "boss-creak", 0.9, 1.6]],
  tangle: [[0.1, RUSTLE, 0.9, 1.1], [0.42, RUSTLE, 0.8, 1.3], [0.72, "boss-free", 0.5, 1.7]],
  // The sleeve is wrung before it flies.
  coil: [[0.12, RUSTLE, 0.7, 1.5], [0.26, "boss-creak", 1.1, 1.8], [0.44, "boss-creak", 0.9, 2.2]],
  lash: [[0.04, "slash", 1.2, 0.8]],
  slack: [[0.24, SLAP, 0.35, 1.9]],
  climb: [[0.16, RUSTLE, 0.7, 1.2], [0.36, RUSTLE, 0.8, 0.9]],
  flinch: [[0.01, SLAP, 0.4, 2]],
  wince: [[0.01, SLAP, 0.4, 1.7]],
  stagger: [[0.01, WOOD, 1.2, 1.2], [0.36, "boss-slump", 0.8, 1.6], [1.5, RUSTLE, 0.7, 0.9]],
};
const [WATER, WET] = [hex("#9fc4e8"), hex("#38509c")];

/** What a drop leaves on the floor. */
function thePatch(): PaintMesh {
  const mesh = new PaintMesh();
  const id = mesh.freshId();
  const rim = Array.from({ length: 9 }, (_, i): Vec3 => {
    const turn = (i / 9) * Math.PI * 2;
    const r = 0.085 * (0.75 + 0.45 * Math.abs(Math.sin(i * 2.7)));
    return [Math.sin(turn) * r, 0, Math.cos(turn) * r * 0.85];
  });
  for (let i = 0; i < 9; i++) facet(mesh, [0, 0.002, 0], rim[i]!, rim[(i + 1) % 9]!, { color: WET, id, map: FINE_STROKES });
  return mesh;
}
interface Drop {
  x: number;
  y: number;
  z: number;
  size: number;
  born: number;
}
const [MOST, DRIES] = [90, 3.2];
interface Heard {
  act: string;
  t: number;
  /** Metres since its pegs last clicked over the rope, and seconds since it last dripped. */
  went: number;
  dry: number;
}
const LAST = SLEEVE.length - 1;

export const effectsOf = (creature: Creature): Effects => ({ thing, quick, burst, sound, shake }) => {
  const rig = new Rig(creature.bones);
  const patch = thing(thePatch(), MOST);
  const heard = new Map<number, Heard>();
  const trails = new Map<number, V3[]>();
  let drops: Drop[] = [];
  const place = new THREE.Matrix4();
  const [spin, where, size] = [new THREE.Quaternion(), new THREE.Vector3(), new THREE.Vector3()];

  /** Where its sleeve ends now, just past the cuff. */
  const cuffOf = (foe: Foe, act: string, t: number, time: number, side: 1 | -1): V3 => {
    strike(creature, rig, { act, t, time, seed: foe.id, way: foe.way, speed: { ahead: 0, left: 0 } });
    const [x, y, z] = SLEEVE[LAST]!;
    const way = armWay(side, LAST);
    const [left, up, forth] = rig.point(armName(side, LAST), [side * x + way[0] * 0.05, y + way[1] * 0.05, z + way[2] * 0.05]);
    const at = ahead(foe, forth, left, up);
    return [at.x, at.y, at.z];
  };

  return {
    show({ w, k, dream, dt }) {
      const mine = w.foes.filter(({ who }) => who === "washing");
      for (const id of heard.keys()) if (!mine.some((foe) => foe.id === id)) {
        heard.delete(id);
        trails.delete(id);
      }
      drops = drops.filter(({ born }) => dream >= born && dream - born < DRIES);
      patch.clear();
      for (const { x, y, z, size: wide, born } of drops) {
        const age = dream - born;
        const r = wide * smooth(0, 0.12, age) * (1 - smooth(DRIES * 0.4, DRIES, age));
        patch.put(place.compose(where.set(x, y + 0.012, z), spin, size.set(r, 1, r)));
      }
      patch.show();
      for (const foe of mine) {
        const { act, t } = washing.doing(foe, w);
        const last = heard.get(foe.id);
        const same = last?.act === act;
        // After a flinch it goes on with what it was at, and is not heard from the beginning.
        const from = same ? last.t : t !== null && t > 0.1 ? t - dt : -1e-3;
        const now = t ?? (same ? last.t : 0) + dt;
        for (const [when, name, loud, pace] of CUES[act.replace(" right", "")] ?? []) if (from < when && now >= when) sound(name, foe, loud, pace);
        const speed = Math.hypot(foe.vx, foe.vz);
        const one: Heard = { act, t: now, went: (last?.went ?? 0) + speed * dt, dry: (last?.dry ?? 0) + dt };
        heard.set(foe.id, one);
        if (act === "slide" && speed > 1 && one.went > 0.42) {
          one.went = 0;
          // The faster, the higher and louder: he hears how near it is before he looks.
          sound(WOOD, { x: foe.x, y: foe.y + WASHING.hold, z: foe.z }, 0.25 + 0.05 * speed, 1.5 + 0.12 * speed);
        }
        const seen: Foe = { ...foe, x: foe.was.x + (foe.x - foe.was.x) * k, y: foe.was.y + (foe.y - foe.was.y) * k, z: foe.was.z + (foe.z - foe.was.z) * k };
        // It is wet through. The one that hangs still among dry sheets drips as well: who looks at the floor knows.
        if (one.dry > (foe.own.hangs ? 0.5 : 0.32)) {
          one.dry = 0;
          const turn = dream * 7.3 + foe.id;
          const at = ahead(seen, 0.3 * Math.cos(turn), 0.4 * Math.sin(turn), 0.05);
          const floor = footing(w, at);
          const under = floor?.y ?? 0;
          // A floor that moves would leave its marks behind.
          if (floor && floor.floor.mover === undefined && at.y - under < 1.6) {
            drops.push({ x: at.x, y: under, z: at.z, size: 0.7 + 0.5 * Math.abs(Math.sin(turn * 3)), born: dream + Math.max(0, at.y - under) * 0.2 });
            if (drops.length > MOST) drops.shift();
          }
          burst([at.x, at.y, at.z], 1, WATER, 0.35, 0.035, 9);
        }
        const lashes = act.startsWith("lash");
        if (act.startsWith("coil") || (lashes && now < WASHING.lash.swings[1])) {
          // How far the sleeve will reach lies on the floor, on the side it comes from first.
          const grows = lashes ? 1 : smooth(0.12, 0.5, now);
          const under = footing(w, foe)?.y ?? w.hero.y;
          const { wide, reach } = WASHING.lash;
          const [first, second] = [foe.heading + foe.side * wide, foe.heading + foe.side * (wide - 2 * wide * grows)];
          quick.hoop([seen.x, under + 0.03, seen.z], reach, 0.05, INK.ember, 1.6 + 0.8 * (lashes ? 1 : smooth(0.45, 0.62, now)), 22, Math.min(first, second), Math.max(first, second));
        }
        if (!lashes || now > 0.3) {
          trails.delete(foe.id);
          continue;
        }
        if (now < 0.1) continue;
        const trail = trails.get(foe.id) ?? [];
        trail.push(cuffOf(seen, act, now, dream, act === "lash" ? 1 : -1));
        while (trail.length > 7) trail.shift();
        trails.set(foe.id, trail);
        for (let i = 1; i < trail.length; i++) {
          const fresh = i / (trail.length - 1);
          quick.beam(trail[i - 1]!, trail[i]!, 0.045 * fresh, INK.ember, 2 * fresh);
        }
      }
    },
    happen(event, w) {
      if (event.kind === "rise" || event.kind === "windup" || event.kind === "lunge") return event.who === "washing";
      if (event.kind === "fall" && event.who === "washing") {
        // Its peg springs off, and what was in it goes out like a breath.
        sound(WOOD, event, 1.3, 1.1);
        sound("boss-free", event, 0.6, 1.3);
        burst([event.x, event.y + 1.1, event.z], 4, INK.amber, 3, 0.07, 6);
        burst([event.x, event.y + 0.8, event.z], 8, INK.white, 2.2, 0.1, 1.5);
        return false;
      }
      if (event.kind !== "own" || !event.what.startsWith("washing-")) return false;
      const at: V3 = [event.x, event.y, event.z];
      const hero: V3 = [w.hero.x, w.hero.y + 1.1, w.hero.z];
      switch (event.what.slice("washing-".length)) {
        case "hooks":
          sound(WOOD, event, 1, 1.3);
          sound(WOOD, event, 0.8, 1.8);
          burst(at, 3, INK.rope, 1.4, 0.04, 6);
          break;
        case "wraps":
          sound("boss-snared", event, 1.2, 1.1);
          sound(SLAP, event, 1.2, 0.7);
          burst(hero, 7, WATER, 2.6, 0.05, 8);
          burst(hero, 4, INK.white, 2, 0.09, 2);
          shake(0.3);
          break;
        case "torn":
          sound("slash", event, 1.3, 1.4);
          sound("boss-free", event, 1, 1.4);
          burst(hero, 9, INK.white, 3.2, 0.11, 2);
          burst(hero, 5, INK.red, 3.2, 0.09, 2.5);
          break;
        case "tangles":
          sound(RUSTLE, event, 1, 0.9);
          burst([at[0], at[1] + 0.9, at[2]], 4, WATER, 2.4, 0.045, 8);
          break;
        case "cracks":
          sound(SLAP, event, 1.3, 1.15);
          burst(at, 5, WATER, 3.4, 0.045, 7);
          break;
        case "hits":
          sound("boss-slump", event, 0.8, 2);
          burst(at, 5, INK.red, 2.6, 0.08, 3);
          burst(at, 5, WATER, 3, 0.05, 7);
          shake(0.25);
          break;
        case "falls":
          sound("boss-creak", event, 1.2, 2.3);
          burst([at[0], at[1] + 1.05, at[2]], 4, INK.amber, 2.6, 0.06, 5);
          break;
        default:
          sound("boss-creak", event, 0.6, 2);
      }
      return true;
    },
  };
};
