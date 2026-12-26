import { Euler, Matrix4, Quaternion, Vector3 } from "three";
import { blend, hex, norm, PaintMesh, type Rgb, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import type { Kit, Thing } from "../things";
import { luck } from "./sootling-rig";
import { paint, TURN } from "./terror-kit";

/** Soot in the air as a painter would lay it: swirls of dabs, flakes, chips of clay, and blazes of pale fire. */

type Point = { p: Vec3; middle: Vec3; color: Rgb; glow?: number };
/** Rounds of points one above the other, closed into a skin. */
function skin(mesh: PaintMesh, rows: number, sides: number, at: (v: number, a: number) => Point, id = mesh.freshId()): void {
  const corner = (r: number, s: number): void => {
    const { p, middle, color, glow = 0 } = at(r / rows, ((s % sides) / sides) * TURN);
    mesh.vertex(p, norm([p[0] - middle[0], p[1] - middle[1] + 1e-4, p[2] - middle[2]]), { ...paint("#000000"), id, color, glow });
  };
  for (let r = 0; r < rows; r++) for (let s = 0; s < sides; s++) for (const [row, side] of [[r, s], [r, s + 1], [r + 1, s], [r, s + 1], [r + 1, s + 1], [r + 1, s]] as const) corner(row, side);
}
const [NIGHT, SMUT, DUST, LIGHT] = [hex("#17151c"), hex("#3a3642"), hex("#3a3743"), hex("#8a8594")];

/**
 * A swirl of soot about a metre wide, as the sky here is painted: curved dabs of the brush that follow one another round a middle, close
 * together inside and torn at the edge. A closed skin of any kind looks like a boulder. So most dabs are turned inside out: of those only
 * the ink of the outline is drawn, flat and black, and every `lights`th one lies on top as a stroke with colour.
 */
const swirl = (dabs: number, lights: number, dark: Rgb, light: Rgb) => (): PaintMesh => {
  const mesh = new PaintMesh();
  const [out, way, side] = [new Vector3(), new Vector3(), new Vector3()];
  for (let n = 0; n < dabs; n++) {
    const id = mesh.freshId();
    const inked = n % lights !== 0;
    const own = (k: number): number => luck(n * 5.3 + k);
    // Spread evenly over a ball; most turn the same way round, each a little askew.
    const [high, a] = [1 - (2 * (n + 0.5)) / dabs, n * 2.4];
    const flat = Math.sqrt(1 - high * high);
    out.set(Math.sin(a) * flat, high, Math.cos(a) * flat);
    way.set(1.3 * (own(1) - 0.5), 1, 1.5 * (own(2) - 0.5)).cross(out).normalize();
    const [far, long, wide] = [(inked ? 0.16 : 0.3) + (inked ? 0.28 : 0.2) * own(3) ** 0.8, 0.6 + 0.7 * own(4), inked ? 0.075 + 0.075 * own(5) : 0.02 + 0.035 * own(5)];
    const lit = Math.min(1, Math.max(0, 0.3 + 0.35 * high + 0.4 * (own(6) - 0.5)));
    skin(mesh, 5, 3, (v, round) => {
      // It winds outwards along its way, thick behind its head and thin at its tail; and it is lit as part of the heap, not for itself.
      const [turn, r] = [(v - 0.5) * 2 * long, far * (0.86 + 0.34 * v * v)];
      const p = out.clone().multiplyScalar(Math.cos(turn)).addScaledVector(way, Math.sin(turn)).multiplyScalar(r);
      side.crossVectors(way, out).multiplyScalar(inked ? -1 : 1);
      const broad = wide * Math.sin(Math.PI * v ** 0.72) ** 0.8 + 0.002;
      p.addScaledVector(side, Math.sin(round) * broad).addScaledVector(out, Math.cos(round) * broad * 0.4);
      return { middle: [0, -0.2, 0], p: [p.x, p.y, p.z], color: blend(dark, light, Math.min(1, lit * (0.7 + 0.5 * v))) };
    }, id);
  }
  return mesh;
};
/** Soot that burns up harms nobody but its own kind: neither amber nor ember. */
export const FLARE = paint("#efe6d2");
/** A blaze of tongues out of one root, as wide as it is high: the middle ones tall, those outside bent outwards, white at the root and dark as smoke at the tip. */
function blaze(): PaintMesh {
  const mesh = new PaintMesh();
  const [hot, tip] = [hex("#fff8e8"), hex("#3b3448")];
  for (let n = 0; n < 9; n++) {
    const id = mesh.freshId();
    const [a, far] = [n * 2.4, 0.052 * n];
    const [tall, wide, bends] = [(1 - 0.075 * n) * (0.75 + 0.4 * luck(n + 3)), 0.13 - 0.007 * n, 0.1 + 0.03 * n];
    skin(mesh, 7, 4, (v, round) => {
      const lean = far + bends * v * v + 0.05 * Math.sin(v * 7 + n * 2);
      const middle: Vec3 = [Math.sin(a + 0.5 * v) * lean, v * tall, Math.cos(a + 0.5 * v) * lean];
      const broad = wide * (1 - v) ** 0.75 * (0.75 + 0.5 * Math.sin(Math.PI * Math.min(1, v * 1.6))) + 0.002;
      return { middle, p: [middle[0] + Math.sin(round) * broad, middle[1], middle[2] + Math.cos(round) * broad], color: v < 0.3 ? blend(hot, FLARE.color, v * 3.3) : blend(FLARE.color, tip, Math.min(1, (v - 0.3) * 1.75) ** 1.3), glow: 1.7 * Math.max(0, 1 - 1.25 * v) };
    }, id);
  }
  return mesh;
}
/** A flake or a chip: flat, pointed, with a light side. */
const flake = (dark: string, light: string, thick: number, glow = 0) => (): PaintMesh => {
  const mesh = new PaintMesh();
  skin(mesh, 2, 5, (v, a) => {
    const wide = Math.sin(v * Math.PI) * (0.42 + 0.14 * Math.sin(a * 2 + 1));
    return { middle: [0, 0, 0], p: [Math.sin(a) * wide, (v - 0.5) * thick, Math.cos(a) * wide], color: hex(a < 2.6 ? light : dark), glow };
  });
  return mesh;
};
const MESHES = { swirl: [swirl(44, 4, NIGHT, SMUT), 90], puff: [swirl(24, 2, DUST, LIGHT), 60], blaze: [blaze, 60], flake: [flake("#131118", "#3a3640", 0.25), 120], clay: [flake("#4a2b22", "#9a6049", 0.45), 60], spark: [flake("#cfc4ae", "#efe6d2", 0.5, 1.2), 90] } as const;
export type Piece = keyof typeof MESHES;

interface Flying { what: Piece; at: Vec3; v: Vec3; t: number; lasts: number; size: number; turn: number }
export interface Thrown { fast?: number; up?: number; size?: number; lasts?: number; around?: number; after?: number }
/** What is too heavy to float. */
const FALLS: Partial<Record<Piece, number>> = { flake: 3.2, clay: 9.5, spark: 5 };

/** Draws them, and lets those that fly go on by themselves until they are gone. */
export function createSoot({ thing }: Pick<Kit, "thing">) {
  const things = Object.fromEntries(Object.entries(MESHES).map(([name, [mesh, most]]) => [name, thing(mesh(), most)])) as Record<Piece, Thing>;
  const [place, at, spin, size, turned] = [new Matrix4(), new Vector3(), new Quaternion(), new Vector3(), new Euler()];
  let flying: Flying[] = [];
  let count = 0;
  let drawn: Partial<Record<Piece, number>> = {};
  const put = (what: Piece, [x, y, z]: Vec3, [w, h, d]: Vec3, turn = 0, nod = 0): void => {
    const n = drawn[what] ?? 0;
    // A shape without thickness has no normals; and more than there is room for are left out.
    if (Math.min(w, h, d) < 0.004 || n >= MESHES[what][1]) return;
    drawn[what] = n + 1;
    things[what].put(place.compose(at.set(x, y, z), spin.setFromEuler(turned.set(nod, turn, nod * 0.7)), size.set(w, h, d)));
  };
  return {
    put,
    begin(): void {
      drawn = {};
      for (const one of Object.values(things)) one.clear();
    },
    throws(what: Piece, [x, y, z]: Vec3, many: number, { fast = 1, up = 1, size: big = 0.2, lasts = 0.8, around = 0.1, after = 0 }: Thrown = {}): void {
      for (let i = 0; i < many; i++) {
        const own = (n: number): number => luck(count * 1.7 + n * 13);
        count++;
        const [a, out] = [((i + own(1)) / many) * TURN, fast * (0.4 + own(2))];
        flying.push({ what, at: [x + Math.sin(a) * around, y, z + Math.cos(a) * around], v: [Math.sin(a) * out, up * (0.5 + own(3)), Math.cos(a) * out], t: -after, lasts: lasts * (0.7 + 0.6 * own(4)), size: big * (0.6 + 0.8 * own(5)), turn: own(6) * TURN });
      }
    },
    end(dt: number): void {
      for (const one of flying) {
        one.t += dt;
        const k = one.t / one.lasts;
        if (k < 0 || k >= 1) continue;
        // Smoke is held back by the air, clay is not.
        const falls = FALLS[one.what] ?? 0;
        const slow = Math.exp(-(one.what === "clay" ? 0.2 : 2.4) * dt);
        one.v = [one.v[0] * slow, one.v[1] * (falls ? 1 : slow ** 0.4) - falls * dt, one.v[2] * slow];
        one.at = [one.at[0] + one.v[0] * dt, falls ? Math.max(0.02, one.at[1] + one.v[1] * dt) : one.at[1] + one.v[1] * dt, one.at[2] + one.v[2] * dt];
        const s = falls ? one.size * Math.min(1, 4 * (1 - k)) : one.size * Math.sin(Math.PI * (0.12 + 0.88 * k) ** 0.65);
        if (falls) put(one.what, one.at, [s, s, s], one.turn, one.turn + one.t * 9);
        else put(one.what, one.at, one.what === "blaze" ? [s, s * 1.3, s] : [s, s * 0.85, s], one.turn + 0.8 * k);
      }
      flying = flying.filter(({ t, lasts }) => t < lasts);
      for (const one of Object.values(things)) one.show();
    },
  };
}
