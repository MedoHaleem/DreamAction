import * as THREE from "three";
import { blend, FINE_STROKES, hex, type Look, PaintMesh, type Rgb, scale, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { createHerd, type Herd } from "../../arena/creatures/herd";
import { type Creature, facet, type Moment } from "../../arena/creatures/rig";
import type { Kit, Scene } from "../things";
import type { Perch } from "./rooftops-parts";
import { LOFT_HOUSE } from "./rooftops-parts";
import { MOON } from "./rooftops-sky";

/** Pigeons: some sit about and fly off before him, some feel the wind before he does, and hundreds come out of the loft. */

const WING = { root: [0.045, 0.02, 0.02], joint: [0.17, 0.02, 0.03] } as const;
/** A feathered sheet with two faces a hair apart, for the dark line around it. The corners may run either way round. */
function feather(mesh: PaintMesh, a: Vec3, b: Vec3, c: Vec3, d: Vec3, look: Look): void {
  const up = (b[0] - a[0]) * (d[2] - a[2]) - (b[2] - a[2]) * (d[0] - a[0]) < 0;
  const ring = up ? [a, b, c, d] : [d, c, b, a];
  const [p, q, r, s] = ring.map(([x, y, z]): Vec3 => [x, y + 0.004, z]) as [Vec3, Vec3, Vec3, Vec3];
  const [t, u, v, w] = ring.map(([x, y, z]): Vec3 => [x, y - 0.004, z]) as [Vec3, Vec3, Vec3, Vec3];
  mesh.quad(p, q, r, s, look);
  mesh.quad(w, v, u, t, look);
}
function pigeon(coat: Rgb): Creature {
  const [dark, neck, beak] = [scale(coat, 0.5), hex("#4f8a86"), hex("#e0a04a")];
  const parts = (): ReturnType<Creature["parts"]> => {
    const [body, head] = [new PaintMesh(), new PaintMesh()];
    const look = (mesh: PaintMesh, color: Rgb): Look => ({ color, map: FINE_STROKES, id: mesh.freshId() });
    // Rings from the tail to the breast.
    const rings = [[-0.13, 0.012, 0.012, 0], [-0.06, 0.042, 0.04, -0.005], [0.03, 0.062, 0.06, -0.01], [0.1, 0.05, 0.055, 0.005], [0.14, 0.03, 0.036, 0.03]] as const;
    const at = (r: number, i: number): Vec3 => {
      const [z, wide, high, y] = rings[r]!;
      const a = (i / 6) * Math.PI * 2;
      return [Math.sin(a) * wide, y + Math.cos(a) * high, z];
    };
    for (let r = 0; r + 1 < rings.length; r++) for (let i = 0; i < 6; i++) {
      const tone = look(body, r > 1 ? blend(coat, neck, 0.35) : scale(coat, i % 5 < 2 ? 1.05 : 0.8));
      facet(body, at(r, i), at(r + 1, i), at(r + 1, i + 1), tone);
      facet(body, at(r, i), at(r + 1, i + 1), at(r, i + 1), tone);
    }
    feather(body, [-0.05, 0.004, -0.25], [0.05, 0.004, -0.25], [0.022, 0.012, -0.1], [-0.022, 0.012, -0.1], look(body, dark));
    head.lathe(0, 0.035, 0.155, [[0.018, 0], [0.034, 0.03], [0.03, 0.055], [0, 0.068]], look(head, blend(coat, neck, 0.6)), 6);
    head.bar([0, 0.068, 0.18], [0, 0.06, 0.215], 0.009, look(head, beak), 3);
    for (const s of [-1, 1]) head.box(s * 0.028, 0.068, 0.168, 0.008, 0.012, 0.012, look(head, hex("#d9662f")), "");
    const wings = [1, -1].flatMap((s) => {
      const [inner, outer] = [new PaintMesh(), new PaintMesh()];
      feather(inner, [s * 0.03, 0.02, -0.07], [s * 0.17, 0.02, -0.08], [s * 0.17, 0.02, 0.08], [s * 0.03, 0.02, 0.09], look(inner, scale(coat, 1.12)));
      feather(inner, [s * 0.035, 0.024, -0.035], [s * 0.17, 0.024, -0.04], [s * 0.17, 0.024, -0.02], [s * 0.035, 0.024, -0.015], look(inner, dark));
      feather(outer, [s * 0.165, 0.02, -0.08], [s * 0.33, 0.02, -0.05], [s * 0.3, 0.02, 0.03], [s * 0.165, 0.02, 0.08], look(outer, scale(coat, 0.85)));
      feather(outer, [s * 0.33, 0.021, -0.05], [s * 0.39, 0.021, -0.045], [s * 0.36, 0.021, 0.005], [s * 0.3, 0.021, 0.03], look(outer, dark));
      const side = s > 0 ? "L" : "R";
      return [{ bone: `in${side}`, mesh: inner }, { bone: `out${side}`, mesh: outer }];
    });
    // Closed wings are a shape of their own: a flat one folded up never looks like a bird at rest.
    const closed = new PaintMesh();
    for (const s of [-1, 1]) {
      const p = (x: number, y: number, z: number): Vec3 => [s * x, y, z];
      const [shoulder, low, tip, top, mid] = [p(0.05, 0.022, 0.1), p(0.062, -0.028, 0.02), p(0.016, 0.004, -0.2), p(0.03, 0.058, 0.02), p(0.078, 0.012, 0)];
      const side = (a: Vec3, b: Vec3, tone: Look): void => (s > 0 ? facet(closed, mid, b, a, tone) : facet(closed, mid, a, b, tone));
      side(shoulder, top, look(closed, scale(coat, 1.15)));
      side(top, tip, look(closed, scale(coat, 0.95)));
      side(tip, low, look(closed, scale(coat, 0.72)));
      side(low, shoulder, look(closed, coat));
      for (const z of [-0.035, -0.08]) closed.bar(p(0.07 + z * 0.25, -0.012, z), p(0.05 + z * 0.2, 0.04, z + 0.015), 0.006, look(closed, dark), 3);
      closed.bar(p(0.024, -0.045, 0.02), p(0.024, -0.088, 0.03), 0.006, look(closed, hex("#d9662f")), 3);
      closed.bar(p(0.024, -0.086, 0.01), p(0.026, -0.086, 0.055), 0.005, look(closed, hex("#d9662f")), 3);
    }
    return [{ bone: "body", mesh: body }, { bone: "head", mesh: head }, { bone: "closed", mesh: closed }, ...wings];
  };
  return {
    name: "pigeon", height: 0.2, shadow: 0, parts,
    bones: [
      { name: "body", at: [0, 0, 0] }, { name: "closed", parent: "body", at: [0, 0, 0] }, { name: "head", parent: "body", at: [0, 0.03, 0.13] },
      ...([["L", 1], ["R", -1]] as const).flatMap(([side, s]) => [
        { name: `in${side}`, parent: "body", at: [s * WING.root[0], WING.root[1], WING.root[2]] as Vec3 }, { name: `out${side}`, parent: `in${side}`, at: [s * WING.joint[0], WING.joint[1], WING.joint[2]] as Vec3 },
      ]),
    ],
    acts: { sit: { seconds: 1, loops: true }, fly: { seconds: 1, loops: true } },
    pose(rig, act, _t, { time, seed, reach = 1 }) {
      if (act === "sit") {
        // It looks about in jerks and pecks now and then.
        const beat = time * 0.8 + seed * 3.7;
        const look = Math.sin(Math.floor(beat) * 12.9 + seed) * 0.9;
        const pecks = Math.sin(Math.floor(beat / 3) * 7.1 + seed * 2.3) > 0.3 ? Math.max(0, Math.sin(beat * 7)) : 0;
        rig.move("body", 0, 0.085, 0).turn("body", 0.12 + pecks * 0.5, 0, 0).turn("head", pecks * 0.6, look, 0);
        for (const side of ["L", "R"]) rig.size(`in${side}`, 0.001);
        return;
      }
      rig.size("closed", 0.001);
      const beat = time * (21 + (seed % 5)) + seed;
      const flap = Math.sin(beat);
      rig.turn("body", -0.1 - 0.1 * reach, 0, 0).move("body", 0, -flap * 0.022, 0);
      for (const [side, s] of [["L", 1], ["R", -1]] as const) rig.turn(`in${side}`, 0, 0, s * (0.2 + flap * 0.95 * reach)).turn(`out${side}`, 0, 0, s * (-0.1 + Math.sin(beat - 0.9) * 0.75 * reach));
    },
    glow: () => ({ weak: 0, threat: 0, gone: 0 }),
  };
}

type P3 = readonly [number, number, number];
/** A point on a smooth way through others; `u` counts them. */
function along(points: readonly P3[], u: number): P3 {
  const i = Math.max(0, Math.min(points.length - 2, Math.floor(u)));
  const t = Math.min(1, u - i);
  const [p, a, b, q] = [points[Math.max(0, i - 1)]!, points[i]!, points[i + 1]!, points[Math.min(points.length - 1, i + 2)]!];
  return [0, 1, 2].map((n) => 0.5 * (2 * a[n]! + (b[n]! - p[n]!) * t + (2 * p[n]! - 5 * a[n]! + 4 * b[n]! - q[n]!) * t * t + (3 * a[n]! - p[n]! - 3 * b[n]! + q[n]!) * t ** 3)) as unknown as P3;
}

interface Sitting extends Perch {
  seed: number;
  /** Feels the gusts and hangs in them. */
  windy: boolean;
  /** Seconds since it flew off, and which way. */
  flown: number | null;
  off: number;
}
const FLOCK = 230;

export function createBirds(kit: Kit, perches: readonly Perch[], windy: readonly Perch[]): { show(scene: Scene): void } {
  const herds: Herd[] = [[hex("#7d8cab"), 210], [hex("#c9d0dc"), 80]].map(([coat, most]) => createHerd(kit.view, pigeon(coat as Rgb), most as number));
  const moment: Moment = { act: "sit", t: 0, time: 0, seed: 0, way: 0, speed: { ahead: 0, left: 0 }, reach: 1 };
  const [place, turn, spin, at, size] = [new THREE.Matrix4(), new THREE.Euler(0, 0, 0, "YXZ"), new THREE.Quaternion(), new THREE.Vector3(), new THREE.Vector3()];
  const fresh = (): Sitting[] => [...perches.map((one) => ({ ...one, windy: false })), ...windy.map((one) => ({ ...one, windy: true }))].map((one, i) => ({ ...one, seed: i * 1.37 + 1, flown: null, off: 0 }));
  let sitting = fresh();
  let last = 0;
  const put = (act: "sit" | "fly", seed: number, [x, y, z]: P3, heading: number, pitch: number, roll: number, much = 1, big = 1.5): void => {
    herds[Math.floor(seed * 7.7) % 4 === 0 ? 1 : 0]!.put(place.compose(at.set(x, y, z), spin.setFromEuler(turn.set(pitch, heading, roll)), size.set(big, big, big)), { ...moment, act, seed, reach: much });
  };
  const chance = (i: number, k: number): number => {
    const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
    return v - Math.floor(v);
  };
  const { x: cx, z: front, hatch } = LOFT_HOUSE;
  const flock = Array.from({ length: FLOCK }, (_, i) => {
    const r = (k: number): number => chance(i, k);
    const [side, high, upper] = [r(1) * 2 - 1, r(2), r(3) < 0.45];
    // Half of them burst out before his face and wheel round over the roof; the others go through the house, over his head.
    const through = r(10) < 0.55;
    const from: P3 = upper ? [cx + side * (hatch.x - 0.2), hatch.low + 0.2 + high * 1.3, front + 0.8] : [cx + side * 1.6, 3 + high * 1.9, front + 1];
    const far = 130;
    const [mx, my, mz] = [cx + Math.sin(MOON.heading) * far, 5 + Math.tan(MOON.up) * far, front + Math.cos(MOON.heading) * far];
    // Seen from the terrace the last three lie before the moon.
    const ways: P3[] = through
      ? [[cx + side * 1.5, 4.9 + high * 0.7, front + 1], [cx + side * 1.5, 5.3 + high * 1.6, front + 4.5], [cx + side * 2.6 - 0.8, 6.4 + high * 2.4, front + 13], [cx - 3 + side * 4, 9.5 + high * 5, front + 26]]
      : [from, [cx + side * 3.4, from[1] + 0.6 + high * 0.8, front - 2.6 - r(4) * 2], [cx + side * 8 + (r(5) - 0.5) * 3, 9 + high * 3, front - 3 + r(6) * 4], [cx + side * 6 - 2, 11 + high * 5, front + 16 + r(7) * 6]];
    // A third of them strays far to both sides, so that it stays a flock and not a pattern on the moon.
    const strays = r(11) < 0.36 ? 2.6 : 1;
    ways.push([cx - 7 + side * 5 * strays, 13.5 + high * 7.5, front + 44], [mx + side * 12 * strays, my - 21 + high * 24, mz - 20]);
    return { delay: r(8) ** 1.4 * (through ? 2.2 : 1.6), ways, side, high, fast: 0.85 + r(9) * 0.3, seed: i * 0.77 + 2 };
  });
  return {
    show({ w, hero, clock, dream, eye }) {
      for (const herd of herds) herd.clear();
      if (w.time < last) sitting = fresh();
      const dt = Math.max(0, w.time - last);
      last = w.time;
      moment.time = dream;
      const own = w.own as { pigeons: number | null; wind: { sign: number; force: number; place: string | null } };
      const aired = own.wind.place === "loft" || own.wind.place === "back";
      const leans = own.wind.place === "back" ? -1 : 1;
      for (const one of sitting) {
        const [x, y, z] = one.at;
        const [dx, dz] = [x - hero.x, z - hero.z];
        const far = Math.hypot(dx, dz);
        if (one.flown === null) {
          if (Math.hypot(x - eye[0], z - eye[2]) > 60 || (one.windy && x > 31.7 && w.off.has("loft-east"))) continue;
          if (far < 4.2 && Math.abs(y - hero.y) < 5) {
            one.flown = 0;
            one.off = Math.atan2(dx, dz) + (chance(one.seed, 3) - 0.5) * 1.1;
            kit.sound("dodge", { x, y, z }, 0.35, 1.5);
          } else if (one.windy && aired && own.wind.sign > 0.04) {
            // It lets go a second before the gust and hangs over its place, head to the wind.
            const up = own.wind.sign * (0.7 + 0.5 * chance(one.seed, 5));
            put("fly", one.seed, [x - leans * own.wind.force * 0.9 + 0.2 * Math.sin(clock * 3 + one.seed), y + up + 0.12 * Math.sin(clock * 5 + one.seed * 2), z + 0.15 * Math.sin(clock * 2.3 + one.seed)], (leans * Math.PI) / 2, -0.25, 0.2 * Math.sin(clock * 4 + one.seed));
            continue;
          } else {
            put("sit", one.seed, one.at, one.heading, 0, 0);
            continue;
          }
        }
        one.flown += dt;
        const t = one.flown;
        if (t > 6) continue;
        const go = 2.2 * t + 0.9 * t * t;
        const heading = one.off + 0.25 * t;
        put("fly", one.seed, [x + Math.sin(heading) * go, y + 2.6 * t - 0.12 * t * t + 0.1 * Math.sin(t * 20), z + Math.cos(heading) * go], heading, -0.45 + t * 0.06, 0.25);
      }
      sitting = sitting.filter(({ flown }) => flown === null || flown < 6);
      if (own.pigeons !== null && hero.z < 124) {
        const since = own.pigeons;
        for (const { delay, ways, side, high, fast, seed } of flock) {
          const t = since - delay;
          if (t < 0) continue;
          // Fast through the door, then in long easy turns; far out they circle before the moon.
          const u = (t * 1.35 * fast) / (1 + t * 0.09);
          const end = ways.length - 1;
          const place_ = (v: number): P3 => {
            if (v <= end) return along(ways, v);
            const [ex, ey, ez] = ways[end]!;
            const a = (v - end) * (0.55 + 0.2 * high) * (side > 0 ? 1 : -1);
            return [ex + Math.sin(a) * 15, ey + Math.sin(a * 1.7) * 3, ez + (1 - Math.cos(a)) * 9];
          };
          const [p, q] = [place_(u), place_(u + 0.04)];
          // None of them may fly through the eye itself: its wing would be the whole picture.
          if (Math.hypot(p[0] - eye[0], p[1] - eye[1], p[2] - eye[2]) < 2.4) continue;
          const [dx, dy, dz] = [q[0] - p[0], q[1] - p[1], q[2] - p[2]];
          const wob = Math.min(1, t) * 0.25;
          put("fly", seed, [p[0] + wob * Math.sin(clock * 2.1 + seed * 3), p[1] + wob * Math.sin(clock * 2.9 + seed), p[2]], Math.atan2(dx, dz), -Math.atan2(dy, Math.hypot(dx, dz)) * 0.8, 0.45 * Math.sin(clock * 1.3 + seed), 0.75 + 0.35 * Math.sin(clock * 0.9 + seed), 1.5 + Math.min(2.4, u * 0.6));
        }
      }
      for (const herd of herds) herd.show();
    },
  };
}
