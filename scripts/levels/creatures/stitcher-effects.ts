import { Euler, Matrix4, Quaternion, Vector3 } from "three";
import { STITCHER, stitcher } from "../../../src/levels/foes/stitcher";
import { ahead, PINNED } from "../../../src/levels/world";
import { hex, PaintMesh, type Rgb, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { lerp, smooth } from "../../arena/creatures/rig";
import type { Effects } from "../things";
import { timing } from "./stitcher-acts";
import { bead, blotch, cord, LINEN, shard, shell, STEEL, THREAD, tone, twist } from "./stitcher-paint";
import { leapLane, TURN, voiced } from "./terror-kit";

/** What the Shadow-Stitcher is heard by, and what it leaves behind: the pin through his shadow with its thread, the hem it sews round him, and the strokes of its blades. */

const SHADOW = hex("#1b1624");
const WHITE = hex("#dcd3bf");

/** How high the pin stands, and where on it the thread is wound. */
const [HIGH, WOUND] = [1.34, 0.44];
/** A dressmaker's pin with a pearl head, its point at 0, and the thread that is wound round it and knotted. */
function pinned(): PaintMesh {
  const mesh = new PaintMesh();
  const shaft = [0, 0.1, 0.3, 0.75, HIGH].map((y): Vec3 => [0, y, 0]);
  cord(mesh, shaft, (k) => [0.002, 0.009, 0.013, 0.014, 0.014][Math.round(k * 4)]!, (_, side) => tone(STEEL, side % 3 === 0 ? 1 : side % 3 === 1 ? 0.5 : 0.1), 6);
  // A pearl: light on one shoulder, grey below.
  const pearl = Array.from({ length: 9 }, (_, i) => (i / 8 - 0.5) * Math.PI).map((up) => Array.from({ length: 14 }, (_, i): Vec3 => {
    const [a, out] = [(i / 14) * TURN, 0.062 * Math.max(0.03, Math.cos(up))];
    return [Math.sin(a) * out, HIGH + 0.05 + 0.062 * Math.sin(up), Math.cos(a) * out];
  }));
  shell(mesh, pearl, ([x, y, z]) => tone(STEEL, 0.6 + (y - HIGH - 0.05) * 6 + (z - x) * 2.5));
  bead(mesh, [0, HIGH - 0.02, 0], 0.03, () => STEEL[0]!, 6);
  const turns = Array.from({ length: 41 }, (_, i): Vec3 => {
    const a = (i / 8) * TURN;
    return [Math.sin(a) * 0.022, WOUND + (i / 40 - 0.5) * 0.12 + 0.012 * Math.sin(a * 0.5), Math.cos(a) * 0.022];
  });
  cord(mesh, turns, 0.01, twist, 4);
  bead(mesh, [0.008, WOUND, 0.03], 0.021, (_, ring) => tone(THREAD, 0.4 + 0.2 * ring), 6);
  return mesh;
}
/** A piece of round thread, one metre long from 0 upwards. */
function piece(): PaintMesh {
  const mesh = new PaintMesh();
  cord(mesh, [0, 0.25, 0.5, 0.75, 1].map((y): Vec3 => [0, y, 0]), 1, twist, 5);
  return mesh;
}
/** One stitch of a hem as it lies on the boards, one metre long: thick in its middle, and gone into the floor at both ends. */
function hem(): PaintMesh {
  const mesh = new PaintMesh();
  const line = Array.from({ length: 7 }, (_, i): Vec3 => [i / 6 - 0.5, 0.02 * Math.min(1, 2.2 * Math.sin((i / 6) * Math.PI)) - 0.012, 0]);
  cord(mesh, line, (k) => 0.013 + 0.009 * Math.sin(k * Math.PI), (k, side) => tone([LINEN[3]!, WHITE], 0.5 + 0.5 * Math.sin(k * 26 + side * 1.6)), 5);
  return mesh;
}
/** His shadow, drawn out long: feet at 0, head at 1, with ragged edges as if it had been torn from him. */
const OUTLINE = [[0, 0.1], [0.12, 0.13], [0.3, 0.15], [0.42, 0.19], [0.5, 0.31], [0.62, 0.34], [0.72, 0.29], [0.79, 0.1], [0.85, 0.12], [0.92, 0.13], [0.98, 0.07], [1, 0.01]] as const;
function shadow(): PaintMesh {
  const mesh = new PaintMesh();
  const edge = (i: number, s: number): Vec3 => [s * (OUTLINE[i]![1] + 0.016 * Math.sin(i * 2.7 + s)), 0, OUTLINE[i]![0]];
  const dye = (p: Vec3): Rgb => tone([SHADOW, hex("#2a2233")], 0.4 + 0.5 * blotch(p, 0.3));
  for (let i = 0; i + 1 < OUTLINE.length; i++) {
    const [a, b, c, d] = [edge(i, -1), edge(i, 1), edge(i + 1, 1), edge(i + 1, -1)];
    shard(mesh, [a, c, b], [dye(a), dye(c), dye(b)]);
    shard(mesh, [a, d, c], [dye(a), dye(d), dye(c)]);
  }
  return mesh;
}
/** The way a blade's point has gone, as three fine strokes of a brush on a circle of radius 1. Each begins straight ahead, where the point has just been, and thins out to the side. */
const HAIRS = [[1, 0, 1.3, 0.042], [0.925, 0.1, 0.95, 0.03], [0.86, 0.05, 0.6, 0.02]] as const;
function stroke(): PaintMesh {
  const mesh = new PaintMesh();
  const count = 9;
  for (const [far, from, long, wide] of HAIRS) {
    const at = (i: number, k: number): Vec3 => {
      const u = i / count;
      const [a, r] = [from + u * long, far - k * wide * Math.min(1, u * 5) * (1 - u) ** 0.7];
      return [Math.sin(a) * r, 0, Math.cos(a) * r];
    };
    const pale = (i: number, k: number): Rgb => tone(STEEL, 1 - 0.3 * k - (0.6 * i) / count);
    for (let i = 0; i < count; i++) {
      const [a, b, c, d] = [at(i, 0), at(i + 1, 0), at(i + 1, 1), at(i, 1)];
      const [p, q, s, t] = [pale(i, 0), pale(i + 1, 0), pale(i + 1, 1), pale(i, 1)];
      shard(mesh, [a, b, c], [p, q, s]);
      shard(mesh, [a, c, d], [p, s, t]);
      // Seen from below as well: a hair lower, or both sides would share one outline.
      const low = (v: Vec3): Vec3 => [v[0] * 0.995, -0.006, v[2] * 0.995];
      shard(mesh, [low(a), low(c), low(b)], [p, s, q]);
      shard(mesh, [low(a), low(d), low(c)], [p, t, s]);
    }
  }
  return mesh;
}

/** The two moments at which its blades close in a blow, how high their screws are then, and how far the plane they close in leans. */
const CUTS = [[0.12, 1.28, 0.17], [0.27, 1.02, 0.12]] as const;
/** How many stitches go round him, in how many seconds they are sewn, and how long before the end they come undone. */
const [HEM, SEWN, UNDONE] = [36, 0.5, 0.35];
/** Pieces the thread is drawn in. */
const PIECES = 12;

const half = timing.round / 2;
export const effects: Effects = voiced({
  who: "stitcher", timing,
  cues: {
    stalk: [[0.01, "slash", 0.2, 1.9], [0.02, "clock-tick", 0.3, 1.5], [half, "slash", 0.17, 1.75], [half + 0.01, "clock-tick", 0.28, 1.35]], idle: [[1.48, "slash", 0.3, 1.9]],
    rise: [[0, "rise", 0.8, 1.2], [0.6, "slash", 0.6, 1.3], [0.8, "slash", 0.6, 1.5]],
    windup: [[0.02, "clock-scythe", 0.6, 1.5], [0.05, "boss-creak", 0.6, 1.7], [0.45, "slash", 0.9, 0.7]],
    snip: [[0.1, "slash", 1.1, 1.35], [0.115, "teeth-bite", 0.8, 1.5], [0.25, "slash", 1, 1.55], [0.265, "teeth-bite", 0.7, 1.7]],
    rest: [[0, "clock-tick", 0.6, 0.8], [0.75, "boss-creak", 0.4, 2]],
    broken: [[0.02, "boss-strings", 0.8, 1.5], [0.45, "slash", 0.9, 0.9], [0.9, "slash", 0.85, 0.85], [1.35, "slash", 0.75, 0.8], [1.75, "clock-tick", 0.7, 0.7]],
  },
  breaks: [[0, "boss-snap", 1, 1.5], [0, "weak", 0.9, 1]],
  warns: (quick, foe, done) => leapLane(quick, foe, stitcher.tune, done),
  more: ({ thing, sound, burst }) => {
    const [pin, thread, seam, dark, sickle] = [thing(pinned()), thing(piece(), PIECES), thing(hem(), HEM + 60), thing(shadow()), thing(stroke(), 24)];
    const [all, pos, spin, size, turn, up, way] = [new Matrix4(), new Vector3(), new Quaternion(), new Vector3(), new Euler(0, 0, 0, "YXZ"), new Vector3(0, 1, 0), new Vector3()];
    const placed = (x: number, y: number, z: number, [pitch, yaw, roll]: Vec3, w: number, h: number, d: number): Matrix4 => all.compose(pos.set(x, y, z), spin.setFromEuler(turn.set(pitch, yaw, roll)), size.set(w, h, d));
    const before = new Map<number, number>();
    let [held, heading, last]: [boolean, number, Vec3] = [false, 0, [0, 0, 0]];

    /** The strokes of its blades, the sparks as their points cross on the floor, and the seam it comes up through. */
    const body = (id: number, spot: { x: number; y: number; z: number; heading: number }, act: string, t: number): void => {
      const was = before.get(id) ?? 0;
      before.set(id, t);
      const passes = (at: number): boolean => was < at && t >= at;
      if (act === "snip") for (const [cut, high, leans] of CUTS) {
        const left = t < cut - 0.05 ? 0 : smooth(cut + 0.07, cut, t);
        if (left < 0.03) continue;
        for (const s of [-1, 1]) {
          const at = ahead(spot, 0.33, 0.28 * s, high + leans * s);
          // The right one is the left one turned over.
          sickle.put(placed(at.x, at.y, at.z, [-leans * 0.6, spot.heading, s > 0 ? 0 : Math.PI], 0.76, 1, 0.74 * (0.9 + 0.1 * left)), left);
        }
      }
      if (act === "broken") for (let i = 1; i * STITCHER.scissors.every < STITCHER.broken - 0.6; i++) {
        const since = t - i * STITCHER.scissors.every;
        if (since < -0.06 || since > 0.2) continue;
        const wide = STITCHER.scissors.reach * smooth(-0.06, 0.03, since);
        for (let k = 0; k < 4; k++) sickle.put(placed(spot.x, spot.y + 0.2 + 0.05 * (k % 2), spot.z, [0, spot.heading + (k * TURN) / 4 - since * 9, 0], wide, 1, wide), smooth(0.2, 0.02, since));
      }
      if (act === "windup") for (const at of [0.22, 0.27, 0.32, 0.46]) if (passes(at)) for (const s of [-1, 1]) {
        const p = ahead(spot, 0.18 * s, 0, 0.04);
        burst([p.x, p.y, p.z], at > 0.4 ? 5 : 3, STEEL[2]!, at > 0.4 ? 3.4 : 2, 0.028, 8);
      }
      if (act === "rise") {
        // Stitches hold the floor together over it, stretch, and tear one after the other.
        for (let i = 0; i < 9; i++) {
          const [k, tears] = [(i - 4) / 4, 0.2 + 0.035 * Math.abs(i - 4)];
          const p = ahead(spot, 0, k * 0.5, 0.01);
          if (t < tears) seam.put(placed(p.x, p.y, p.z, [0, spot.heading + Math.PI / 2 + 0.25 * Math.sin(i * 2.3), 0], (0.3 + 0.35 * (t / tears)) * smooth(0, 0.05, t) * (1 - 0.35 * k * k), 1.4, 1));
          else if (passes(tears)) burst([p.x, p.y + 0.05, p.z], 3, i % 2 ? WHITE : THREAD[2]!, 2.6, 0.035, 7);
        }
        if (passes(0.76)) burst([spot.x, spot.y + 0.05, spot.z], 8, THREAD[2]!, 1.6, 0.045, 5);
      }
      if (act === "death" && passes(0.12)) burst([spot.x, spot.y + 1.3, spot.z], 12, THREAD[2]!, 2.4, 0.04, 6);
    };

    return {
      show({ w, hero }) {
        for (const one of [pin, thread, seam, dark, sickle]) one.clear();
        for (const foe of w.foes) if (foe.who === "stitcher") {
          const { act, t } = stitcher.doing(foe, w);
          if (t !== null) body(foe.id, foe, act, t);
        }
        for (const id of before.keys()) if (!w.foes.some((foe) => foe.id === id)) before.delete(id);

        const at = w.hero.pinned;
        if (at && !held) {
          sound("stone", at, 0.8, 1.6);
          sound("boss-strings", at, 0.7, 1.8);
          burst([at.x, at.y + 0.05, at.z], 8, STEEL[1]!, 2.4, 0.04, 6);
          heading = hero.yaw ?? 0;
        }
        // However it ends, the thread is torn and the pin springs out.
        if (!at && held) {
          burst([last[0], last[1] + 0.4, last[2]], 9, THREAD[2]!, 2.6, 0.04, 6);
          burst([last[0], last[1] + 0.9, last[2]], 5, STEEL[1]!, 2.8, 0.035, 8);
        }
        held = at !== null;
        if (at) {
          const { x, y, z, t } = at;
          last = [x, y, z];
          const since = STITCHER.pins - t;
          const far = Math.hypot(hero.x - x, hero.z - z);
          if (far > 0.12) heading = Math.atan2(x - hero.x, z - hero.z);
          const pull = Math.min(1, far / PINNED);
          // It comes down out of the air, quivers, and leans towards him the harder he pulls.
          const above = 1.7 * (1 - smooth(0, 0.09, since));
          const quiver = 0.09 * Math.sin(since * 58) * Math.exp(-since * 6) + 0.012 * pull * Math.sin(since * 41);
          const leans = -0.05 - 0.2 * pull ** 3;
          const spun = placed(x, y + above - 0.05, z, [leans + quiver, heading, 0.07 + quiver * 0.6], 1, 1, 1);
          pin.put(spun);
          const [fx, fy, fz] = way.set(0, WOUND, 0.03).applyMatrix4(spun).toArray();
          const long = Math.max(1.15, far + 0.1);
          dark.put(placed(hero.x, Math.max(y, hero.y) + 0.02, hero.z, [0, heading, 0], 1, 1, long * smooth(0, 0.12, since)));
          // The thread hangs through while he is near and hums when it is tight.
          const slack = 0.42 * (1 - pull ** 2);
          const hum = 0.02 * pull ** 4 * Math.sin(since * 70);
          const on = (k: number): Vec3 => [lerp(fx, hero.x, k) + hum * Math.sin(Math.PI * k), Math.max(lerp(y, hero.y, k) + 0.035, lerp(fy, hero.y + 0.09, k) - slack * Math.sin(Math.PI * k)), lerp(fz, hero.z, k)];
          for (let i = 0; i < PIECES; i++) {
            const [a, b] = [on(i / PIECES), on((i + 1) / PIECES)];
            way.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
            const reach = way.length();
            if (reach > 1e-3) thread.put(all.compose(pos.set(...a), spin.setFromUnitVectors(up, way.divideScalar(reach)), size.set(0.014, reach * 1.04, 0.014)));
          }
          // As far as the thread lets him go it sews a hem round him, stitch by stitch both ways, and it comes undone in the same order.
          for (let i = 0; i < HEM; i++) {
            const turnOf = ((i % 2 ? i + 1 : -i) / 2 / HEM) * TURN;
            const [k, a] = [i / HEM, heading + turnOf];
            const there = smooth(0, 0.1, since - 0.06 - k * SEWN) * smooth(0, 0.08, t - (1 - k) * UNDONE);
            if (there < 0.03) continue;
            seam.put(placed(x + Math.sin(a) * PINNED, y + 0.012, z + Math.cos(a) * PINNED, [0, a, 0], ((TURN * PINNED) / HEM) * 0.62 * there, 1.3, 1.5 * there), 0.25);
          }
        }
        for (const one of [pin, thread, seam, dark, sickle]) one.show();
      },
    };
  },
});
