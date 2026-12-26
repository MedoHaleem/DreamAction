import * as THREE from "three";
import { HOUR } from "../../../src/levels/meets/stairwell";
import { hex, PaintMesh } from "../../../src/ui/campaign/town/mesh";
import { odd, TAU } from "../../arena/midnight/scene-strokes";
import type { Kit } from "../things";
import { held, type P3, smooth } from "./camera";
import { AHEAD, CUT, FLOOR, LARGE, LENS } from "./stairwell-fall";

/** What shoots out from under the rim at the blow: light, low over the glass, and splinters. */

/** A blade of light 1 m long along z, half a metre wide at its root. */
const ray = (color: string, glow: number): PaintMesh => {
  const mesh = new PaintMesh();
  const [root, belly, n] = [0.2, 0.3, 4];
  const at = (r: number, z: number, i: number): P3 => [Math.sin((i / n) * TAU) * r, Math.cos((i / n) * TAU) * r, z];
  for (let i = 0; i < n; i++) {
    const [a, b] = [(i / n) * TAU, ((i + 1) / n) * TAU];
    const out: P3 = [Math.sin((a + b) / 2), Math.cos((a + b) / 2), 0];
    const look = { color: hex(color), glow, id: 63 };
    mesh.quad(at(root, 0, i), at(belly, 0.16, i), at(belly, 0.16, i + 1), at(root, 0, i + 1), look, out);
    mesh.tri(at(belly, 0.16, i), [0, 0, 1], at(belly, 0.16, i + 1), out, out, out, look);
  }
  return mesh;
};
const RIM = 1.36 * LARGE;
const RAYS = Array.from({ length: 84 }, (_, i) => ({ turn: ((i + 0.8 * odd(i, 81)) / 84) * TAU, long: 1.6 + 5.4 * odd(i, 82) ** 1.6, up: 0.02 + 0.14 * odd(i, 83) ** 2, wide: 0.1 + 0.2 * odd(i, 84) ** 2, late: 0.05 * odd(i, 85) }));

/** How near a stretch comes to a point. */
function near(p: P3, a: P3, b: P3): number {
  const way = b.map((v, i) => v - a[i]!) as P3;
  const k = held(way.reduce((sum, v, i) => sum + v * (p[i]! - a[i]!), 0) / way.reduce((sum, v) => sum + v * v, 1e-6));
  return Math.hypot(...p.map((v, i) => v - a[i]! - way[i]! * k));
}

interface Burst { show(t: number): void; hide(): void }
export function createBurst({ thing }: Kit): Burst {
  const [white, gold] = [thing(ray("#fff3dc", 2.3), RAYS.length), thing(ray("#ff8a34", 2), RAYS.length)];
  const [m, spin, turn, at, size] = [new THREE.Matrix4(), new THREE.Quaternion(), new THREE.Euler(0, 0, 0, "YXZ"), new THREE.Vector3(), new THREE.Vector3()];
  function shoot(from: number, high: number, reach: (i: number) => number, thick: (i: number) => number, hot: (i: number) => boolean): void {
    for (const [i, one] of RAYS.entries()) {
      const [long, wide] = [reach(i), thick(i)];
      if (long < 0.05 || wide < 0.01) continue;
      const [sin, cos] = [Math.sin(one.turn), Math.cos(one.turn)];
      const a: P3 = [sin * from, FLOOR + high, cos * from];
      const flat = Math.cos(one.up) * long;
      const b: P3 = [a[0] + sin * flat, a[1] + Math.sin(one.up) * long, a[2] + cos * flat];
      if (near(LENS.blow, a, b) < 1.5) continue;
      m.compose(at.set(...a), spin.setFromEuler(turn.set(-one.up, one.turn, 0)), size.set(wide, wide * 0.6, long));
      (hot(i) ? white : gold).put(m);
    }
  }
  const clear = (): void => (white.clear(), gold.clear());
  const show = (): void => (white.show(), gold.show());
  return {
    show(t) {
      clear();
      const s = t - HOUR.lands;
      if (s >= 0 && t < CUT.star) shoot(RIM - 0.5, 0.05, (i) => RAYS[i]!.long * held((s - RAYS[i]!.late) / 0.09) ** 0.6 + 0.5, (i) => RAYS[i]!.wide * (1 - smooth(0.08, 0.3, s - RAYS[i]!.late * 2)), (i) => i % 3 > 0 && s < 0.2);
      show();
    },
    hide() {
      clear();
      show();
    },
  };
}

// ---------- Splinters that hang ----------

/** They are flung out, and for a moment time has them by the collar. */
const FLUNG = Array.from({ length: 34 }, (_, i) => ({ turn: ((i + odd(i, 91)) / 34) * TAU, fast: 9 + 20 * odd(i, 92), up: 3 + 10 * odd(i, 93), size: 0.1 + 0.2 * odd(i, 94) ** 2, spins: 5 + 9 * odd(i, 95) }))
  // None before his face, and none that would hide him.
  .filter(({ turn }) => Math.cos(turn - AHEAD - Math.PI) < 0.93);
export function flungAt(t: number): { at: P3; turn: P3; size: number }[] {
  const s = t - HOUR.lands;
  if (s < 0 || t >= CUT.star) return [];
  const own = 0.13 * (1 - Math.exp(-s / 0.045)) + 0.16 * s;
  return FLUNG.map(({ turn, fast, up, size, spins }, i) => {
    const r = RIM - 0.3 + fast * own;
    return { at: [Math.sin(turn) * r, FLOOR + 0.1 + up * own - 5 * own * own, Math.cos(turn) * r] as P3, turn: [spins * own + i, turn, spins * 0.7 * own] as P3, size: size * held(s / 0.03) };
  }).filter(({ at }) => Math.hypot(...at.map((v, k) => v - LENS.blow[k]!)) > 1.7);
}
