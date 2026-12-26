import { Matrix4, Vector3 } from "three";
import { EYEWALL, eyewall } from "../../../src/levels/foes/eyewall";
import { ahead, type Foe, headingTo, turnTo } from "../../../src/levels/world";
import { PaintMesh, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { facet, smooth } from "../../arena/creatures/rig";
import { drift } from "./motion";
import { paint, SIDES, T, type Timing, TURN, voiced } from "./terror-kit";

/** What the Stare-Wall sounds like, what of its stare can be seen in the air, and the scraps that come off it. */

export const timing: Timing = { tune: eyewall.tune, gait: "drift", strike: "stare", gather: 0.55, hits: EYEWALL.stares, broken: EYEWALL.broken, round: 2.2 };
const HALF = EYEWALL.half + 0.03;

/** An eye in light, half a metre to each side, laid down in a few strokes that run out thin: this is what flies at him. */
function gaze(): PaintMesh {
  const mesh = new PaintMesh();
  const stroke = (count: number, at: (k: number) => readonly [x: number, y: number], thick: number, glow: number): void => {
    const look = { ...T.ember, glow };
    const side = (n: number, s: number): Vec3 => {
      const k = n / count;
      const [[x, y], [px, py], [qx, qy]] = [at(k), at(Math.max(0, k - 0.02)), at(Math.min(1, k + 0.02))];
      const long = Math.hypot(qx - px, qy - py) || 1;
      const w = s * thick * Math.sin(Math.PI * (0.03 + 0.94 * k)) ** 0.8 * (0.85 + 0.15 * Math.sin(n * 2.6));
      return [x - ((qy - py) / long) * w, y + ((qx - px) / long) * w, 0];
    };
    for (let n = 0; n < count; n++) for (const [p, q, u] of [[side(n, -1), side(n + 1, -1), side(n + 1, 1)], [side(n, -1), side(n + 1, 1), side(n, 1)]] as [Vec3, Vec3, Vec3][]) { facet(mesh, p, q, u, look); facet(mesh, p, u, q, look); }
  };
  const arch = (x: number, high: number): number => high * Math.max(0, 1 - x * x) ** 0.8;
  stroke(12, (k) => { const x = k * 2.16 - 1.12; return [x * 0.5, Math.abs(x) > 1 ? -0.03 : arch(x, 0.25)]; }, 0.024, 1.6);
  stroke(9, (k) => { const x = k * 1.7 - 0.78; return [x * 0.5, -arch(x, 0.19)]; }, 0.012, 1.2);
  stroke(7, (k) => { const x = k * 1.3 - 0.7; return [x * 0.48, arch(x, 0.27) + 0.075]; }, 0.009, 0.9);
  // Its iris is not closed, and winds inwards.
  stroke(13, (k) => { const a = k * 1.35 * TURN + 0.6; const r = 0.155 - 0.075 * k; return [Math.cos(a) * r, 0.02 + Math.sin(a) * r]; }, 0.02, 1.5);
  return mesh;
}
/** A torn scrap of the paper, dark on one side and pale on the other. */
function scrap(): PaintMesh {
  const mesh = new PaintMesh();
  const [a, b, c, d, e]: Vec3[] = [[-0.5, -0.3, 0.05], [0.35, -0.42, -0.08], [0.55, 0.2, 0.1], [0, 0.5, -0.05], [-0.42, 0.22, 0.12]];
  for (const [p, q, r] of [[a, b, c], [a, c, d], [a, d, e]] as [Vec3, Vec3, Vec3][]) { facet(mesh, p, q, r, paint("#dccba9")); facet(mesh, p, r, q, paint("#30333f")); }
  return mesh;
}
interface Scrap { x: number; y: number; z: number; vx: number; vy: number; vz: number; floor: number; t: number; lasts: number; size: number; seed: number }
/** In the fan of its stare: how far to the side of its middle, how high, and how late. */
const FAN = [[0, 1.35, 0], [-0.5, 1.15, 0.02], [0.5, 1.2, 0.02], [-0.9, 1.4, 0.05], [0.9, 1.35, 0.05], [-0.25, 0.75, 0.07], [0.28, 1.75, 0.07]] as const;

export const effects = voiced({
  who: "eyewall", timing,
  cues: {
    drift: [[0.2, "blanket-cast", 0.22, 0.6], [1.3, "blanket-end", 0.18, 0.7]], idle: [[1.2, "blanket-end", 0.14, 0.6]],
    rise: [[0, "rise", 0.7, 1.1], [0.1, "boss-sweep", 0.6, 1.3]], windup: [[0, "blanket-end", 1, 0.62], [0.12, "boss-creak", 0.5, 1.5], [0.46, "slash", 0.8, 0.8], [0.55, "sight-in", 1, 0.75]],
    stare: [[0, "wave", 0.8, 1.2], [0.1, "embrace-call", 0.9, 0.62], [0.2, "blanket-end", 0.6, 1.3]], rest: [[0.1, "blanket-cast", 0.6, 0.9], [0.6, "blanket-end", 0.4, 0.9]],
    broken: [[0.06, "clock-tick", 0.8, 1.5], [0.18, "clock-tick", 0.8, 1.4], [0.32, "clock-tick", 0.7, 1.2], [0.42, "stone", 0.5, 1.3], [0.8, "blanket-end", 0.4, 1.2], [1.14, "blanket-end", 0.4, 1.3], [1.4, "blanket-cast", 0.8, 0.75]],
  },
  breaks: [[0, "boss-whirl", 1, 1.4], [0, "blanket-end", 1, 1.3]],
  more: ({ quick, thing }) => {
    const [eyes, paper] = [thing(gaze(), FAN.length * 4), thing(scrap(), 64)];
    const [m, turn, size] = [new Matrix4(), new Matrix4(), new Vector3()];
    let scraps: Scrap[] = [];
    let count = 0;
    const sheds = (at: { x: number; y: number; z: number }, many: number, fast: number): void => {
      for (let i = 0; i < many && scraps.length < 60; i++) {
        const n = ++count * 2.39996;
        const wide = 0.25 + 0.5 * ((count * 0.618) % 1);
        scraps.push({ x: at.x + Math.sin(n) * wide, y: at.y + 0.5 + 1.5 * ((count * 0.377) % 1), z: at.z + Math.cos(n) * wide, vx: Math.sin(n) * fast, vy: fast * 0.6, vz: Math.cos(n) * fast, floor: at.y - 0.18, t: 0, lasts: 1.6 + ((count * 0.27) % 1), size: 0.05 + 0.08 * ((count * 0.71) % 1), seed: count });
      }
    };
    /** Its warning on the floor. One is drawn whole: the one that will stare first. Of the others only what lies near him, so that he sees where to go and not a net. */
    const warns = (foe: Foe, whole: boolean, hero: { x: number; z: number }): void => {
      const done = smooth(timing.gather * 0.4, timing.tune.windup, foe.t);
      const far = Math.hypot(hero.x - foe.x, hero.z - foe.z);
      const side = turnTo(foe.heading, headingTo(foe, hero));
      const [from, to] = whole ? [0.4, EYEWALL.reach] : [Math.max(0.4, far - 2.4), Math.min(EYEWALL.reach, far + 2.4)];
      const at = (reach: number, a: number): Vec3 => { const p = ahead({ ...foe, heading: foe.heading + a }, reach, 0, 0.05); return [p.x, p.y, p.z]; };
      const wide = (whole ? 0.02 : 0.016) + 0.022 * done;
      const bright = 0.7 + done;
      for (const s of SIDES) if (whole || (to > from && s * side > -0.12)) quick.beam(at(from, s * HALF), at(to, s * HALF), wide, T.ember.color, bright);
      if (whole) {
        quick.hoop([foe.x, foe.y + 0.05, foe.z], EYEWALL.reach, wide * 1.6, T.ember.color, bright, 14, foe.heading - HALF, foe.heading + HALF);
        quick.hoop([foe.x, foe.y + 0.05, foe.z], Math.max(0.6, EYEWALL.reach * done), 0.07, T.ember.color, bright, 14, foe.heading - HALF, foe.heading + HALF);
      } else if (far > EYEWALL.reach - 3) quick.hoop([foe.x, foe.y + 0.05, foe.z], EYEWALL.reach, wide * 1.6, T.ember.color, bright, 6, foe.heading + side - 0.2, foe.heading + side + 0.2);
    };
    return {
      show({ w, dt }) {
        eyes.clear();
        paper.clear();
        const mine = w.foes.filter((foe) => foe.who === "eyewall");
        const first = mine.filter((foe) => foe.mood === "windup").sort((a, b) => b.t - a.t)[0];
        for (const foe of mine) {
          if (foe.mood === "windup") {
            warns(foe, foe === first, w.hero);
            // It comes off the air as it came off its wall.
            if (foe.t < 0.4 && Math.floor(foe.t * 12) !== Math.floor((foe.t - dt) * 12)) sheds(foe, 1, 0.5);
          }
          if (foe.mood !== "lunge" || foe.t <= 0) continue;
          for (const [n, [side, up, late]] of FAN.entries()) {
            // It is with him as it hurts, wherever he stands in its reach, and gone at once: what still glowed would seem to hurt still.
            const k = (foe.t - late * 0.5) / EYEWALL.stares;
            if (k <= 0 || k >= 1.6) continue;
            const reach = 0.8 + (EYEWALL.reach - 0.9) * Math.min(1, k);
            const p = ahead({ ...foe, heading: foe.heading + side * EYEWALL.half }, reach, 0, 0);
            // It opens as it flies and is shut again where it ends.
            const open = smooth(0, 0.25, k) * (1 - smooth(0.9, 1.6, k));
            const big = (0.55 + 0.6 * Math.min(1, k)) * (1 - 0.12 * (n % 3));
            eyes.put(m.makeRotationY(foe.heading + side * EYEWALL.half).scale(size.set(big, big * open + 1e-3, 1)).setPosition(p.x, w.hero.y + up, p.z));
          }
          // And over the floor, once, as far as it has come.
          const front = Math.min(1, foe.t / EYEWALL.stares);
          const bright = 1.7 * (1 - smooth(0.12, 0.2, foe.t));
          quick.hoop([foe.x, w.hero.y + 0.06, foe.z], 0.6 + (EYEWALL.reach - 0.6) * front, 0.05 * bright, T.ember.color, bright, 16, foe.heading - EYEWALL.half, foe.heading + EYEWALL.half);
        }
        eyes.show();
        scraps = scraps.filter((one) => (one.t += dt) < one.lasts);
        for (const one of scraps) {
          // A scrap of paper does not fall, it swings down.
          const slow = Math.exp(-3 * dt);
          [one.vx, one.vz] = [one.vx * slow, one.vz * slow];
          one.vy = one.vy * slow - 0.75 * (1 - slow);
          const lies = one.y <= one.floor + 0.02;
          if (!lies) { one.x += (one.vx + 0.5 * drift(one.t, one.seed, 0.8)) * dt; one.y += one.vy * dt; one.z += (one.vz + 0.5 * drift(one.t, one.seed + 5, 0.8)) * dt; }
          const left = one.size * smooth(one.lasts, one.lasts - 0.35, one.t);
          const sways = lies ? 0 : 0.9 * Math.sin(one.t * 5 + one.seed);
          paper.put(m.makeRotationY(one.seed + (lies ? 0 : one.t * 1.4)).multiply(turn.makeRotationX(lies ? -1.5 : -0.9 + sways)).scale(size.set(left, left, left)).setPosition(one.x, one.y, one.z));
        }
        paper.show();
      },
      happen(event) {
        if (event.kind === "own" && event.what === "eyewall breaks") sheds(event, 14, 1.8);
        else if (event.kind === "fall" && event.who === "eyewall") sheds(event, 16, 1.2);
        else if (event.kind === "rise" && event.who === "eyewall") sheds(event, 4, 0.7);
      },
    };
  },
});
