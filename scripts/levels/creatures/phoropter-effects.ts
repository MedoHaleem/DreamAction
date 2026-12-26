import { Matrix4, Quaternion, Vector3 } from "three";
import { gapTo } from "../../../src/levels/minds";
import { PHOROPTER, phoropter } from "../../../src/levels/foes/phoropter";
import { ahead, type Foe, type Spot } from "../../../src/levels/world";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import { lerp, Rig, smooth } from "../../arena/creatures/rig";
import type { Thing } from "../things";
import { ease } from "./motion";
import { pose, timing } from "./phoropter-acts";
import { bones, EYE, LENSES } from "./phoropter-shape";
import { CLICKS, IDLE, LOCKS, REST } from "./phoropter-wheels";
import { cog, glints, halo, lost, ray, splinter, star, strands } from "./phoropter-things";
import { SIDES, T, TURN, voiced } from "./terror-kit";

/** What one hears of the Oculist's Rig, its light, and what is left of it. */

/** Where its five dark glasses are as the beam goes off, in its own metres, and where their light meets. */
const MODEL = new Rig(bones);
const posed = (act: string, t: number): Rig => {
  MODEL.reset();
  pose(MODEL, act, t, { act, t, time: 0, seed: 0, way: 0, speed: { ahead: 0, left: 0 } });
  return MODEL;
};
const MOUTHS = ((): Vec3[] => {
  const rig = posed("beam", PHOROPTER.shines);
  return SIDES.flatMap((s) => LENSES.flatMap(([x, y], n) => (s < 0 && n === 1 ? [] : [rig.point(`lens${s}${n}`, [s * x, y, 0.19])])));
})();
/** Above the glowing lens and beside it, so that nothing crosses the one place where it can be broken. */
const FOCUS: Vec3 = [0.22, 1.64, 0.9];
const LYING = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -Math.PI / 2);
/** How long what falls off it lies about. */
const STAYS = 2.6;

export const effects = voiced({
  who: "phoropter", timing,
  cues: {
    walk: [[0.02, "clock-tick", 0.4, 0.75], [0.19, "clock-tick", 0.36, 0.68]], idle: IDLE.map((at) => [at, "clock-tick", 0.35, 1.35] as const),
    rise: [[0, "rise", 0.7, 1.05], [0.2, "stone", 0.5, 1.4], [0.9, "clock-tick", 0.7, 1]],
    windup: [...CLICKS.map((at, i) => [at, "clock-tick", 1.05, 1.05 + 0.1 * i] as const), [LOCKS[0], "clock-tick", 1.2, 0.7], [LOCKS[1], "clock-tick", 1.3, 0.62], [LOCKS[0], "sight-in", 0.6, 1.5]],
    beam: [[PHOROPTER.shines, "mirror-shot", 1, 1.35], [PHOROPTER.shines, "crescent-shot", 0.35, 1.6]],
    rest: [...REST.map((at) => [at, "clock-tick", 0.7, 0.85] as const), [0.2, "boss-creak", 0.4, 1.7]],
    broken: Array.from({ length: 13 }, (_, i) => [0.08 + 0.011 * i * i, "clock-tick", 0.75 - 0.03 * i, 1.6 - 0.06 * i] as const),
  },
  breaks: [],
  warns(quick, foe, done) {
    // Where the line of sight will burn, a little wider the farther off, as in the rules; and the line itself, as sharp as it has him.
    const floor = (far: number, left: number): [number, number, number] => { const { x, y, z } = ahead(foe, far, left, 0.05); return [x, y, z]; };
    const wide = lerp(1.6, 1, done);
    for (const s of SIDES) quick.beam(floor(0.6, s * 0.3 * wide), floor(PHOROPTER.reach, s * 0.6 * wide), 0.02 + 0.025 * done, T.ember.color, 0.7 + done);
    quick.beam(floor(0.6, 0), floor(PHOROPTER.reach * done, 0), 0.02 + 0.03 * done, T.ember.color, 0.6 + 1.2 * done);
  },
  more: ({ thing, sound, shake }) => {
    const [rays, cores, coils, aims, rings, flashes, whites] = [thing(ray(false), 24), thing(ray(true), 4), thing(strands(), 4), thing(halo(1.5), 8), thing(halo(2.2), 12), thing(star(), 6), thing(glints(), 6)];
    const flares = thing(star({ ...T.amber, glow: 1 }), 4);
    const [splinters, lenses, cogs] = [thing(splinter(), 48), thing(lost(), 12), thing(cog(), 12)];
    const all = [rays, cores, coils, aims, rings, flashes, flares, whites, splinters, lenses, cogs];
    const [m, front] = [new Matrix4(), new Vector3(0, 0, 1)];
    const put = (one: Thing, at: Vec3, size: Vec3, turn: Quaternion): void => one.put(m.compose(new Vector3(...at), turn, new Vector3(...size)));
    const from = (foe: Foe, [x, y, z]: Vec3): Vec3 => { const p = ahead(foe, z, x, y); return [p.x, p.y, p.z]; };
    const line = (one: Thing, a: Vec3, b: Vec3, wide: number, spun = 0): void => {
      const way = new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      const long = way.length();
      if (long > 1e-3 && wide > 1e-4) put(one, a, [wide, wide, long], new Quaternion().setFromUnitVectors(front, way.divideScalar(long)).multiply(new Quaternion().setFromAxisAngle(front, spun)));
    };
    /** What has come off it: splinters fly, lenses and cogs roll away and topple. */
    let left: { x: number; y: number; z: number; way: number; t: number; kind: "splinter" | "lens" | "cog"; n: number; up: number }[] = [];
    const shed = ({ x, y, z }: Spot, heading: number, kind: "splinter" | "lens" | "cog", count: number, up: number, wait = 0): void => {
      for (let i = 0; i < count; i++) left.push({ x, y, z, way: heading + (i / count) * TURN + 0.7 * Math.sin(i * 5.3) + 0.4, t: -wait - 0.03 * i, kind, n: i, up });
    };
    const rolls = (one: (typeof left)[number]): void => {
      const { t, n, way, up } = one;
      if (t < 0) return;
      const [c, s] = [Math.cos(way), Math.sin(way)];
      if (one.kind === "splinter") {
        const [fast, high] = [1.4 + 1.5 * ((n * 0.618) % 1), 1.2 + 2 * ((n * 0.37) % 1)];
        const lands = (high + Math.sqrt(high * high + 24 * up)) / 12;
        const k = Math.min(t, lands);
        const size = 0.09 * (0.6 + 0.8 * ((n * 0.71) % 1)) * smooth(STAYS * 0.55, STAYS * 0.35, t);
        if (size > 0.002) put(splinters, [one.x + s * fast * k, one.y + Math.max(0.01, up + high * k - 6 * k * k), one.z + c * fast * k], [size, size, size], t < lands ? new Quaternion().setFromAxisAngle(new Vector3(c, 0.4, -s).normalize(), t * (7 + n % 5)) : new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), n).multiply(LYING));
        return;
      }
      // Dropped, it hops once, rolls on its edge, slower and slower, leans over and lies.
      const r = one.kind === "lens" ? 0.092 : 0.083;
      const falls = Math.sqrt(up / 6);
      const hop = t < falls ? up - 6 * t * t : 0.16 * Math.max(0, Math.sin(Math.PI * Math.min(1, (t - falls) / 0.24)));
      const far = (1 + 0.5 * (n % 3)) * 0.6 * (1 - Math.exp(-t / 0.6));
      const down = ease(0.75 + 0.12 * (n % 3), 1.25 + 0.12 * (n % 3), t);
      const wobble = 0.14 * Math.sin(t * 17) * smooth(1.1, 1.35, t) * (1 - smooth(1.35, 1.8, t));
      const bend = far * 0.9 * (n % 2 ? 1 : -1);
      const head = way + bend;
      const turn = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), head - Math.PI / 2)
        .multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -(Math.PI / 2) * down + wobble)).multiply(new Quaternion().setFromAxisAngle(front, -far / r));
      const size = smooth(STAYS, STAYS - 0.35, t);
      put(one.kind === "lens" ? lenses : cogs, [one.x + Math.sin(way + bend / 2) * far, one.y + hop + lerp(r, 0.05, down) * size, one.z + Math.cos(way + bend / 2) * far], [size, size, size], turn);
    };
    return {
      show({ w, dt }) {
        for (const one of all) one.clear();
        for (const foe of w.foes) {
          if (foe.who !== "phoropter") continue;
          const { act, t } = phoropter.doing(foe, w);
          if (t === null) continue;
          const facing = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), foe.heading);
          if (act === "windup") {
            // A ring about him that gets narrower with every glass, as an image gets sharp.
            const done = CLICKS.reduce((sum, at) => sum + ease(at - 0.1, at + 0.05, t) * 0.24, 0) + 0.28 * ease(LOCKS[0] - 0.05, LOCKS[1] + 0.05, t);
            const r = lerp(1.5, 0.36, done);
            put(aims, from(foe, [0, 0.045, Math.min(gapTo(w, foe), PHOROPTER.reach)]), [r, r, 1], LYING);
            // The prism falls into line behind its aperture, and flares.
            const flare = 0.26 * smooth(LOCKS[1] - 0.05, LOCKS[1] + 0.02, t) * (1 - smooth(LOCKS[1] + 0.05, LOCKS[1] + 0.2, t));
            if (flare > 0.004) put(flares, from(foe, posed(act, t).point("prism", [EYE[0], EYE[1], EYE[2] + 0.05])), [flare, flare, flare * 0.4], facing.clone().multiply(new Quaternion().setFromAxisAngle(front, 0.4 + t)));
            // The light gathers before the glasses in the last moment.
            const near = ease(0.66, timing.tune.windup, t);
            if (near > 0) for (const at of MOUTHS) line(rays, from(foe, at), from(foe, [lerp(at[0], FOCUS[0], near), lerp(at[1], FOCUS[1], near), lerp(at[2], FOCUS[2], near)]), 0.007 * near);
          }
          const since = t - PHOROPTER.shines;
          if (act === "beam" && since < 0.2) {
            const thin = since < 0 ? 0.35 : 1 - 0.8 * smooth(0.06, 0.2, since);
            for (const at of MOUTHS) line(rays, from(foe, at), from(foe, FOCUS), 0.02 * thin);
            const quiver = 1 + 0.25 * Math.sin(since * 190);
            put(flashes, from(foe, FOCUS), Array(3).fill((0.12 + 0.42 * (since < 0 ? 0 : thin)) * quiver) as unknown as Vec3, facing.clone().multiply(new Quaternion().setFromAxisAngle(front, since * 3)));
            if (since >= 0) {
              const end: Vec3 = [0, 0.95, PHOROPTER.reach];
              // A thin white ray, and the light of the five glasses that winds itself about it.
              line(cores, from(foe, FOCUS), from(foe, end), 0.02 * thin * quiver);
              line(coils, from(foe, FOCUS), from(foe, end), 0.062 * thin, since * 22);
              // Rings run out along it, as wide as the glasses were.
              for (let i = 0; i < 4; i++) {
                const k = smooth(0, 0.24, since - i * 0.012) * (0.25 + 0.2 * i);
                const r = 0.16 * (1 - 0.15 * i) * thin;
                if (k > 0 && r > 0.004) put(rings, from(foe, [lerp(FOCUS[0], end[0], k), lerp(FOCUS[1], end[1], k), lerp(FOCUS[2], end[2], k)]), [r, r, 1], facing);
              }
            }
          }
          if (act === "broken" && t < 0.42) {
            const [k, thin] = [smooth(0, 0.3, t), 1 - smooth(0.06, 0.32, t)];
            if (thin > 0) for (const [much, by] of [[1.5, 0.3], [0.9, -0.5]] as const) put(flashes, from(foe, [0, 1.35, 0.3]), Array(3).fill(much * (0.5 + 0.7 * k) * thin) as unknown as Vec3, facing.clone().multiply(new Quaternion().setFromAxisAngle(front, by + t)));
            for (const [back, much] of [[0, 1], [0.09, 0.82]] as const) { const [r, high] = [0.3 + (PHOROPTER.flash.r - 0.3) * ease(back - 0.12, 0.3 + back, t) * much, 0.2 * much * (1 - smooth(0.16, 0.42, t))]; if (high > 0.004) put(whites, from(foe, [0, 0, 0]), [r, r, high], LYING); }
          }
        }
        left = left.filter((one) => (one.t += dt) < STAYS).slice(-60);
        left.forEach(rolls);
        for (const one of all) one.show();
      },
      happen(event) {
        // Its blow is light: no dust springs from the floor.
        if (event.kind === "attack" && event.blow && event.who === "phoropter") {
          shake(0.55);
          return true;
        }
        if (event.kind === "own" && event.what === "phoropter breaks") {
          shed({ x: event.x, y: event.y - 1, z: event.z }, 0, "splinter", 16, 1.3);
          sound("mirror-bounce", event, 1.1, 1.2);
          sound("weak", event, 1, 0.9);
          sound("embrace-burst", event, 0.5, 1.5);
          return true;
        }
        if (event.kind !== "fall" || event.who !== "phoropter" || event.by === "embrace") return undefined;
        shed(event, event.heading, "lens", 3, 0.75, 0.3);
        shed(event, event.heading + 1, "cog", 3, 0.6, 0.36);
        shed(event, event.heading, "splinter", 7, 0.7, 0.38);
        sound("mirror-bounce", event, 0.6, 0.8);
        return undefined;
      },
    };
  },
});
