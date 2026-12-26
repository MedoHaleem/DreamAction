import { Vector3 } from "three";
import { blend, cross, hex, norm, PaintMesh, random, type Rgb, scale, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import type { Bone, Part } from "../../arena/creatures/rig";

/**
 * The Unclaimed Dose as a shape: what was inside the Wrong Name. A starved figure, 2.9 m high, of blister packs that were
 * pressed empty: a spine of capsules, ribs of foil strips that open like a cupboard, a folded card for a face with two rows
 * of burst pockets, forearms that end in shears, strips that trail behind it, and the one full bottle in its breast.
 * Metres, its left is +x. All its bones begin with `d-`, for it shares one rig with the boxes it comes out of.
 */

const [LIGHT, FOIL, SHADE, DEEP] = [hex("#dce8ee"), hex("#93a3ba"), hex("#465070"), hex("#1b1e36")];
const [VOID, MINT, MAUVE, BONE, BLUE] = [hex("#07060f"), hex("#8cc4b9"), hex("#8a78b4"), hex("#d3dadd"), hex("#4b5688")];
const [EMBER, HOT] = [hex("#b83016"), hex("#ff4a22")];
const [AMBER, GLASS, WARM, CAP, PAPER] = [hex("#ffb02e"), hex("#a04e14"), hex("#fff2cf"), hex("#c9beac"), hex("#b9b59f")];
/** Foil catches what little light there is; it does not shine. */
const SHINE = 0.34;

const SIDES = [["L", 1], ["R", -1]] as const;
/** Where strips hang on it: round the hips and from the shoulders; `out` is the way each of them hangs away from it. */
export const TAILS: readonly { name: string; on: string; at: Vec3; out: readonly [x: number, z: number]; long: number; wide: number }[] = [
  { name: "0", on: "d-hips", at: [0.15, 1.42, 0.02], out: [0.8, 0.35], long: 0.92, wide: 0.105 },
  { name: "1", on: "d-hips", at: [0.13, 1.44, -0.15], out: [0.6, -0.6], long: 1.12, wide: 0.12 },
  { name: "2", on: "d-hips", at: [0, 1.45, -0.19], out: [0, -1], long: 1.24, wide: 0.12 },
  { name: "3", on: "d-hips", at: [-0.13, 1.44, -0.15], out: [-0.6, -0.6], long: 1.04, wide: 0.12 },
  { name: "4", on: "d-hips", at: [-0.15, 1.42, 0.02], out: [-0.8, 0.35], long: 0.98, wide: 0.105 },
  { name: "5", on: "d-chest", at: [0.24, 2.3, -0.17], out: [0.5, -0.8], long: 1.02, wide: 0.09 },
  { name: "6", on: "d-chest", at: [-0.24, 2.3, -0.17], out: [-0.5, -0.8], long: 0.9, wide: 0.09 },
];
/** The place of the bottle in its breast, as the breast is modelled. */
export const HEART: Vec3 = [0, 2.05, 0.07];
export const [HIP, KNEE, ANKLE]: readonly [Vec3, Vec3, Vec3] = [[0.11, 1.36, -0.08], [0.17, 0.74, 0.08], [0.17, 0.16, -0.08]];
export const [SHOULDER, ELBOW, WRIST]: readonly [Vec3, Vec3, Vec3] = [[0.29, 2.3, -0.04], [0.48, 1.72, -0.16], [0.5, 1.16, 0.02]];
/** The way a blade points as modelled, from the wrist, and how long it is. */
export const BLADE = { way: [0, -0.985, 0.17] as Vec3, long: 0.92 } as const;
const [RIB_AT, HEAD_AT, JAW_AT]: readonly [Vec3, Vec3, Vec3] = [[0.04, 2.08, -0.2], [0, 2.47, 0.04], [0, 2.52, 0.17]];

const sided = ([x, y, z]: Vec3, way: number): Vec3 => [x * way, y, z];
export const DOSE_BONES: readonly Bone[] = [
  { name: "d-hips", at: [0, 1.36, -0.08] },
  { name: "d-belly", parent: "d-hips", at: [0, 1.56, -0.13] },
  { name: "d-chest", parent: "d-belly", at: [0, 1.8, -0.17] },
  { name: "d-head", parent: "d-chest", at: HEAD_AT },
  { name: "d-jaw", parent: "d-head", at: JAW_AT },
  ...SIDES.flatMap(([side, way]): Bone[] => [
    { name: `d-ribs${side}`, parent: "d-chest", at: sided(RIB_AT, way) },
    { name: `d-arm${side}`, parent: "d-chest", at: sided(SHOULDER, way) },
    { name: `d-fore${side}`, parent: `d-arm${side}`, at: sided(ELBOW, way) },
    { name: `d-hand${side}`, parent: `d-fore${side}`, at: sided(WRIST, way) },
    { name: `d-thigh${side}`, parent: "d-hips", at: sided(HIP, way) },
    { name: `d-shin${side}`, parent: `d-thigh${side}`, at: sided(KNEE, way) },
    { name: `d-foot${side}`, parent: `d-shin${side}`, at: sided(ANKLE, way) },
  ]),
  ...TAILS.flatMap(({ name, on, at, long }): Bone[] => [
    { name: `d-tail${name}`, parent: on, at },
    { name: `d-end${name}`, parent: `d-tail${name}`, at: [at[0], at[1] - long * 0.48, at[2]] },
  ]),
  // It hangs on nothing, so that it can stay where it is while the rest of it folds up round it.
  { name: "d-bottle", at: HEART },
  { name: "d-ticket", parent: "d-bottle", at: [0.04, 2.2, 0.11] },
];

// ---------- Foil ----------

const V = (p: Vec3): Vector3 => new Vector3(...p);
const T = (v: Vector3): Vec3 => [v.x, v.y, v.z];
const SKY = new Vector3(0.25, 0.8, 0.55).normalize();
type Roll = () => number;

/** One crumpled facet: bright where it looks up and forward, dark below, and now and then a glint. */
function foil(mesh: PaintMesh, a: Vec3, b: Vec3, c: Vec3, id: number, roll: Roll, tint: Rgb = FOIL, glow = SHINE): void {
  const n = cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]);
  if (Math.hypot(...n) < 1e-9) return;
  const flat = norm(n);
  const lit = 0.5 + 0.5 * (flat[0] * SKY.x + flat[1] * SKY.y + flat[2] * SKY.z) + (roll() - 0.5) * 0.34;
  const color = lit > 0.78 ? blend(tint, LIGHT, Math.min(1, (lit - 0.78) * 3.2)) : lit > 0.42 ? blend(SHADE, tint, (lit - 0.42) / 0.36) : blend(DEEP, SHADE, Math.max(0, lit / 0.42));
  mesh.tri(a, b, c, flat, flat, flat, { color, id, glow });
}
const foilQuad = (mesh: PaintMesh, a: Vec3, b: Vec3, c: Vec3, d: Vec3, id: number, roll: Roll, tint?: Rgb, glow?: number): void => {
  foil(mesh, a, b, c, id, roll, tint, glow);
  foil(mesh, a, c, d, id, roll, tint, glow);
};

type Pocket = "full" | "burst" | "none";
/** A pocket of a blister pack: a dome with a pill under it, or a black hole with a torn lip. */
function pocket(mesh: PaintMesh, at: Vector3, across: Vector3, along: Vector3, out: Vector3, r: number, kind: Pocket, id: number, roll: Roll): void {
  if (kind === "none") return;
  const sides = 5;
  const turn = roll() * 2;
  const rim = (i: number, wide: number, up: number): Vec3 => {
    const a = turn + (i / sides) * Math.PI * 2;
    return T(at.clone().addScaledVector(across, Math.cos(a) * wide).addScaledVector(along, Math.sin(a) * wide).addScaledVector(out, up));
  };
  // Seen from outside, `across` to `along` goes round as the corners of a facet do.
  const flips = across.clone().cross(along).dot(out) < 0;
  const face = (a: Vec3, b: Vec3, c: Vec3, tint: Rgb, glow = SHINE): void => (flips ? foil(mesh, a, c, b, id, roll, tint, glow) : foil(mesh, a, b, c, id, roll, tint, glow));
  if (kind === "full") {
    const tint = [MINT, BONE, MAUVE, BONE][Math.floor(roll() * 4)]!;
    for (let i = 0; i < sides; i++) {
      face(rim(i, r, 0), rim(i + 1, r, 0), rim(i + 1, r * 0.6, r * 0.62), tint);
      face(rim(i, r, 0), rim(i + 1, r * 0.6, r * 0.62), rim(i, r * 0.6, r * 0.62), tint);
      if (i > 1) face(rim(0, r * 0.6, r * 0.62), rim(i - 1, r * 0.6, r * 0.62), rim(i, r * 0.6, r * 0.62), tint);
    }
    return;
  }
  const hole = (a: Vec3, b: Vec3, c: Vec3): void => {
    const [p, q, s] = flips ? [a, c, b] : [a, b, c];
    mesh.tri(p, q, s, T(out), T(out), T(out), { color: VOID, id, glow: 0 });
  };
  for (let i = 2; i < sides; i++) hole(rim(0, r, 0.004), rim(i - 1, r, 0.004), rim(i, r, 0.004));
  for (const i of [0, 2]) face(rim(i, r, 0.003), rim(i + 1, r, 0.003), rim(i + 0.6, r * 1.15, r * (0.5 + roll() * 0.4)), LIGHT);
}

interface Station {
  at: Vector3;
  across: Vector3;
  out: Vector3;
  wide: number;
}
/** A strip of foil along some stations, two-sided, its edges bent, with pockets on its outer side. */
function strip(mesh: PaintMesh, stations: readonly Station[], { pockets, rows = 1, seed, r = 0.36, back = true }: { pockets: (i: number, row: number) => Pocket; rows?: number; seed: number; r?: number; back?: boolean }): void {
  const [roll, id] = [random(seed), mesh.freshId()];
  const edges = stations.map(({ at, across, out, wide }) => {
    const lift = (roll() - 0.5) * wide * 0.16;
    const [a, b] = [0.5 + (roll() - 0.5) * 0.1, 0.5 + (roll() - 0.5) * 0.1];
    return [T(at.clone().addScaledVector(across, -wide * a).addScaledVector(out, lift)), T(at.clone().addScaledVector(across, wide * b).addScaledVector(out, -lift))] as const;
  });
  for (let i = 1; i < stations.length; i++) {
    const [[a, b], [d, c]] = [edges[i - 1]!, edges[i]!];
    const [from, to] = [stations[i - 1]!, stations[i]!];
    const flips = from.across.clone().cross(to.at.clone().sub(from.at)).dot(from.out) < 0;
    const under = (p: Vec3, o: Vector3): Vec3 => [p[0] - o.x * 0.006, p[1] - o.y * 0.006, p[2] - o.z * 0.006];
    const [ua, ub, uc, ud] = [under(a, from.out), under(b, from.out), under(c, to.out), under(d, to.out)];
    if (flips) {
      foilQuad(mesh, b, a, d, c, id, roll);
      if (back) foilQuad(mesh, ua, ub, uc, ud, id, roll, SHADE, SHINE * 0.6);
    } else {
      foilQuad(mesh, a, b, c, d, id, roll);
      if (back) foilQuad(mesh, ub, ua, ud, uc, id, roll, SHADE, SHINE * 0.6);
    }
    const along = to.at.clone().sub(from.at);
    const [cell, wide] = [along.length(), (from.wide + to.wide) / 2];
    along.normalize();
    for (let row = 0; row < rows; row++) {
      const kind = pockets(i - 1, row);
      const at = from.at.clone().lerp(to.at, 0.5).addScaledVector(from.across, ((row + 0.5) / rows - 0.5) * wide * 0.86).addScaledVector(from.out, 0.002);
      pocket(mesh, at, from.across, along, from.out, Math.min(cell, (wide * 0.9) / rows) * r, kind, id, roll);
    }
  }
}
/** Most of them were pressed out long ago. */
const pressed = (seed: number, full = 0.3): ((i: number, row: number) => Pocket) => {
  const roll = random(seed);
  return () => (roll() < full ? "full" : "burst");
};

/** A limb: a blister pack rolled up lengthways, three-sided and twisted, with pockets on the two sides that look outwards. */
function tube(mesh: PaintMesh, from: Vec3, to: Vec3, radii: readonly number[], seed: number, { out, sides = 3, twist = 0.5, pockets = true }: { out: Vec3; sides?: number; twist?: number; pockets?: boolean }): void {
  const [roll, id] = [random(seed), mesh.freshId()];
  const [a, b] = [V(from), V(to)];
  const way = b.clone().sub(a);
  const long = way.length();
  way.normalize();
  const u = V(out).addScaledVector(way, -V(out).dot(way)).normalize();
  const v = way.clone().cross(u);
  const n = radii.length - 1;
  const corner = (k: number, i: number): Vector3 => {
    const angle = ((i % sides) + 0.5) * ((Math.PI * 2) / sides) + twist * (k / n);
    const r = radii[k]!;
    return a.clone().addScaledVector(way, (long * k) / n).addScaledVector(u, Math.cos(angle) * r).addScaledVector(v, Math.sin(angle) * r);
  };
  const jag = Array.from({ length: n + 1 }, (_, k) => Array.from({ length: sides }, (_, i) => T(corner(k, i).multiplyScalar(1).addScaledVector(way, (roll() - 0.5) * 0.02))));
  for (let k = 0; k < n; k++) for (let i = 0; i < sides; i++) {
    const j = (i + 1) % sides;
    const [p, q, s, t] = [jag[k]![i]!, jag[k]![j]!, jag[k + 1]![j]!, jag[k + 1]![i]!];
    foilQuad(mesh, p, q, s, t, id, roll);
    if (!pockets || k === n - 1) continue;
    const mid = V(p).add(V(q)).add(V(s)).add(V(t)).multiplyScalar(0.25);
    const face = V(q).sub(V(p)).cross(V(t).sub(V(p))).normalize();
    // Not on the side that looks at itself.
    if (face.dot(u) < -0.35) continue;
    const across = V(q).sub(V(p)).normalize();
    pocket(mesh, mid.addScaledVector(face, 0.003), across, face.clone().cross(across), face, Math.min(long / n, radii[k]! * 1.7) * 0.34, roll() < 0.36 ? "full" : "burst", id, roll);
  }
  for (const [k, flips] of [[0, true], [n, false]] as const) for (let i = 2; i < sides; i++) {
    const [p, q, s] = [jag[k]![0]!, jag[k]![i - 1]!, jag[k]![i]!];
    if (flips) foil(mesh, q, p, s, id, roll);
    else foil(mesh, p, q, s, id, roll);
  }
}

/** A capsule between two places, half of it pale and half of it blue: a bone of its spine. */
function capsule(mesh: PaintMesh, from: Vec3, to: Vec3, r: number, seed: number): void {
  const [roll, id] = [random(seed), mesh.freshId()];
  const [a, b] = [V(from), V(to)];
  const way = b.clone().sub(a).normalize();
  const u = new Vector3(1, 0, 0).addScaledVector(way, -way.x).normalize();
  const v = way.clone().cross(u);
  const rings = [[0, 0.45], [0.14, 0.95], [0.5, 1], [0.86, 0.95], [1, 0.45]] as const;
  const sides = 6;
  const at = (k: number, i: number): Vec3 => {
    const angle = (i / sides) * Math.PI * 2;
    const [on, wide] = rings[k]!;
    return T(a.clone().lerp(b, on).addScaledVector(u, Math.cos(angle) * r * wide).addScaledVector(v, Math.sin(angle) * r * wide));
  };
  for (let k = 0; k < 4; k++) for (let i = 0; i < sides; i++) foilQuad(mesh, at(k, i), at(k, i + 1), at(k + 1, i + 1), at(k + 1, i), id, roll, k < 2 ? BLUE : BONE);
}

/** A splinter: a long thin pyramid. */
function shard(mesh: PaintMesh, at: Vec3, tip: Vec3, side: Vec3, wide: number, thick: number, id: number, roll: Roll, tint?: Rgb): void {
  const way = V(tip).sub(V(at)).normalize();
  const u = V(side).normalize();
  const v = way.clone().cross(u).normalize();
  const c = [[1, 0], [0, 1], [-1, 0], [0, -1]].map(([x, y]) => T(V(at).addScaledVector(u, x! * wide).addScaledVector(v, y! * thick)));
  for (let i = 0; i < 4; i++) foil(mesh, c[i]!, c[(i + 1) % 4]!, tip, id, roll, tint);
}

// ---------- Its parts ----------

/** Folded down the middle, so that it has a ridge for a nose; burst pockets look out of it. Its hood is drawn back to a point. */
const FACE = { low: 2.47, chin: 2.56, high: 2.88, half: 0.125, front: 0.27, edge: 0.17 } as const;
const facePoint = (x: number, y: number, off = 0): Vec3 => {
  const k = Math.abs(x) / FACE.half;
  const lean = (y - FACE.low) * -0.14;
  return [x, y, FACE.front + (FACE.edge - FACE.front) * k + lean + off];
};
function head(face: PaintMesh, jaw: PaintMesh, eyes: PaintMesh): void {
  const roll = random(77);
  const { low, chin, high, half } = FACE;
  const id = face.freshId();
  const rows = 4;
  const outline = (k: number): number => half * [0.86, 1, 1.02, 0.94, 0.62][k]!;
  for (let k = 0; k < rows; k++) {
    const [y0, y1] = [chin + ((high - chin) * k) / rows, chin + ((high - chin) * (k + 1)) / rows];
    const [w0, w1] = [outline(k), outline(k + 1)];
    for (const way of [1, -1]) {
      const [a, b, c, d] = [facePoint(0, y0), facePoint(way * w0, y0), facePoint(way * w1, y1), facePoint(0, y1)];
      if (way > 0) foilQuad(face, a, b, c, d, id, roll, LIGHT, 0.3);
      else foilQuad(face, b, a, d, c, id, roll, LIGHT, 0.3);
      const at = V(facePoint(way * w0 * 0.5, (y0 + y1) / 2, 0.006));
      const across = V(facePoint(way * w0, y0)).sub(V(facePoint(0, y0))).normalize();
      const out = way > 0 ? across.clone().cross(new Vector3(0, 1, 0.14).normalize()) : new Vector3(0, 1, 0.14).normalize().cross(across);
      const along = new Vector3(0, 1, -0.14).normalize();
      // The second row from above is what it sees with.
      const sees = k === 2;
      pocket(face, at, across, along, out.normalize(), sees ? 0.044 : 0.029, "burst", id, roll);
      if (sees) {
        const own = eyes.freshId();
        const p = (x: number, y: number): Vec3 => T(at.clone().addScaledVector(across, x).addScaledVector(along, y).addScaledVector(out, 0.012));
        const [l, r, u, d] = [p(-0.017, 0.004), p(0.017, 0.004), p(0, 0.02), p(0, -0.014)];
        for (const [e, f, g] of [[l, d, r], [l, r, u]] as const) {
          eyes.tri(e, f, g, T(out), T(out), T(out), { color: HOT, id: own, glow: 1 });
          eyes.tri(g, f, e, T(out), T(out), T(out), { color: HOT, id: own, glow: 1 });
        }
      }
    }
  }
  const [brow, nose] = [facePoint(outline(rows), high), facePoint(-outline(rows), high)];
  foil(face, facePoint(0, high), brow, nose, id, roll, LIGHT);
  // What is behind the card: crumpled round to a crest that is torn off high at the back.
  const hood = face.freshId();
  const rim: Vec3[] = [
    ...Array.from({ length: rows + 1 }, (_, k) => facePoint(outline(k), chin + ((high - chin) * k) / rows)),
    ...Array.from({ length: rows + 1 }, (_, k) => facePoint(-outline(rows - k), high - ((high - chin) * k) / rows)),
  ];
  const rings = [rim, ...([[0.86, 2.75, -0.02, 1.02], [0.6, 2.8, -0.15, 0.8], [0.3, 2.9, -0.27, 0.42]] as const).map(([wide, y, z, tall]) => rim.map((p): Vec3 => [p[0] * wide * (0.92 + roll() * 0.16), y + (p[1] - 2.72) * tall + (roll() - 0.5) * 0.02, z + (roll() - 0.5) * 0.03]))];
  const n = rim.length;
  for (let k = 1; k < rings.length; k++) for (let i = 0; i < n; i++) foilQuad(face, rings[k - 1]![i]!, rings[k]![i]!, rings[k]![(i + 1) % n]!, rings[k - 1]![(i + 1) % n]!, hood, roll);
  const last = rings[rings.length - 1]!;
  for (let i = 0; i < n; i++) foil(face, last[(i + 1) % n]!, last[i]!, [0.03, 3.0, -0.46], hood, roll, LIGHT);
  // Its jaw is the lower end of the card, torn off along the pockets.
  const own = jaw.freshId();
  const teeth = 6;
  const wide = half * 0.86;
  for (let i = 0; i < teeth; i++) {
    const [x0, x1] = [-wide + (2 * wide * i) / teeth, -wide + (2 * wide * (i + 1)) / teeth];
    const [a, b] = [facePoint(x0 * 0.62, low - 0.03 * (1 - Math.abs(i - 2.5) / 3)), facePoint(x1 * 0.62, low - 0.03 * (1 - Math.abs(i - 1.5) / 3))];
    const [c, d] = [facePoint(x1, chin - 0.012 - 0.022 * roll()), facePoint(x0, chin - 0.012 - 0.022 * roll())];
    foilQuad(jaw, a, b, c, d, own, roll, LIGHT, 0.3);
    foilQuad(jaw, [b[0], b[1], b[2] - 0.012], [a[0], a[1], a[2] - 0.012], [d[0], d[1], d[2] - 0.012], [c[0], c[1], c[2] - 0.012], own, roll, SHADE);
  }
}

/** Round from the spine to the breastbone, narrow, a row of pockets on each: five on a side, the longest in the middle. */
function ribs(mesh: PaintMesh, way: number): void {
  const [n, from] = [7, 1.83];
  for (let i = 0; i < 5; i++) {
    const [y, wide] = [from + i * 0.107, [0.17, 0.215, 0.235, 0.23, 0.19][i]!];
    const place = (k: number): Vector3 => {
      const a = -Math.PI * 0.97 + k * Math.PI * [0.72, 0.8, 0.84, 0.82, 0.76][i]!;
      return new Vector3(-Math.sin(a) * wide * way * 1.04, y + 0.03 - 0.115 * k * k + 0.035 * Math.sin(k * Math.PI), 0.02 + Math.cos(a) * wide * 1.02);
    };
    const stations = Array.from({ length: n + 1 }, (_, s): Station => {
      const k = s / n;
      const at = place(k);
      const along = place(k + 0.02).sub(place(k - 0.02)).normalize();
      const out = new Vector3(at.x, 0, at.z - 0.02).normalize();
      return { at, across: out.clone().cross(along).normalize(), out, wide: 0.062 * (1 - 0.55 * Math.max(0, k - 0.72) / 0.28) };
    });
    strip(mesh, stations, { pockets: pressed(300 + i * 7 + way, 0.34), seed: 320 + i * 11 + way, r: 0.4 });
  }
}

/** A whole sheet of packs lies over its shoulders, bent like a yoke, its lower edge torn into tongues. */
function yoke(mesh: PaintMesh): void {
  for (const [side, way] of SIDES) for (let i = 0; i < 4; i++) {
    const a = 0.12 + i * 0.36;
    const top = new Vector3(Math.sin(a) * 0.12 * way, 2.42 - i * 0.012, -0.08 - Math.cos(a) * 0.09);
    const over = new Vector3(Math.sin(a) * 0.36 * way, 2.33 - i * 0.02, -0.06 - Math.cos(a) * 0.2);
    const end = new Vector3(Math.sin(a) * 0.41 * way, 2.03 + (i % 2) * 0.08, -0.08 - Math.cos(a) * 0.24);
    const across = new Vector3(Math.cos(a) * way, 0, Math.sin(a)).normalize();
    const curve = (k: number): Vector3 => top.clone().multiplyScalar((1 - k) ** 2).addScaledVector(over, 2 * k * (1 - k)).addScaledVector(end, k * k);
    const stations = Array.from({ length: 5 }, (_, s): Station => {
      const k = s / 4;
      const along = curve(k + 0.02).sub(curve(k - 0.02)).normalize();
      const out = across.clone().cross(along).normalize();
      if (out.dot(new Vector3(Math.sin(a) * way, 0.6, -Math.cos(a))) < 0) out.negate();
      return { at: curve(k), across, out, wide: 0.075 + 0.075 * Math.sin(Math.PI * Math.min(1, k * 0.7 + 0.12)) };
    });
    strip(mesh, stations, { pockets: pressed(210 + i + way * 3, 0.4), rows: 2, seed: 230 + i * 5 + way + (side === "L" ? 0 : 1), r: 0.36 });
  }
}

/** A long blade, a folded foil: its back is dull, and its edge is the ember that tells where it will cut. */
function blade(mesh: PaintMesh, edge: PaintMesh, way: number): void {
  const [roll, id, hot] = [random(500 + way), mesh.freshId(), edge.freshId()];
  const [x, y, z] = sided(WRIST, way);
  const { way: along, long } = BLADE;
  const steps = 5;
  const at = (k: number, fore: number, side: number): Vec3 => {
    const bow = 0.05 * Math.sin(Math.PI * k);
    return [x + side, y + along[1] * long * k + fore * 0.17, z + along[2] * long * k + fore + bow];
  };
  const wide = (k: number): number => 0.075 * Math.min(1, 0.45 + k * 3) * (1 - k ** 2.2) + 0.002;
  for (let s = 0; s < steps; s++) {
    const [k0, k1] = [s / steps, (s + 1) / steps];
    const [w0, w1] = [wide(k0), wide(k1)];
    const thick = (k: number): number => 0.018 * (1 - k * 0.8);
    for (const side of [1, -1]) {
      const [front0, front1] = [at(k0, w0, 0), at(k1, w1, 0)];
      const [mid0, mid1] = [at(k0, 0, side * thick(k0)), at(k1, 0, side * thick(k1))];
      const [back0, back1] = [at(k0, -w0 * 0.7, 0), at(k1, -w1 * 0.7, 0)];
      // From the wrist down, so that the sides turn the other way round than going up.
      if (side > 0) {
        foilQuad(mesh, mid1, front1, front0, mid0, id, roll, LIGHT, 0.3);
        foilQuad(mesh, back1, mid1, mid0, back0, id, roll);
      } else {
        foilQuad(mesh, front1, mid1, mid0, front0, id, roll, LIGHT, 0.3);
        foilQuad(mesh, mid1, back1, back0, mid0, id, roll);
      }
      const [lip0, lip1] = [at(k0, w0 + 0.013, 0), at(k1, w1 + 0.011 * (1 - k1), 0)];
      const [in0, in1] = [at(k0, w0 * 0.86, side * 0.005), at(k1, w1 * 0.86, side * 0.005 * (1 - k1))];
      const look = { color: k0 > 0.5 ? HOT : EMBER, id: hot, glow: 1 };
      if (side > 0) edge.quad(in1, lip1, lip0, in0, look);
      else edge.quad(lip1, in1, in0, lip0, look);
    }
  }
  // The other fingers are splinters round the wrist.
  for (const [dx, dz, down, out] of [[0.03, -0.05, 0.26, 0.05], [-0.035, -0.03, 0.21, -0.06], [0.01, 0.06, 0.17, 0.02]] as const) {
    shard(mesh, [x + dx * way, y + 0.02, z + dz], [x + (dx + out) * way, y - down, z + dz * 1.6 + 0.03], [1, 0, 0], 0.019, 0.013, mesh.freshId(), roll);
  }
}

function leg(part: (bone: string) => PaintMesh, side: string, way: number): void {
  tube(part(`d-thigh${side}`), sided(HIP, way), sided(KNEE, way), [0.05, 0.085, 0.08, 0.066, 0.058, 0.046], 400 + way, { out: [way, 0, 0.5] });
  const shin = part(`d-shin${side}`);
  tube(shin, sided(KNEE, way), sided(ANKLE, way), [0.05, 0.066, 0.055, 0.044, 0.034], 420 + way, { out: [way, 0, 0.8], twist: 0.9 });
  const roll = random(430 + way);
  // A torn corner stands up from the knee.
  shard(shin, [KNEE[0] * way, KNEE[1] - 0.03, KNEE[2] + 0.03], [KNEE[0] * way * 1.1, KNEE[1] + 0.13, KNEE[2] + 0.09], [1, 0, 0], 0.04, 0.02, shin.freshId(), roll, LIGHT);
  // It stands on the points of its toes.
  const foot = part(`d-foot${side}`);
  const [x, y, z] = sided(ANKLE, way);
  for (const [dx, tip, wide] of [[0.02, 0.2, 0.034], [-0.035, 0.15, 0.024], [0.06, 0.12, 0.022]] as const) shard(foot, [x + dx * way * 0.5, y, z], [x + dx * way * 1.6, 0.004, z + tip], [1, 0, 0], wide, 0.026, foot.freshId(), roll);
  shard(foot, [x, y - 0.01, z], [x, 0.03, z - 0.07], [1, 0, 0], 0.02, 0.016, foot.freshId(), roll);
}

/** Glass ampoules on a wire, pale and empty: they rattle at its hips. */
function ampoule(mesh: PaintMesh, at: Vec3, long: number, seed: number): void {
  const [roll, id, sides] = [random(seed), mesh.freshId(), 5];
  const rings = [[0, 0], [0.004, 0.75], [0.62, 1], [0.72, 0.4], [0.8, 0.5], [1, 0.16]] as const;
  const r = long * 0.17;
  const p = (k: number, i: number): Vec3 => {
    const a = (i / sides) * Math.PI * 2 + seed;
    return [at[0] + Math.sin(a) * r * rings[k]![1], at[1] - long + long * rings[k]![0], at[2] + Math.cos(a) * r * rings[k]![1]];
  };
  for (let k = 1; k < rings.length; k++) for (let i = 0; i < sides; i++) foilQuad(mesh, p(k - 1, i), p(k - 1, i + 1), p(k, i + 1), p(k, i), id, roll, k === 2 && i % 2 ? BONE : MINT, 0.42);
}

/** The one thing in it that is whole: a brown bottle, full, lit from within. */
function bottle(glass: PaintMesh, dull: PaintMesh): void {
  const [x, y, z] = HEART;
  const low = y - 0.19;
  const [id, sides] = [glass.freshId(), 10];
  const at = (i: number, r: number, h: number): Vec3 => {
    const a = ((i + 0.5) / sides) * Math.PI * 2;
    return [x + Math.sin(a) * r, low + h, z + Math.cos(a) * r];
  };
  const profile = [[0, 0, 0.9], [0.076, 0, 0.8], [0.092, 0.024, 1], [0.094, 0.12, 1.15], [0.094, 0.2, 1.2], [0.086, 0.262, 1], [0.056, 0.304, 0.84], [0.05, 0.33, 0.7]] as const;
  for (let k = 1; k < profile.length; k++) for (let i = 0; i < sides; i++) {
    const [[r0, h0, s0], [r1, h1, s1]] = [profile[k - 1]!, profile[k]!];
    // Bright from every side: this is what is seen of it in the dark.
    const color = scale(blend(GLASS, AMBER, 0.55 + 0.3 * ((s0 + s1) / 2) * (i % 3 ? 1 : 0.7)), 0.82 + 0.3 * ((s0 + s1) / 2 - 0.7));
    const [a, b, c, d] = [at(i, r0, h0), at(i + 1, r0, h0), at(i + 1, r1, h1), at(i, r1, h1)];
    const n = norm([a[0] + c[0] - 2 * x, k === 1 ? -1 : 0, a[2] + c[2] - 2 * z]);
    glass.tri(a, b, c, n, n, n, { color, id });
    if (r0 > 0) glass.tri(a, c, d, n, n, n, { color, id });
    else glass.tri(a, c, d, n, n, n, { color, id });
  }
  for (const turn of [0.35, 2.5, 4.4]) {
    const p = (a: number, h: number): Vec3 => [x + Math.sin(a) * 0.097, low + h, z + Math.cos(a) * 0.097];
    glass.quad(p(turn, 0.05), p(turn + 0.2, 0.05), p(turn + 0.2, 0.24), p(turn, 0.24), { color: WARM, id: glass.freshId() });
  }
  const cap = dull.freshId();
  const lid = [[0.05, 0.325], [0.068, 0.33], [0.068, 0.392], [0.058, 0.404], [0, 0.406]] as const;
  for (let k = 1; k < lid.length; k++) for (let i = 0; i < sides; i++) {
    const [[r0, h0], [r1, h1]] = [lid[k - 1]!, lid[k]!];
    const [a, b, c, d] = [at(i, r0, h0), at(i + 1, r0, h0), at(i + 1, r1, h1), at(i, r1, h1)];
    const color = scale(CAP, i % 2 ? 0.86 : 1);
    const n = norm(k === 4 ? [0, 1, 0] : [a[0] + b[0] - 2 * x, 0.01, a[2] + b[2] - 2 * z]);
    dull.tri(a, b, c, n, n, n, { color, id: cap, glow: 0.3 });
    if (r1 > 0) dull.tri(a, c, d, n, n, n, { color, id: cap, glow: 0.3 });
  }
}
/** The ticket with which it should have been collected, on a thread round its neck. */
function ticket(mesh: PaintMesh): void {
  const id = mesh.freshId();
  const p = (x: number, y: number, o = 0): Vec3 => [0.04 + x, 2.2 + y, 0.112 + o];
  for (const back of [false, true]) {
    const o = back ? -0.004 : 0;
    const c = [p(-0.028, -0.115, o), p(0.028, -0.115, o), p(0.028, -0.02, o), p(-0.028, -0.02, o)] as const;
    if (back) mesh.quad(c[1], c[0], c[3], c[2], { color: scale(PAPER, 0.6), id, glow: 0.3 });
    else mesh.quad(...c, { color: PAPER, id, glow: 0.34 });
  }
  const ink = { color: DEEP, id: mesh.freshId(), glow: 0.1 };
  for (const [y, w] of [[-0.045, 0.02], [-0.064, 0.016], [-0.09, 0.021]] as const) mesh.quad(p(-w, y - 0.006, 0.002), p(w, y - 0.006, 0.002), p(w, y + 0.003, 0.002), p(-w, y + 0.003, 0.002), ink);
}

export function doseParts(): Part[] {
  const parts: Part[] = [];
  const part = (bone: string, lit?: Part["lit"], bend?: Part["bend"]): PaintMesh => {
    const mesh = new PaintMesh();
    parts.push({ bone, ...(lit && { lit }), mesh, ...(bend && { bend }) });
    return mesh;
  };
  // Capsule on capsule, bent like a bow behind the bottle.
  const back: readonly (readonly [on: string, at: Vec3])[] = [
    ["d-hips", [0, 1.36, -0.08]], ["d-hips", [0, 1.47, -0.115]], ["d-belly", [0, 1.58, -0.145]], ["d-belly", [0, 1.69, -0.175]], ["d-chest", [0, 1.8, -0.2]], ["d-chest", [0, 1.92, -0.215]],
    ["d-chest", [0, 2.05, -0.215]], ["d-chest", [0, 2.18, -0.195]], ["d-chest", [0, 2.3, -0.145]], ["d-chest", [0, 2.41, -0.06]], ["d-chest", [0, 2.53, 0.03]],
  ];
  const spine = new Map<string, PaintMesh>();
  for (let i = 1; i < back.length; i++) {
    const [on, from] = back[i - 1]!;
    if (!spine.has(on)) spine.set(on, part(on));
    capsule(spine.get(on)!, from, back[i]![1], [0.062, 0.05, 0.046, 0.046, 0.05, 0.054, 0.054, 0.05, 0.044, 0.04][i - 1]!, 100 + i);
  }
  const hips = spine.get("d-hips")!;
  // Two bent cards for a pelvis.
  for (const [, way] of SIDES) tube(hips, [0.01 * way, 1.4, -0.06], [0.17 * way, 1.36, -0.06], [0.05, 0.085, 0.07, 0.03], 140 + way, { out: [0, 0, 1], sides: 4, twist: 0.3, pockets: false });
  // In front, a pack hangs down from it as an apron does.
  strip(hips, Array.from({ length: 6 }, (_, i): Station => ({ at: new Vector3(0, 1.45 - i * 0.075, 0.035 + 0.02 * Math.sin(i * 1.1)), across: new Vector3(1, 0, 0), out: new Vector3(0, 0, 1), wide: 0.17 - i * 0.017 })), { pockets: pressed(151, 0.35), rows: 2, seed: 152 });
  for (const [i, [x, z, long]] of ([[0.2, 0.06, 0.15], [0.225, -0.02, 0.19], [0.215, -0.1, 0.14], [-0.19, 0.07, 0.17], [-0.225, 0, 0.14], [-0.22, -0.08, 0.19]] as const).entries()) ampoule(hips, [x, 1.38 - (i % 2) * 0.03, z], long, 700 + i);
  yoke(spine.get("d-chest")!);
  head(part("d-head"), part("d-jaw"), part("d-head", "threat"));
  for (const [side, way] of SIDES) {
    ribs(part(`d-ribs${side}`), way);
    const arm = part(`d-arm${side}`);
    tube(arm, sided(SHOULDER, way), sided(ELBOW, way), [0.045, 0.082, 0.07, 0.06, 0.052, 0.042], 160 + way, { out: [way, 0, 0.4] });
    // Its shoulder is a torn corner that stands up.
    shard(arm, [SHOULDER[0] * way, SHOULDER[1] - 0.02, SHOULDER[2]], [(SHOULDER[0] + 0.14) * way, SHOULDER[1] + 0.2, SHOULDER[2] - 0.1], [0, 0, 1], 0.07, 0.035, arm.freshId(), random(170 + way), LIGHT);
    const fore = part(`d-fore${side}`);
    tube(fore, sided(ELBOW, way), sided(WRIST, way), [0.04, 0.07, 0.074, 0.064, 0.052, 0.036], 180 + way, { out: [way, 0, -0.4], twist: 0.8 });
    shard(fore, sided([ELBOW[0], ELBOW[1], ELBOW[2]], way), [(ELBOW[0] + 0.03) * way, ELBOW[1] + 0.1, ELBOW[2] - 0.2], [1, 0, 0], 0.035, 0.03, fore.freshId(), random(190 + way), LIGHT);
    // Shreds of foil hang from the sleeve that it has torn itself out of.
    for (const [i, [k, long, turn]] of ([[0.22, 0.27, 0.4], [0.42, 0.2, 2.1], [0.62, 0.24, 3.9], [0.12, 0.2, 5.2]] as const).entries()) {
      const at = V(sided(ELBOW, way)).lerp(V(sided(WRIST, way)), k);
      const away = new Vector3(Math.sin(turn), 0, Math.cos(turn));
      const across = new Vector3(0, 1, 0).cross(away);
      strip(fore, Array.from({ length: 4 }, (_, s): Station => ({ at: at.clone().addScaledVector(away, 0.05 + 0.03 * s + 0.012 * s * s).add(new Vector3(0, (-long * s) / 3, 0)), across, out: away, wide: 0.055 * (1 - s * 0.22) })), { pockets: () => "none", seed: 740 + i + way * 9 });
    }
    blade(part(`d-hand${side}`), part(`d-hand${side}`, "threat"), way);
    leg(part, side, way);
  }
  TAILS.forEach(({ name, at, out, long, wide }, i) => {
    const joint = at[1] - long * 0.48;
    const mesh = part(`d-tail${name}`, undefined, (p) => ({ bone: `d-end${name}`, share: Math.min(1, Math.max(0, (joint + 0.14 - p[1]) / 0.28)) }));
    const n = Math.round(long / 0.115);
    const away = new Vector3(out[0], 0, out[1]).normalize();
    const across = new Vector3(0, 1, 0).cross(away);
    strip(mesh, Array.from({ length: n + 1 }, (_, s): Station => {
      const k = s / n;
      return { at: new Vector3(at[0], at[1] - long * k, at[2]).addScaledVector(away, 0.02 * Math.sin(k * 9 + i)), across, out: away, wide: wide * (k > 0.85 ? 0.62 : 1) };
    }), { pockets: pressed(600 + i, 0.28), seed: 620 + i });
  });
  bottle(part("d-bottle", "weak"), part("d-bottle"));
  ticket(part("d-ticket"));
  return parts;
}
