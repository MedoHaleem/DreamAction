import * as THREE from "three";
import { FURNACE as T } from "../../../src/levels/meets/train";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Brush, INK, look, shine } from "../places/train-brush";
import { piece } from "../places/train-outside";
import type { Kit, Thing } from "../things";
import { held, smooth, track } from "./camera";

/** The two doors of the furnace: how they shut, how their edges give way under his hands, and where they fly. */

const [R, UP, LOW] = [1.38, 1.35, 0.3];
/** The middle of a leaf: about this it turns over in the air. */
const MIDDLE = { x: 0.68, y: 1.35 } as const;
/** Their front, a hand behind the wall that they slide in. */
export const FRONT = 279.56;
const SLITS = [0.95, 1.35, 1.75] as const;

/** Half the gap between the doors, in metres: they run together, and stay so until something forces them. */
const gapAt = (t: number): number => (t < T.shuts ? 1.4 * (1 - held((t - T.shuts + 0.34) / 0.34) ** 2) : track(t, [T.shuts, 0], [T.grips - 0.02, 0], [T.grips, 0.06], [T.fingers[1], 0.12], [T.other - 0.24, 0.13], [T.other - 0.1, 0.25], [T.draws + 0.1, 0.27], [T.bursts, 0.34]));
/** How far a hand has pulled the edge out of its line at this height: the iron goes soft, and bends towards it. */
function pullAt(hand: 1 | -1, y: number, t: number): number {
  const from = hand > 0 ? T.fingers[1] : T.other;
  const much = 0.05 * smooth(from, from + 0.12, t) + 0.17 * smooth(T.other, T.bursts, t) ** 1.4;
  return much * Math.exp(-(((y - (hand > 0 ? 1.38 : 1.48)) / 0.42) ** 2));
}
/** The edge of a door where a hand holds it: across, and how far it stands out of the wall. */
export const gripAt = (hand: 1 | -1, y: number, t: number): [x: number, back: number] => [hand * (gapAt(t) + pullAt(hand, y, t)), 0.6 * pullAt(hand, y, t)];

/** One leaf, seen from the tender, without its straight edge. Three slits let the fire look out. */
function leaf(b: Brush, side: 1 | -1): void {
  const f = b.in({ turn: Math.PI });
  // In this frame x runs to the left of the train; the two meet at 0.
  const at = (x: number): number => -side * (x - MIDDLE.x);
  const topAt = (x: number): number => UP + Math.sqrt(Math.max(0, R * R - x * x));
  const [plates, deep] = [[look("#4a4560"), look("#544e6c"), look("#403c56")], look("#1c1628")];
  const n = 6;
  for (let i = 0; i < n; i++) {
    const [x0, x1] = [Math.max(0.04, (i * R) / n), ((i + 1) * R) / n];
    const rows = i > 0 && i < n - 1 ? [LOW, ...SLITS.flatMap((y) => [y, y + 0.13])] : [LOW];
    for (let k = 0; k < rows.length; k += 2) {
      const [y0, y1] = [rows[k]!, rows[k + 1] ?? Infinity];
      const p = (x: number, y: number, z: number): Vec3 => [at(x), Math.min(y, topAt(Math.min(x, R - 0.03))) - MIDDLE.y, z];
      const four = [p(x0, y0, 0), p(x1, y0, 0), p(x1, y1, 0), p(x0, y1, 0)] as const;
      const other = [p(x1, y0, -0.1), p(x0, y0, -0.1), p(x0, y1, -0.1), p(x1, y1, -0.1)] as const;
      const [a, c] = side > 0 ? [[...four].reverse(), [...other].reverse()] : [four, other];
      f.quad(...(a as [Vec3, Vec3, Vec3, Vec3]), plates[(i + k) % 3]!);
      f.quad(...(c as [Vec3, Vec3, Vec3, Vec3]), deep);
    }
  }
  // Lips over and under each slit, like lids; hot along the edge of the metal.
  for (const y of SLITS) for (const [up, high, one] of [[0.12, 0.07, INK.ironLight], [-0.06, 0.06, INK.iron], [0.105, 0.018, shine("#ff8a3c", 1.3)], [0, 0.018, shine("#ff6a2a", 1.1)]] as const) f.box(at(R / 2), y + up - MIDDLE.y, one.glow ? 0.02 : 0.05, R * 0.68, high, one.glow ? 0.03 : 0.1, one);
  f.wire(Array.from({ length: 10 }, (_, i): Vec3 => [at(Math.sin((i / 9) * Math.PI * 0.5) * (R - 0.05)), UP + Math.cos((i / 9) * Math.PI * 0.5) * (R - 0.05) - MIDDLE.y, 0.02]), 0.055, INK.ironLight, 5);
  f.box(at(R - 0.05), LOW - MIDDLE.y, 0, 0.09, UP - LOW, 0.14, INK.iron);
  f.box(at(R / 2), LOW - MIDDLE.y, 0.02, R, 0.1, 0.14, INK.ironLight);
  for (let i = 0; i < 8; i++) f.in({ x: at(0.2), y: 0.5 + i * 0.27 - MIDDLE.y, z: 0, nod: Math.PI / 2 }).lathe(0, 0, 0, [[0.05, 0], [0.035, 0.035], [0, 0.045]], INK.steel, 6);
}

/** Where a leaf is: in the wall, before the fire, or on its way over the tender. False when it is gone. */
function leafAt(side: 1 | -1, t: number, out: THREE.Matrix4): boolean {
  const spin = new THREE.Euler(0, 0, 0, "YXZ");
  const at = new THREE.Vector3(side * (MIDDLE.x + gapAt(Math.min(t, T.bursts))), MIDDLE.y, FRONT);
  const since = t - T.bursts;
  if (since < 0) {
    // The hands force it: it bulges and trembles.
    const forced = smooth(T.fingers[0], T.bursts, t);
    spin.set(0, side * 0.1 * forced, 0);
    at.z -= 0.012 * forced * Math.sin(t * 90 + side);
  } else if (side > 0) {
    // This one goes by him, and by whoever watches, over and over.
    if (since > 0.75) return false;
    at.set(0.95 + 5.2 * since, 1.45 + 3.1 * since - 3.6 * since * since, FRONT - 40 * since);
    spin.set(-13 * since, 0.3 + 2.4 * since, 1.5 * since);
  } else {
    // The other strikes the side of the car, throws sparks, and goes over it.
    if (since > 1.4) return false;
    const [to, after] = [Math.min(since, 0.3), Math.max(0, since - 0.3)];
    at.set(-0.95 - 11 * to - 5 * after, 1.3 + 1.2 * to + 4.4 * after - 6 * after * after, FRONT - 21 * to - 17 * after);
    spin.set(-5 * to - 9 * after, -2.2 * to - 3 * after, -3 * to + 8 * after);
  }
  out.compose(at, new THREE.Quaternion().setFromEuler(spin), new THREE.Vector3(1, 1, 1));
  return true;
}
/** Where and when the second leaf strikes. */
export const STRUCK = { t: T.bursts + 0.3, at: [-4.45, 1.5, FRONT - 6.3] as Vec3 };

const PARTS = 16;
export function createDoors(kit: Kit): { show(t: number): void; clear(): void; all: readonly Thing[] } {
  const doors = ([1, -1] as const).map((side) => ({ side, thing: piece(kit, (b) => leaf(b, side)) }));
  // The straight edges are laid in short pieces, so that they can bend; the hot ones lie over them.
  const [cold, hot] = [piece(kit, (b) => b.box(0, -0.02, 0, 0.13, 1.04, 0.17, INK.ironLight), PARTS * 2), piece(kit, (b) => b.box(0, -0.02, 0, 0.14, 1.04, 0.18, shine("#ff7a2a", 1.5)), PARTS * 2)];
  const all = [...doors.map(({ thing }) => thing), cold, hot];
  const [m, spin, up, way] = [new THREE.Matrix4(), new THREE.Quaternion(), new THREE.Vector3(0, 1, 0), new THREE.Vector3()];
  return {
    all,
    show(t) {
      for (const { side, thing } of doors) if (leafAt(side, t, m)) thing.put(m);
      if (t >= T.bursts) return;
      const high = UP + R - 0.04 - LOW;
      for (const side of [1, -1] as const) for (let i = 0; i < PARTS; i++) {
        const on = (k: number): THREE.Vector3 => {
          const y = LOW + (high * k) / PARTS;
          const [x, back] = gripAt(side, y, t);
          return new THREE.Vector3(x + side * 0.055, y, FRONT - 0.02 - back);
        };
        const [a, b] = [on(i), on(i + 1)];
        way.subVectors(b, a);
        const long = way.length();
        m.compose(a, spin.setFromUnitVectors(up, way.divideScalar(long)), new THREE.Vector3(1, long, 1));
        cold.put(m);
        // Softest where it is held; the heat eats its way up and down.
        const heat = held(pullAt(side, a.y, t) * 9 - 0.25);
        if (heat > 0.05) hot.put(m.compose(a, spin, new THREE.Vector3(0.45 + 0.56 * heat, long, 0.9 + 0.12 * heat)));
      }
    },
    clear() {
      for (const one of all) one.clear();
    },
  };
}
