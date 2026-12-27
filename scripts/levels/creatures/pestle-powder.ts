import { Euler, Matrix4, Quaternion, Vector3 } from "three";
import { blend, hex, norm, PaintMesh, type Rgb, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { smooth } from "../../arena/creatures/rig";
import type { Kit, Thing } from "../things";
import { paint, TURN } from "./terror-kit";

/** The Pestle's powder in the air: soft heaps that swell, drift and thin out. */

export const luck = (n: number): number => { const v = Math.sin(n * 91.7 + 4.3) * 43758.5453; return v - Math.floor(v); };

/**
 * Heaps of powder rolled into one another, about a metre wide. One outline goes round them all, and they shine a little by
 * themselves: with a line about each, or unlit in the night, they turn into cabbages and stones.
 */
function heap(dark: Rgb, middle: Rgb, light: Rgb): PaintMesh {
  const mesh = new PaintMesh();
  const id = mesh.freshId();
  const [rows, sides] = [5, 8];
  for (const [x, y, z, r] of [[0, 0, 0, 0.34], [0.27, -0.05, 0.08, 0.24], [-0.25, -0.03, 0.12, 0.23], [0.02, -0.06, -0.27, 0.23], [0.08, 0.2, 0.03, 0.19]] as const) {
    const corner = (row: number, side: number): void => {
      const [v, a] = [row / rows, ((side % sides) / sides) * TURN + r * 9];
      const far = Math.sin(v * Math.PI) ** 0.85 * r * (1 + 0.1 * Math.sin(a * 3 + r * 20 + v * 5)) + 0.003;
      const p: Vec3 = [x + Math.sin(a) * far, y - r * 0.85 * Math.cos(v * Math.PI), z + Math.cos(a) * far];
      const high = smooth(-0.3, 0.38, p[1] + 0.05 * Math.sin(a * 2));
      mesh.vertex(p, norm([p[0] - x, p[1] - y + 1e-4, p[2] - z]), { ...paint("#000000"), id, color: high < 0.5 ? blend(dark, middle, high * 2) : blend(middle, light, high * 2 - 1), glow: 0.6 });
    };
    for (let q = 0; q < rows; q++) for (let n = 0; n < sides; n++) for (const [row, side] of [[q, n], [q, n + 1], [q + 1, n], [q, n + 1], [q + 1, n + 1], [q + 1, n]] as const) corner(row, side);
  }
  return mesh;
}
const MESHES = {
  /** What lies about him and does harm, and the paler one that harms its own kind. */
  mint: [() => heap(hex("#2f9470"), hex("#58cf9e"), hex("#b4ffdc")), 90],
  pale: [() => heap(hex("#7db3a2"), hex("#b5e3d2"), hex("#f0fff8")), 70],
} as const;
export type Powder = keyof typeof MESHES;
const CLEAR = { gone: 1.2, whole: 3 } as const;
interface Puff { what: Powder; at: Vec3; v: Vec3; t: number; lasts: number; size: number; turn: number }

export function createPowder({ thing }: Pick<Kit, "thing">) {
  const things = Object.fromEntries(Object.entries(MESHES).map(([name, [mesh, most]]) => [name, thing(mesh(), most)])) as Record<Powder, Thing>;
  const [place, at, spin, size, turned] = [new Matrix4(), new Vector3(), new Quaternion(), new Vector3(), new Euler()];
  const drawn: Record<Powder, number> = { mint: 0, pale: 0 };
  let puffs: Puff[] = [];
  let count = 0;
  let eye: Vec3 | null = null;
  const put = (what: Powder, [x, y, z]: Vec3, whole: number, tall: number, turn: number): void => {
    // Before the camera a heap would be a wall: it is gone at `CLEAR.gone` metres from it, and whole again at `CLEAR.whole`.
    const near = eye ? Math.min(1, Math.max(0, (Math.hypot(x - eye[0], y - eye[1], z - eye[2]) - whole / 2 - CLEAR.gone) / (CLEAR.whole - CLEAR.gone))) : 1;
    const [wide, high] = [whole * near, tall * near];
    // A shape without thickness has no normals; and more than there is room for are left out.
    if (Math.min(wide, high) < 0.02 || drawn[what] >= MESHES[what][1]) return;
    drawn[what]++;
    things[what].put(place.compose(at.set(x, y, z), spin.setFromEuler(turned.set(0, turn, 0)), size.set(wide, high, wide)));
  };
  return {
    put,
    begin(from: Vec3 | null = null): void {
      eye = from;
      for (const what of ["mint", "pale"] as const) {
        drawn[what] = 0;
        things[what].clear();
      }
    },
    /** Throws up `many` puffs that swell, slow down and thin out. `way` is the heading they go to, or all round. */
    throws(what: Powder, [x, y, z]: Vec3, many: number, { fast = 1, up = 1, big = 0.4, lasts = 0.8, way = null as number | null } = {}): void {
      for (let i = 0; i < many; i++) {
        const own = (n: number): number => luck(count * 1.7 + n * 13);
        count++;
        const [a, out] = [way === null ? ((i + own(1)) / many) * TURN : way + (own(1) - 0.5) * 0.9, fast * (0.5 + 0.7 * own(2))];
        puffs.push({ what, at: [x, y, z], v: [Math.sin(a) * out, up * (0.5 + 0.8 * own(3)), Math.cos(a) * out], t: 0, lasts: lasts * (0.7 + 0.6 * own(4)), size: big * (0.7 + 0.6 * own(5)), turn: own(6) * TURN });
      }
    },
    end(dt: number): void {
      for (const puff of puffs) {
        const slow = Math.exp(-2.6 * dt);
        puff.t += dt;
        puff.v = [puff.v[0] * slow, puff.v[1] * slow, puff.v[2] * slow];
        puff.at = [puff.at[0] + puff.v[0] * dt, puff.at[1] + puff.v[1] * dt, puff.at[2] + puff.v[2] * dt];
        const k = puff.t / puff.lasts;
        if (k < 1) put(puff.what, puff.at, puff.size * Math.sin(Math.PI * (0.15 + 0.85 * k) ** 0.6), puff.size * 0.85 * Math.sin(Math.PI * (0.15 + 0.85 * k) ** 0.6), puff.turn + 0.8 * k);
      }
      puffs = puffs.filter(({ t, lasts }) => t < lasts);
      for (const one of Object.values(things)) one.show();
    },
  };
}
