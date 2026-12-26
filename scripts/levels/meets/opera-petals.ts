import { Euler, Matrix4, Vector3 } from "three";
import { HUSH as T } from "../../../src/levels/meets/opera";
import { FINE_STROKES, hex, PaintMesh, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { odd, TAU } from "../../arena/midnight/scene-strokes";
import type { Kit } from "../things";
import { held, mix, smooth } from "./camera";
import { petalAt } from "./opera-cameras";

/** A cupped petal, pale and notched where it curls back, dark wine at the heel. */
export function petal(): PaintMesh {
  const mesh = new PaintMesh();
  const rows = [[-0.1, 0.014, 0.035], [-0.015, 0.074, 0], [0.061, 0.089, 0.004], [0.1, 0.065, 0.027]] as const;
  const colors = ["#a3135e", "#e83475", "#ff99b8"].map(hex);
  const back = ["#570f44", "#951763", "#df5688"].map(hex);
  const point = (i: number, x: number, dz: number): Vec3 => {
    const [y, w, z] = rows[i]!;
    return [w * x, y - (i === 3 ? (x === 0 ? 0.019 : x * x * 0.012) : 0), z + 0.24 * w * x * x + dz];
  };
  for (let i = 0; i < 3; i++) for (let x = -1; x < 1; x += 0.5) {
    const side = x + 0.5;
    mesh.quad(point(i, x, 0), point(i, side, 0), point(i + 1, side, 0), point(i + 1, x, 0), { color: colors[i]!, map: FINE_STROKES, glow: 0.92, id: 1 });
    mesh.quad(point(i, side, -0.003), point(i, x, -0.003), point(i + 1, x, -0.003), point(i + 1, side, -0.003), { color: back[i]!, map: FINE_STROKES, glow: 0.8, id: 2 });
  }
  return mesh;
}

const COUNT = 165;
const petals = Array.from({ length: COUNT }, (_, i) => ({
  arm: (i % 5) * TAU / 5, along: (Math.floor(i / 5) + odd(i, 2)) * 5 / COUNT,
  turn: odd(i, 3) * TAU, size: 0.7 + odd(i, 4), speed: 2 + 3 * odd(i, 5), spread: odd(i, 6),
}));

export function createPetals(kit: Kit) {
  const flock = kit.thing(petal(), COUNT + 1);
  const [pose, spin, scale] = [new Matrix4(), new Euler(), new Vector3()];
  const lens = new Vector3();
  const put = (x: number, y: number, z: number, tilt: number, turn: number, roll: number, size: number): void => {
    // Even in the rush, nothing brushes the lens or covers the whole face.
    size *= smooth(0.39, 1.24, (x - lens.x) ** 2 + (y - lens.y) ** 2 + (z - lens.z) ** 2);
    if (size < 0.04) return;
    flock.put(pose.makeRotationFromEuler(spin.set(tilt, turn, roll, "YXZ")).scale(scale.setScalar(size)).setPosition(x, y, z));
  };
  function rose(t: number): void {
    const k = smooth(T.above, T.opens, t);
    const burst = Math.max(0, t - T.opens);
    const out = 1 - Math.exp(-burst * 2.8);
    const gone = 1 - smooth(T.opens + 1.15, T.jewel - 0.05, t);
    for (const { arm, along, turn, size, speed, spread } of petals) {
      const a = arm + along * 2.3 + k * 3.8 + 0.2 * turn + out * 1.8;
      const r = 0.35 + along * mix(7.7, 2.2, k) + 0.65 * spread + out * (3 + 5.2 * spread);
      const y = 0.21 + spread * 0.63 + (1 - along) * k * 2.3 + out * (2.1 + 4 * along) - 0.76 * burst * burst;
      const z = 344 + 6 * k + r * Math.cos(a);
      put(r * Math.sin(a), y, z, 1.25 + 0.4 * Math.sin(speed * t) + burst * speed, a, turn + t, size * gone * (1.45 - 0.6 * out));
    }
  }
  // In the intake even the falling petals are pulled backwards. Hold every one still, then knock it past the spectator.
  function storm(t: number): void {
    const k = smooth(T.breath, T.still, t);
    const fade = 1 - smooth(T.name, T.ends - 0.85, t);
    for (const { arm, along, turn, size, speed, spread } of petals) {
      const a = arm + turn + k * 2.1;
      const z = 349 - along * mix(11, 6.9, k);
      const since = Math.max(0, t - T.screams - (348.76 - z) / 12.12);
      const fly = held(1 - Math.exp(-since * 1.3));
      const r = (0.8 + along * 3.2 + 1.4 * spread) * (1.35 - 0.48 * k) + 2.1 * fly;
      const x = Math.cos(a) * r;
      const y = Math.max(0.26, 3.6 + Math.sin(a) * r - along * 1.5 + fly * 2.6 - since * since);
      const on = z - fly * (10.4 + speed);
      const near = smooth(0.35, 1.1, Math.abs(x) + Math.abs(on - 338.3));
      put(x, y, on, turn + (k + since) * speed, a + 8 * fly, a + (k + since) * 3, size * fade * near);
    }
  }
  flock.show();
  return {
    show(t: number, eye: Vec3) {
      lens.set(...eye);
      flock.clear();
      if (t >= T.petal && t < T.opens) {
        const [x, y, z] = petalAt(t);
        put(x, y, z, 0.5 * Math.sin(3 * t), 0.85 * Math.cos(4 * t), 2 * t, 1.08);
      }
      if (t >= T.above && t < T.jewel) rose(t);
      if (t >= T.breath && t < T.ends - 0.85) storm(t);
      flock.show();
    },
    hide() {
      flock.clear();
      flock.show();
    },
  };
}
