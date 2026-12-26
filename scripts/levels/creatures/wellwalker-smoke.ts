import { Matrix4, Quaternion, Vector3 } from "three";
import { blend, hex, norm, PaintMesh, type Rgb, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import type { Kit, Thing } from "../things";
import { paint, TURN } from "./terror-kit";

/** What comes out of the Well-Crawler and off the floor under it, modelled as a painter would lay it: strokes of smoke, tongues of flame, dust and chips. */

/** A round of points at each height, closed into a skin; `at` says where a point lies and how light it is there. */
function skin(mesh: PaintMesh, rows: number, sides: number, at: (v: number, a: number) => { p: Vec3; middle: Vec3; color: Rgb; glow?: number }, id = mesh.freshId()): void {
  const corner = (r: number, s: number): void => {
    const { p, middle, color, glow = 0 } = at(r / rows, ((s % sides) / sides) * TURN);
    mesh.vertex(p, norm([p[0] - middle[0], p[1] - middle[1] + 1e-4, p[2] - middle[2]]), { ...paint("#000000"), id, color, glow });
  };
  for (let r = 0; r < rows; r++) for (let s = 0; s < sides; s++) for (const [row, side] of [[r, s], [r, s + 1], [r + 1, s], [r, s + 1], [r + 1, s + 1], [r + 1, s]] as const) corner(row, side);
}
const [SOOT, HAZE, CREST] = [hex("#1b1a26"), hex("#343446"), hex("#5a5b70")];
/** One long curl of smoke, a metre high: it winds as it rises, thin where it begins and rolled in at its end. */
function wisp(): PaintMesh {
  const mesh = new PaintMesh();
  skin(mesh, 13, 5, (v, a) => {
    const turn = v * 6.4;
    const swing = 0.04 + 0.27 * v ** 1.3;
    const middle: Vec3 = [Math.sin(turn) * swing, v - 0.16 * Math.max(0, v - 0.72) * 3, Math.cos(turn) * swing - 0.05];
    const wide = 0.1 * Math.sin(Math.PI * v ** 0.7) ** 0.8 * (1 + 0.24 * Math.sin(v * 17 + a));
    const lit = 0.5 + 0.5 * Math.sin(a + v * 5);
    return { middle, p: [middle[0] + Math.sin(a) * wide, middle[1] + 0.35 * wide * Math.cos(a + 1), middle[2] + Math.cos(a) * wide * 0.62], color: lit > 0.7 ? blend(HAZE, CREST, v) : blend(SOOT, HAZE, 0.3 + 0.6 * lit) };
  });
  return mesh;
}
/** Oil that burns in its own throat: neither amber nor ember, for it is no target and does him no harm. */
const [PALE, COOL] = [hex("#efe6d2"), hex("#8f93b4")];
function tongue(): PaintMesh {
  const mesh = new PaintMesh();
  skin(mesh, 7, 5, (v, a) => {
    const middle: Vec3 = [0.13 * Math.sin(v * 3.4) * v, v, 0.07 * Math.sin(v * 5) * v];
    const wide = 0.12 * Math.sin(Math.PI * Math.min(1, v * 0.86 + 0.14)) ** 1.3 * (1 - 0.35 * v);
    return { middle, p: [middle[0] + Math.sin(a) * wide, v, middle[2] + Math.cos(a) * wide * 0.7], color: blend(PALE, COOL, Math.min(1, v ** 1.3 + 0.25 * (0.5 + 0.5 * Math.sin(a + v * 6)))), glow: 0.95 * (1 - 0.8 * v) };
  });
  return mesh;
}
/** Heaps that have rolled into one another: `flat` for dust on the floor, round for smoke. */
const heaps = (under: string, over: string, flat: number, balls: readonly (readonly [x: number, y: number, z: number, r: number])[]) => (): PaintMesh => {
  const mesh = new PaintMesh();
  const [dark, light] = [hex(under), hex(over)];
  // One id for all: no line is drawn where one goes into the next.
  const id = mesh.freshId();
  for (const [x, up, z, r] of balls) {
    skin(mesh, 5, 7, (v, a) => {
      const bumps = 1 + 0.12 * Math.sin(a * 3 + r * 20 + v * 5) * Math.sin(v * Math.PI);
      const far = Math.sin(v * Math.PI) ** 0.85 * r * bumps + 0.004;
      const y = up + r * flat * (1 - Math.cos(v * Math.PI)) * bumps;
      return { middle: [x, up + r * flat, z], p: [x + Math.sin(a + v) * far, y, z + Math.cos(a + v) * far], color: blend(dark, light, Math.min(1, Math.max(0, (v - 0.25) * 1.3 + 0.2 * Math.sin(a * 2 + v * 7)))) };
    }, id);
  }
  return mesh;
};
const puff = heaps("#6a6796", "#8f8cb6", 0.36, [[0, 0, 0, 0.46], [0.44, 0, 0.12, 0.32], [-0.4, 0, 0.2, 0.3], [0.05, 0, 0.42, 0.26]]);
const billow = heaps("#17161f", "#454559", 0.85, [[0, -0.42, 0, 0.47], [0.2, -0.16, 0.08, 0.4], [-0.21, -0.2, 0.12, 0.37], [-0.03, 0.06, -0.12, 0.34]]);
/** A splinter of stone or a drop: longer than wide, with a light side. */
const chip = (dark: string, light: string, glow = 0) => (): PaintMesh => {
  const mesh = new PaintMesh();
  skin(mesh, 2, 4, (v, a) => {
    const wide = Math.sin(v * Math.PI) * 0.36;
    return { middle: [0, 0, 0], p: [Math.sin(a) * wide, v - 0.5, Math.cos(a) * wide * 0.7], color: a < 2 ? hex(light) : hex(dark), glow };
  });
  return mesh;
};
const MESHES = { wisp: [wisp, 60], tongue: [tongue, 24], puff: [puff, 120], billow: [billow, 60], stone: [chip("#373a44", "#7d7f8c"), 60], drop: [chip("#26323f", "#6f8598"), 60], glass: [chip("#a59c86", "#efe6d2", 0.7), 40] } as const;
export type Piece = keyof typeof MESHES;

interface Flying { what: Piece; x: number; y: number; z: number; vx: number; vy: number; vz: number; t: number; lasts: number; size: number; turn: number; falls: number }
/** Draws them, and lets those that fly go on by themselves until they are gone. */
export function createSmoke({ thing }: Kit) {
  const things = Object.fromEntries(Object.entries(MESHES).map(([name, [mesh, most]]) => [name, thing(mesh(), most)])) as Record<Piece, Thing>;
  const [place, at, spin, size, axis] = [new Matrix4(), new Vector3(), new Quaternion(), new Vector3(), new Vector3()];
  let flying: Flying[] = [];
  let drawn: Partial<Record<Piece, number>> = {};
  const put = (what: Piece, [x, y, z]: Vec3, [w, h, d]: Vec3, turn: number, tilt = 0): void => {
    const count = drawn[what] ?? 0;
    // A shape without thickness has no normals; and more than there is room for are left out.
    if (Math.min(w, h, d) < 0.004 || count >= MESHES[what][1]) return;
    drawn[what] = count + 1;
    spin.setFromAxisAngle(axis.set(Math.cos(turn), 0, Math.sin(turn)), tilt);
    things[what].put(place.compose(at.set(x, y, z), spin.multiply(new Quaternion().setFromAxisAngle(axis.set(0, 1, 0), turn)), size.set(w, h, d)));
  };
  return {
    put,
    begin(): void {
      drawn = {};
      for (const one of Object.values(things)) one.clear();
    },
    /** Throws `count` pieces outwards from a ring of radius `r` round a place, or from a piece of one, at once or `after` some seconds. */
    throws(what: Piece, [x, y, z]: Vec3, count: number, { r = 0, fast = 1, up = 0, size: big = 0.3, lasts = 0.8, from = 0, to = TURN, after = 0 }: { r?: number; fast?: number; up?: number; size?: number; lasts?: number; from?: number; to?: number; after?: number } = {}): void {
      const heavy = !["puff", "wisp", "billow"].includes(what);
      for (let i = 0; i < count; i++) {
        const luck = (n: number): number => (Math.sin((i + 1) * n + x * 7.1 + z * 3.3) * 4375.85 + 5000) % 1;
        const a = from + ((i + 0.2 + 0.6 * luck(12.9)) / count) * (to - from);
        const out = fast * (0.6 + 0.8 * luck(78.2));
        flying.push({ what, x: x + Math.sin(a) * r, y, z: z + Math.cos(a) * r, vx: Math.sin(a) * out, vy: up * (0.6 + 0.8 * luck(37.7)), vz: Math.cos(a) * out, t: -after, lasts: lasts * (0.75 + 0.5 * luck(5.3)), size: big * (0.65 + 0.7 * luck(9.1)), turn: a, falls: heavy ? 9 : 0 });
      }
    },
    end(dt: number): void {
      for (const one of flying) {
        one.t += dt;
        const k = one.t / one.lasts;
        if (k < 0 || k >= 1) continue;
        // Dust is held back by the air, a stone is not.
        const slow = one.falls ? 1 : Math.exp(-3.2 * dt);
        [one.vx, one.vz, one.vy] = [one.vx * slow, one.vz * slow, one.vy * slow - one.falls * dt];
        [one.x, one.y, one.z] = [one.x + one.vx * dt, Math.max(one.falls ? 0.02 : -1, one.y + one.vy * dt), one.z + one.vz * dt];
        if (one.falls) {
          const s = one.size * Math.min(1, 5 * (1 - k));
          put(one.what, [one.x, one.y, one.z], [s, s * 1.5, s], one.turn, one.t * 9);
        } else {
          const s = one.size * Math.sin(Math.PI * Math.min(1, 0.12 + 0.88 * k) ** 0.6);
          put(one.what, [one.x, one.y, one.z], one.what === "wisp" ? [s * 1.3, s * 2, s * 1.3] : one.what === "billow" ? [s, s, s] : [s * (0.8 + 0.7 * k), s * (0.75 - 0.2 * k), s * (0.8 + 0.7 * k)], one.turn + 0.7 * k);
        }
      }
      flying = flying.filter(({ t, lasts }) => t < lasts);
      for (const one of Object.values(things)) one.show();
    },
  };
}
