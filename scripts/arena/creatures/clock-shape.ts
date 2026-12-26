import { blend, cross, hex, norm, PaintMesh, random, scale, type Look, type Rgb, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Bone, facet, type Lit, loft, type Part } from "./rig";

/**
 * The Clock's bones and painted parts. Its middle is at 3.9 m; across, the rings are measured from there. The hands
 * are modelled pointing straight up, because an act lengthens them along their bones; `clock.ts` puts them to the hour.
 */

export const MIDDLE = 3.9;
/** Where the scythe's rod hangs, behind the dial, and where the blade is joined to it. */
export const PIVOT: Vec3 = [0, MIDDLE, -0.6];
export const ROD = 2.35;
export const RIM = 2.5;
export const HAND = 0.82;
/** The axle that the heart slides out on, from the hub to the heart. */
export const AXLE = 0.55;
/** From the hub to the point of each hand, as modelled. */
export const HANDS = { long: 3, short: 1.95 } as const;

const BRONZE = [hex("#8b6d40"), hex("#735a35"), hex("#a08150"), hex("#5c482e")] as const;
const STEEL = [hex("#9aa1b4"), hex("#737b90"), hex("#bcc3d2"), hex("#565d72")] as const;
const IRON = [hex("#575967"), hex("#444653"), hex("#6d7080")] as const;
const CRIMSON = [hex("#9c2348"), hex("#741a3a"), hex("#bd3157"), hex("#591731")] as const;
const GLASS = [hex("#3d3346"), hex("#2e2737"), hex("#55485f"), hex("#48304a")] as const;
const BONE = hex("#c9bda4");
const AMBER = hex("#ff8a2c");
const EMBER = hex("#ff4a26");
const BLUE = hex("#4fb6ff");

/** How a ring is cut: its pitches (one tooth to every `every` of them), and its radii and depth. */
interface Gear {
  name: string;
  pitches: number;
  every: number;
  pieces: number;
  tip: number;
  root: number;
  inner: number;
  z: readonly [back: number, front: number];
}
export const GEARS: readonly Gear[] = [
  { name: "outer", pitches: 36, every: 1, pieces: 6, tip: RIM, root: 2.29, inner: 1.9, z: [-0.22, 0.22] },
  { name: "middle", pitches: 24, every: 1, pieces: 4, tip: 1.61, root: 1.44, inner: 1.18, z: [0.12, 0.42] },
  { name: "inner", pitches: 24, every: 2, pieces: 4, tip: 1.06, root: 0.93, inner: 0.74, z: [0.26, 0.54] },
];
export const pieceOf = (gear: string, piece: number): string => `${gear} ${piece}`;
/** Which way a piece of a ring lies from the middle, clockwise from the top as seen from the front. */
export const pieceAngle = ({ pieces }: Gear, piece: number): number => ((piece + 0.5) / pieces) * Math.PI * 2;

/** The three small gears it throws: they sit on the dial until then. */
export const COGS: readonly Vec3[] = [0.9, 3.0, 5.2].map((a): Vec3 => [Math.sin(a) * 1.76, MIDDLE + Math.cos(a) * 1.76, 0.32]);

/** A strip of torn cloth: a line down its middle and how wide it is there. The first bone turns at the first point, the second at `knee`. */
interface Strip {
  name: string;
  line: readonly Vec3[];
  wide: readonly number[];
  knee: number;
}
export const HANGING: readonly Strip[] = [
  { name: "cloth 0", line: [[2.25, 3.75, -0.3], [2.3, 3.05, -0.42], [2.16, 2.25, -0.52], [1.88, 1.45, -0.58], [1.5, 0.86, -0.54]], wide: [0.3, 0.6, 0.78, 0.54, 0.03], knee: 2 },
  { name: "cloth 1", line: [[1.6, 2.36, -0.34], [1.62, 1.86, -0.52], [1.44, 1.4, -0.66], [1.1, 0.98, -0.66]], wide: [0.8, 1.0, 0.72, 0.03], knee: 1 },
  { name: "cloth 2", line: [[0.86, 1.95, -0.36], [0.79, 1.64, -0.54], [0.6, 1.38, -0.68], [0.3, 1.14, -0.7]], wide: [0.9, 1.0, 0.66, 0.03], knee: 1 },
  { name: "cloth 3", line: [[0, 1.86, -0.4], [-0.14, 1.6, -0.56], [-0.36, 1.36, -0.68], [-0.68, 1.12, -0.7]], wide: [0.95, 1.0, 0.64, 0.03], knee: 1 },
  { name: "cloth 4", line: [[-0.86, 1.98, -0.34], [-1.06, 1.62, -0.52], [-1.36, 1.28, -0.64], [-1.72, 0.92, -0.64]], wide: [0.92, 0.96, 0.64, 0.03], knee: 1 },
  { name: "cloth 5", line: [[-1.52, 2.3, -0.32], [-1.76, 1.84, -0.46], [-2.02, 1.48, -0.56], [-2.52, 1.06, -0.52]], wide: [0.72, 0.76, 0.54, 0.03], knee: 1 },
];
/** Ribbons that the wind takes from the rim, and the sash that leads to each from the middle of the dial. */
export const FLYING: readonly (Strip & { sash: readonly Vec3[] })[] = [
  { name: "ribbon 0", line: [[-2.1, 2.86, 0.62], [-2.52, 2.84, 0.62], [-2.86, 3.22, 0.56], [-3.14, 3.84, 0.46]], wide: [0.24, 0.36, 0.3, 0.03], knee: 1, sash: [[-0.62, 3.5, 0.66], [-1.4, 3.0, 0.7], [-2.1, 2.86, 0.62]] },
  { name: "ribbon 1", line: [[-1.98, 2.24, 0.58], [-2.4, 2.02, 0.6], [-2.8, 1.92, 0.54], [-3.2, 2.2, 0.44]], wide: [0.2, 0.3, 0.26, 0.03], knee: 1, sash: [[-0.6, 3.3, 0.66], [-1.3, 2.66, 0.7], [-1.98, 2.24, 0.58]] },
  { name: "ribbon 2", line: [[1.95, 4.62, 0.62], [2.3, 4.78, 0.62], [2.56, 4.98, 0.56], [2.78, 5.36, 0.46]], wide: [0.24, 0.38, 0.32, 0.03], knee: 1, sash: [[0.62, 4.02, 0.66], [1.3, 4.38, 0.7], [1.95, 4.62, 0.62]] },
  { name: "ribbon 3", line: [[2.05, 4.02, 0.58], [2.4, 3.94, 0.6], [2.66, 4.06, 0.54], [2.94, 4.4, 0.44]], wide: [0.18, 0.28, 0.24, 0.03], knee: 1, sash: [[0.66, 3.9, 0.66], [1.35, 4.06, 0.7], [2.05, 4.02, 0.58]] },
];

/** The scythe's blade beside its joint: across, upper edge, lower edge, half as thick as it is. It cuts with the upper edge. */
const BLADE = [[0.24, -0.16, -0.62, 0.07], [-0.12, -0.36, -0.79, 0.075], [-0.62, -0.48, -0.82, 0.065], [-1.16, -0.44, -0.7, 0.05], [-1.68, -0.24, -0.42, 0.035], [-2.15, 0.06, 0.02, 0.008]] as const;
const SPIKE: Vec3 = [0.34, -1.05, 0];
export const JOINT: Vec3 = [PIVOT[0], PIVOT[1] - ROD, PIVOT[2]];
/** The corner of the blade where its last hand's breadth begins; that piece goes when the blade is sunk into the ground. */
export const TIP: Vec3 = [JOINT[0] + BLADE[4][0], JOINT[1] + BLADE[4][2], JOINT[2]];
/** Points of the blade, beside its joint, that could touch the floor first. The last one belongs to the tip. */
export const LOW: readonly Vec3[] = [
  SPIKE, [0.12, -0.24, 0.17], [0.12, -0.24, -0.17], [-0.15, -0.24, 0.1], [-0.15, -0.24, -0.1],
  ...BLADE.flatMap(([x, up, down, thick], i): Vec3[] => (i < 5 ? [[x, up, 0], [x, down, 0], [x, (up + down) / 2, thick + 0.01], [x, (up + down) / 2, -thick - 0.01]] : [[x, down, 0]])),
];

export const BONES: readonly Bone[] = [
  { name: "body", at: [0, MIDDLE, 0] },
  ...GEARS.flatMap((gear): Bone[] => {
    const middle: Vec3 = [0, MIDDLE, (gear.z[0] + gear.z[1]) / 2];
    return [{ name: gear.name, parent: "body", at: middle }, ...Array.from({ length: gear.pieces }, (_, i): Bone => {
      const [a, r] = [pieceAngle(gear, i), (gear.root + gear.inner) / 2];
      return { name: pieceOf(gear.name, i), parent: gear.name, at: [Math.sin(a) * r, MIDDLE + Math.cos(a) * r, middle[2]] };
    })];
  }),
  ...COGS.map((at, i): Bone => ({ name: `cog ${i}`, parent: "body", at })),
  { name: "heart", parent: "body", at: [0, MIDDLE, 0.36] },
  // The light inside the glass. It is out of sight until the heart breaks.
  { name: "light", parent: "heart", at: [0, MIDDLE, 0.36] },
  { name: "axle", parent: "body", at: [0, MIDDLE, -0.25] },
  { name: "crown", parent: "body", at: [0, MIDDLE, -0.33] },
  { name: "short hand", parent: "body", at: [0, MIDDLE, HAND] },
  { name: "long hand", parent: "body", at: [0, MIDDLE, HAND + 0.07] },
  { name: "cap", parent: "body", at: [0, MIDDLE, HAND] },
  { name: "rod", parent: "body", at: PIVOT },
  // On its own, so that an act can put it exactly where it cuts or stays stuck; the rod always reaches for it.
  { name: "blade", at: JOINT },
  { name: "tip", parent: "blade", at: TIP },
  ...HANGING.flatMap(({ name, line, knee }): Bone[] => [{ name, parent: "body", at: line[0]! }, { name: `${name} hem`, parent: name, at: line[knee]! }]),
  ...FLYING.flatMap(({ name, line, knee }): Bone[] => [{ name: `${name} sash`, parent: "body", at: line[0]! }, { name, parent: "body", at: line[0]! }, { name: `${name} hem`, parent: name, at: line[knee]! }]),
];

/** A triangle that faces away from a point inside the shape, whichever way its corners were given. */
function outside(mesh: PaintMesh, a: Vec3, b: Vec3, c: Vec3, inside: Vec3, look: Look): void {
  const n = cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]);
  if (n[0] * (a[0] - inside[0]) + n[1] * (a[1] - inside[1]) + n[2] * (a[2] - inside[2]) < 0) facet(mesh, a, c, b, look);
  else facet(mesh, a, b, c, look);
}
const four = (mesh: PaintMesh, [a, b, c, d]: readonly [Vec3, Vec3, Vec3, Vec3], inside: Vec3, look: Look): void => {
  outside(mesh, a, b, c, inside, look);
  outside(mesh, a, c, d, inside, look);
};
/** A block between two faces of four corners each; faces that nobody sees are left open. */
function block(mesh: PaintMesh, near: readonly Vec3[], far: readonly Vec3[], look: (side: number) => Look, open: "far" | "both" | "none" = "none"): void {
  const all = [...near, ...far];
  const middle = [0, 1, 2].map((k) => all.reduce((sum, p) => sum + p[k]!, 0) / 8) as unknown as Vec3;
  for (let i = 0; i < 4; i++) four(mesh, [near[i]!, near[(i + 1) % 4]!, far[(i + 1) % 4]!, far[i]!], middle, look(i));
  if (open !== "both") four(mesh, near as [Vec3, Vec3, Vec3, Vec3], middle, look(4));
  if (open === "none") four(mesh, far as [Vec3, Vec3, Vec3, Vec3], middle, look(5));
}

const about = (a: number, r: number, z: number): Vec3 => [Math.sin(a) * r, MIDDLE + Math.cos(a) * r, z];
const shade = (tones: readonly Rgb[], chance: () => number): Rgb => scale(tones[Math.floor(chance() * 2.6)]!, 0.86 + chance() * 0.28);

function gearPieces(gear: Gear, chance: () => number): PaintMesh[] {
  const { pitches, every, pieces, tip, root, inner, z: [back, front] } = gear;
  const high = front - back;
  // The cut through the ring, from the inner edge at the back round to the front; the front slopes to catch the light.
  const cut: readonly (readonly [number, number])[] = every > 1 || gear.name === "middle"
    ? [[inner, back], [root, back], [root, front - high * 0.3], [(root + inner) / 2, front], [inner, front - high * 0.2]]
    : [[inner, back], [root, back], [root, front - high * 0.3], [root - 0.1, front], [inner + 0.09, front], [inner, front - high * 0.35]];
  const tones = [3, 0, 0, 2, 1, 1];
  const each = pitches / pieces;
  const wide = (Math.PI * 2) / pitches;
  return Array.from({ length: pieces }, (_, piece) => {
    const mesh = new PaintMesh();
    for (let i = piece * each; i < (piece + 1) * each; i++) {
      const [a, b] = [i * wide, (i + 1) * wide];
      const core = about((a + b) / 2, (root + inner) / 2, (back + front) / 2);
      const tone = 0.84 + chance() * 0.32;
      cut.forEach(([r, z], k) => {
        const [s, w] = cut[(k + 1) % cut.length]!;
        four(mesh, [about(a, r, z), about(b, r, z), about(b, s, w), about(a, s, w)], core, { color: scale(BRONZE[tones[k]!]!, tone) });
      });
      if (i % every) continue;
      const m = (a + b) / 2;
      const [low, top] = [wide * (every > 1 ? 0.42 : 0.29), wide * (every > 1 ? 0.3 : 0.2)];
      const foot = root * Math.cos(wide / 2) - 0.02;
      const face = (r: number, half: number, slim: number): Vec3[] => [about(m - half, r, back + slim), about(m + half, r, back + slim), about(m + half, r, front - high * 0.3 - slim), about(m - half, r, front - high * 0.3 - slim)];
      const own = scale(BRONZE[1], 0.9 + chance() * 0.35);
      block(mesh, face(tip, top, 0.03), face(foot, low, 0), (side) => ({ color: side === 4 ? scale(BRONZE[2], 0.95) : side === 2 ? scale(own, 1.25) : own }), "far");
    }
    for (const at of [piece * each * wide, (piece + 1) * each * wide]) {
      const inside = about(at + (at === piece * each * wide ? 0.05 : -0.05), (root + inner) / 2, (back + front) / 2);
      for (let k = 1; k < cut.length - 1; k++) outside(mesh, about(at, ...cut[0]!), about(at, ...cut[k]!), about(at, ...cut[k + 1]!), inside, { color: BRONZE[3] });
    }
    return mesh;
  });
}

/** One of the four arms of a ring, that lie behind the next one. */
function arm(a: number, from: number, to: number, half: number, z: readonly [number, number]): PaintMesh {
  const mesh = new PaintMesh();
  const [sin, cos] = [Math.sin(a), Math.cos(a)];
  const face = (r: number, w: number): Vec3[] => ([[-w, z[0]], [w, z[0]], [w, z[1]], [-w, z[1]]] as const).map(([s, d]): Vec3 => [sin * r + cos * s, MIDDLE + cos * r - sin * s, d]);
  block(mesh, face(from, half), face(to, half * 1.35), (side) => ({ color: BRONZE[side === 2 ? 0 : side === 0 ? 1 : 3] }), "both");
  return mesh;
}

/** The hours: plain wedges, longer at the quarters. They ride on the outer ring's face. */
function marks(piece: number, pieces: number): PaintMesh {
  const mesh = new PaintMesh();
  for (let hour = 0; hour < 12; hour++) {
    if (Math.floor((((hour + 0.5) / 12) * pieces)) !== piece) continue;
    // Half an hour round from the joints between the pieces.
    const a = ((hour + 0.5) / 12) * Math.PI * 2;
    const [r0, r1, w] = hour % 3 === 0 ? [1.95, 2.24, 0.13] : [2.02, 2.2, 0.075];
    const top = about(a, r0 + (r1 - r0) * 0.7, 0.32);
    const base = [about(a, r0, 0.226), about(a - w / r1, r1, 0.226), about(a + w / r1, r1, 0.226)];
    base.forEach((p, i) => outside(mesh, p, base[(i + 1) % 3]!, top, about(a, (r0 + r1) / 2, 0.1), { color: scale(BONE, 1 - i * 0.18) }));
  }
  return mesh;
}

function cog(at: Vec3, chance: () => number): PaintMesh {
  const mesh = new PaintMesh();
  const n = 7;
  const p = (a: number, r: number, z: number): Vec3 => [at[0] + Math.sin(a) * r, at[1] + Math.cos(a) * r, at[2] + z];
  for (let i = 0; i < n; i++) {
    const [a, b] = [(i / n) * Math.PI * 2, ((i + 1) / n) * Math.PI * 2];
    const m = (a + b) / 2;
    const color = shade(BRONZE, chance);
    const core = p(m, 0.21, 0);
    four(mesh, [p(a, 0.28, 0.06), p(b, 0.28, 0.06), p(b, 0.14, 0.08), p(a, 0.14, 0.08)], core, { color: scale(color, 1.2) });
    four(mesh, [p(a, 0.28, -0.06), p(b, 0.28, -0.06), p(b, 0.14, -0.06), p(a, 0.14, -0.06)], core, { color });
    four(mesh, [p(a, 0.14, -0.06), p(b, 0.14, -0.06), p(b, 0.14, 0.08), p(a, 0.14, 0.08)], core, { color: BRONZE[3] });
    const corners: Vec3[] = [p(a, 0.28, 0.06), p(b, 0.28, 0.06), p(b, 0.28, -0.06), p(a, 0.28, -0.06)];
    const tooth = p(m, 0.41, 0);
    corners.forEach((c, k) => outside(mesh, c, corners[(k + 1) % 4]!, tooth, core, { color: k === 0 ? scale(BRONZE[2], 0.9) : BRONZE[1] }));
  }
  return mesh;
}

// ---------- The heart ----------

const HEART: readonly (readonly [number, number])[] = [[0, -0.66], [0.27, -0.42], [0.52, -0.12], [0.68, 0.17], [0.62, 0.44], [0.4, 0.58], [0.15, 0.52], [0, 0.34]];
const LEAVES = [...HEART, ...HEART.slice(1, -1).reverse().map(([x, y]) => [-x, y] as const)];
/** How far the front of the heart stands out at a point. */
function heartFront(x: number, y: number): number {
  let edge = Infinity;
  LEAVES.forEach(([ax, ay], i) => {
    const [bx, by] = LEAVES[(i + 1) % LEAVES.length]!;
    const det = x * (ay - by) - y * (ax - bx);
    if (Math.abs(det) < 1e-9) return;
    const k = (ax * (ay - by) - ay * (ax - bx)) / det;
    const along = (x * ay - y * ax) / det;
    if (k > 0 && along >= -1e-6 && along <= 1 + 1e-6) edge = Math.min(edge, k);
  });
  const share = Number.isFinite(edge) ? 1 / edge : 0;
  return share > 0.6 ? 0.27 * (1 - share) / 0.4 : 0.27 + 0.07 * (1 - share / 0.6);
}
const CRACKS: readonly (readonly (readonly [number, number])[])[] = [
  [[0.02, 0.36], [-0.05, 0.2], [0.03, 0.06], [-0.04, -0.12], [0.05, -0.3], [0, -0.56]],
  [[0.03, 0.06], [0.2, 0.14], [0.32, 0.08], [0.48, 0.2], [0.6, 0.16]],
  [[-0.05, 0.2], [-0.22, 0.24], [-0.32, 0.4], [-0.46, 0.44]],
  [[-0.04, -0.12], [-0.2, -0.04], [-0.38, -0.1], [-0.52, 0.04]],
  [[0.32, 0.08], [0.3, 0.3], [0.42, 0.46]],
  [[0.05, -0.3], [0.2, -0.24], [0.33, -0.3]],
];

function heart(chance: () => number): { glass: PaintMesh; cracks: PaintMesh; light: PaintMesh } {
  const [glass, cracks, light] = [new PaintMesh(), new PaintMesh(), new PaintMesh()];
  const middle: Vec3 = [0, MIDDLE, 0.36];
  const at = (x: number, y: number, z: number): Vec3 => [x, MIDDLE + y, 0.36 + z];
  const levels = [[0.62, -0.24], [1, 0], [0.6, 0.27]] as const;
  const rings = levels.map(([k, z]) => LEAVES.map(([x, y]) => at(x * k, y * k, z)));
  const n = LEAVES.length;
  const tone = (): Look => ({ color: scale(GLASS[Math.floor(chance() * 4)]!, 0.85 + chance() * 0.4) });
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    outside(glass, rings[0]![i]!, rings[0]![j]!, at(0, 0, -0.26), middle, tone());
    outside(glass, rings[2]![i]!, rings[2]![j]!, at(0, 0, 0.34), middle, tone());
    for (const r of [0, 1]) {
      outside(glass, rings[r]![i]!, rings[r]![j]!, rings[r + 1]![j]!, middle, tone());
      outside(glass, rings[r]![i]!, rings[r + 1]![j]!, rings[r + 1]![i]!, middle, tone());
    }
    const shine = { color: scale(AMBER, 0.75 + chance() * 0.5) };
    // Half as large as the heart, so that the glass hides it until an act makes it burst out.
    const half = ([x, y, z]: Vec3): Vec3 => [x / 2, (y + MIDDLE) / 2, (z + 0.36) / 2];
    outside(light, half(rings[2]![i]!), half(rings[2]![j]!), half(at(0, 0, 0.34)), middle, shine);
    four(light, [half(rings[1]![i]!), half(rings[1]![j]!), half(rings[2]![j]!), half(rings[2]![i]!)], middle, shine);
  }
  for (const bends of CRACKS) {
    // Halfway points too, so that they lie on the facets and do not cut through them.
    const line = bends.flatMap((p, i) => (i ? [[(p[0] + bends[i - 1]![0]) / 2, (p[1] + bends[i - 1]![1]) / 2] as const, p] : [p]));
    const side = line.map(([x, y], i): readonly [Vec3, Vec3] => {
      const [a, b] = [line[Math.max(0, i - 1)]!, line[Math.min(line.length - 1, i + 1)]!];
      const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
      const half = (i === line.length - 1 ? 0.01 : 0.048) / Math.hypot(dx, dy);
      const p = (k: number): Vec3 => at(x - dy * half * k, y + dx * half * k, heartFront(x - dy * half * k, y + dx * half * k) + 0.036);
      return [p(1), p(-1)];
    });
    for (let i = 0; i < side.length - 1; i++) four(cracks, [side[i]![0], side[i]![1], side[i + 1]![1], side[i + 1]![0]], middle, { color: AMBER });
  }
  return { glass, cracks, light };
}

// ---------- Steel ----------

/** A hand of so many metres, and the ember along its ridge. It has a waist, a widest place and a long point. */
function hand(long: number, wide: number, z: number): { steel: PaintMesh; ember: PaintMesh } {
  const [steel, ember] = [new PaintMesh(), new PaintMesh()];
  const rows = [[-0.3, 0.03], [-0.12, 0.1], [0.16, 0.055], [0.3, 0.07], [0.42, 0.17], [1, 0.004]].map(([y, w]) => [y! < 0 ? y! : y! * long, w! * wide] as const);
  const rings = rows.map(([y, w]) => ([[0, 1], [1, 0], [0, -1], [-1, 0]] as const).map(([x, d]): Vec3 => [x * w, MIDDLE + y, z + d * Math.min(0.055, w * 0.6)]));
  loft(steel, rings, (ring, side) => ({ color: scale(STEEL[[2, 1, 3, 0][side]!]!, ring === 4 ? 1.1 : 0.85) }));
  const line = rows.slice(4).map(([y, w]) => [y + (w < 0.01 ? -0.12 : 0.06), Math.min(w * 0.3, 0.05)] as const);
  for (const way of [1, -1]) {
    const p = ([y, w]: readonly [number, number], s: number): Vec3 => [w * s, MIDDLE + y, z + way * (0.075 - (w < 0.02 ? 0.03 : 0))];
    four(ember, [p(line[0]!, -1), p(line[0]!, 1), p([line[1]![0], 0.012], 1), p([line[1]![0], 0.012], -1)], [0, MIDDLE + long * 0.6, z], { color: EMBER });
  }
  return { steel, ember };
}

function scythe(): { rod: PaintMesh; blade: PaintMesh; tip: PaintMesh; ember: PaintMesh; tipEmber: PaintMesh } {
  const [rod, blade, tip, ember, tipEmber] = Array.from({ length: 5 }, () => new PaintMesh()) as [PaintMesh, PaintMesh, PaintMesh, PaintMesh, PaintMesh];
  const p = (x: number, y: number, z: number): Vec3 => [JOINT[0] + x, JOINT[1] + y, JOINT[2] + z];
  const six = (y: number, r: number): Vec3[] => Array.from({ length: 6 }, (_, i) => p(Math.sin((i * Math.PI) / 3) * r, y, Math.cos((i * Math.PI) / 3) * r));
  loft(rod, [six(0, 0.075), six(ROD, 0.055)], (_, side) => ({ color: IRON[side % 3]! }), "none");
  // The collar that holds the blade, and the horn at its back.
  loft(blade, [six(-0.34, 0.15), six(-0.1, 0.17), six(0.16, 0.085)], (_, side) => ({ color: STEEL[side % 2 ? 1 : 3] }));
  const cut = ([x, up, down, thick]: (typeof BLADE)[number]): Vec3[] => [p(x, up, 0), p(x + 0.02, (up + down) / 2, -thick), p(x, down, 0), p(x + 0.02, (up + down) / 2, thick)];
  const face = (ring: number, side: number): Look => ({ color: scale(STEEL[[2, 1, 1, 2][side]!]!, 0.86 + (ring % 2) * 0.22) });
  const cuts = BLADE.map(cut);
  loft(blade, cuts.slice(0, 5), face);
  loft(tip, cuts.slice(4), face);
  const spike = [p(0.03, -0.5, 0), p(0.17, -0.4, 0.085), p(0.33, -0.26, 0), p(0.17, -0.4, -0.085)];
  const horn = [p(0.02, -0.12, 0), p(0.14, -0.2, 0.06), p(0.24, -0.3, 0), p(0.14, -0.2, -0.06)];
  for (let i = 0; i < 4; i++) {
    outside(blade, spike[i]!, spike[(i + 1) % 4]!, p(...SPIKE), p(0.2, -0.45, 0), { color: STEEL[i % 2 ? 1 : 2] });
    outside(blade, horn[i]!, horn[(i + 1) % 4]!, p(0.42, 0.02, 0), p(0.14, -0.2, 0), { color: STEEL[i % 2 ? 3 : 0] });
  }
  for (let i = 0; i < 5; i++) {
    const [a, b] = [BLADE[i]!, BLADE[i + 1]!];
    for (const way of [1, -1]) {
      const edge = ([x, up, down, thick]: (typeof BLADE)[number], k: number): Vec3 => p(x, up + (down - up) * 0.24 * k + 0.004, way * (thick * 0.48 * k + 0.012));
      four(i < 4 ? ember : tipEmber, [edge(a, 0), edge(a, 1), edge(b, 1), edge(b, 0)], p((a[0] + b[0]) / 2, (a[1] + a[2]) / 2, 0), { color: EMBER });
    }
  }
  return { rod, blade, tip, ember, tipEmber };
}

/** The knob that both hands turn on. */
function cap(): PaintMesh {
  const mesh = new PaintMesh();
  const six = (z: number, r: number): Vec3[] => Array.from({ length: 6 }, (_, i) => [-Math.sin((i * Math.PI) / 3) * r, MIDDLE + Math.cos((i * Math.PI) / 3) * r, HAND + z]);
  loft(mesh, [six(-0.08, 0.2), six(0.17, 0.13)], (_, side) => ({ color: STEEL[side % 2 ? 1 : 0] }), "last");
  return mesh;
}

function hub(): PaintMesh {
  const mesh = new PaintMesh();
  const square = (z: number, h: number): Vec3[] => ([[-h, -h], [h, -h], [h, h], [-h, h]] as const).map(([x, y]) => [x, MIDDLE + y, z]);
  block(mesh, square(-0.44, 0.36), square(-0.21, 0.44), (side) => ({ color: IRON[side === 4 ? 0 : side % 2 ? 1 : 2] }));
  const six = (z: number, r: number): Vec3[] => Array.from({ length: 6 }, (_, i) => [Math.sin((i * Math.PI) / 3) * r, MIDDLE + Math.cos((i * Math.PI) / 3) * r, z]);
  loft(mesh, [six(-0.44, 0.21), six(-0.72, 0.17)], (_, side) => ({ color: IRON[side % 3]! }), "last");
  return mesh;
}

function axle(): PaintMesh {
  const mesh = new PaintMesh();
  const square = (z: number): Vec3[] => ([[0, -1], [1, 0], [0, 1], [-1, 0]] as const).map(([x, y]) => [x * 0.09, MIDDLE + y * 0.09, z]);
  loft(mesh, [square(-0.25), square(-0.25 + AXLE)], (_, side) => ({ color: STEEL[side] ?? STEEL[0] }), "none");
  return mesh;
}

/** Blue flames all around, blown the way the hands run back. A tenth of its size, it waits inside the hub. */
function crown(): PaintMesh {
  const mesh = new PaintMesh();
  const n = 18;
  for (let i = 0; i < n; i++) {
    const [a, b] = [(i / n) * Math.PI * 2, ((i + 1) / n) * Math.PI * 2];
    const [p, q, tip] = [about(a, 0.24, -0.33), about(b, 0.24, -0.33), about(b + 0.1, i % 2 ? 0.285 : 0.31, -0.33)];
    const look: Look = { color: scale(BLUE, i % 2 ? 0.8 : 1.1), glow: 1.3 };
    facet(mesh, p, q, tip, look);
    facet(mesh, p, tip, q, look);
  }
  return mesh;
}

// ---------- Cloth ----------

/** A strip with a fold down its middle, painted on both sides, and torn into a second, shorter point beside the last. */
function cloth(mesh: PaintMesh, line: readonly Vec3[], wide: readonly number[], chance: () => number, torn = true): void {
  const rows = line.map((p, i): readonly [Vec3, Vec3, Vec3] => {
    const [a, b] = [line[Math.max(0, i - 1)]!, line[Math.min(line.length - 1, i + 1)]!];
    const d = norm([b[0] - a[0], b[1] - a[1], 0]);
    const half = wide[i]! / 2;
    const fold = Math.min(0.13, half * 0.5) * (i % 2 ? 1 : -0.7);
    return [[p[0] - d[1] * half, p[1] + d[0] * half, p[2]], [p[0], p[1], p[2] + fold], [p[0] + d[1] * half, p[1] - d[0] * half, p[2]]];
  });
  const both = (a: Vec3, b: Vec3, c: Vec3, color: Rgb): void => {
    facet(mesh, a, b, c, { color });
    facet(mesh, a, c, b, { color: scale(color, 0.72) });
  };
  for (let i = 0; i < rows.length - 1; i++) {
    for (const k of [0, 1] as const) {
      const color = blend(shade(CRIMSON, chance), CRIMSON[k ? 3 : 2], 0.3);
      const [a, b, c, d] = [rows[i]![k], rows[i]![k + 1]!, rows[i + 1]![k + 1]!, rows[i + 1]![k]];
      both(a, b, c, color);
      both(a, c, d, scale(color, 1.12));
    }
  }
  if (!torn) return;
  const [from, to] = [rows[rows.length - 2]!, line[line.length - 1]!];
  const side = from[0]![1] > from[2]![1] ? 2 : 0;
  const reach = 0.62;
  const [edge, fold] = [from[side]!, from[1]!];
  const root: Vec3 = [(edge[0] + fold[0]) / 2, (edge[1] + fold[1]) / 2, (edge[2] + fold[2]) / 2];
  const point: Vec3 = [edge[0] + (to[0] - root[0]) * reach, edge[1] + (to[1] - root[1]) * reach, edge[2] - 0.05];
  if (side) both(fold, edge, point, CRIMSON[1]);
  else both(edge, fold, point, CRIMSON[1]);
}

/** Links between the rim and the cloth. */
function chain(mesh: PaintMesh, from: Vec3, to: Vec3): void {
  const links = 2;
  for (let i = 0; i < links; i++) {
    const p = (k: number): Vec3 => [0, 1, 2].map((c) => from[c]! + (to[c]! - from[c]!) * k) as unknown as Vec3;
    const [a, b] = [p(i / links - 0.04), p((i + 1) / links + 0.04)];
    const [u, v] = i % 2 ? [0.02, 0.055] : [0.055, 0.02];
    const end = ([x, y, z]: Vec3): Vec3[] => [[x - u, y, z - v], [x + u, y, z - v], [x + u, y, z + v], [x - u, y, z + v]];
    const [near, far] = [end(a), end(b)];
    const middle = p((i + 0.5) / links);
    for (let k = 0; k < 4; k++) four(mesh, [near[k]!, near[(k + 1) % 4]!, far[(k + 1) % 4]!, far[k]!], middle, { color: IRON[k % 2 ? 2 : 0] });
  }
}

const share = (k: number): number => Math.min(1, Math.max(0, k));

export function partsOf(): Part[] {
  const chance = random(12);
  const out: Part[] = [];
  const add = (bone: string, mesh: PaintMesh, lit: Lit = "plain", bend?: Part["bend"]): void => void out.push({ bone, mesh, lit, ...(bend && { bend }) });
  for (const gear of GEARS) gearPieces(gear, chance).forEach((mesh, i) => {
    if (gear.name === "outer") mesh.take(marks(i, gear.pieces));
    add(pieceOf(gear.name, i), mesh);
  });
  for (let i = 0; i < 4; i++) {
    // Each arm goes with the piece it holds, so that nothing stays behind when the rings burst.
    const a = (i * Math.PI) / 2;
    add(pieceOf("outer", Math.floor(i * 1.5)), arm(a, 1.98, 0.42, 0.075, [-0.2, -0.04]));
    add(pieceOf("middle", i), arm(a + Math.PI / 4, 1.24, 0.86, 0.06, [0.13, 0.25]));
    add(pieceOf("inner", i), arm(a + Math.PI / 4, 0.8, 0.16, 0.05, [0.2, 0.3]));
  }
  COGS.forEach((at, i) => add(`cog ${i}`, cog(at, chance)));
  const { glass, cracks, light } = heart(chance);
  add("heart", glass);
  add("heart", cracks, "weak");
  add("light", light, "weak");
  for (const [bone, long, wide, z] of [["short hand", HANDS.short, 1.15, HAND], ["long hand", HANDS.long, 1.35, HAND + 0.07]] as const) {
    const { steel, ember } = hand(long, wide, z);
    add(bone, steel);
    add(bone, ember, "threat");
  }
  const { rod, blade, tip, ember, tipEmber } = scythe();
  add("rod", rod);
  add("blade", blade);
  add("tip", tip);
  add("blade", ember, "threat");
  add("tip", tipEmber, "threat");
  add("body", hub());
  add("cap", cap());
  add("axle", axle());
  add("crown", crown());
  for (const { name, line, wide, knee } of HANGING) {
    const mesh = new PaintMesh();
    cloth(mesh, line, wide, chance);
    // The two in the middle hang behind the scythe's collar, where a chain would not be seen.
    if (name !== "cloth 2" && name !== "cloth 3") chain(mesh, [line[0]![0] * 0.95, line[0]![1] + 0.24, -0.26], [line[0]![0], line[0]![1] - 0.04, line[0]![2]]);
    const [top, turn, low] = [line[0]![1], line[knee]![1], line[line.length - 1]![1]];
    // Half its way at the knee, all of it a little below.
    add(name, mesh, "plain", (p) => ({ bone: `${name} hem`, share: p[1] > turn ? 0.5 * share((top - p[1]) / (top - turn)) ** 2 : 0.5 + 0.5 * share(((turn - p[1]) / (turn - low)) * 2) }));
  }
  for (const { name, line, wide, knee, sash } of FLYING) {
    const [band, mesh] = [new PaintMesh(), new PaintMesh()];
    cloth(band, sash, [0.06, 0.2, wide[0]!], chance, false);
    cloth(mesh, line, wide, chance);
    add(`${name} sash`, band);
    const [from, turn] = [Math.abs(line[0]![0]), Math.abs(line[knee]![0])];
    add(name, mesh, "plain", (p) => ({ bone: `${name} hem`, share: share((Math.abs(p[0]) - from) / (turn - from) - 0.4) }));
  }
  return out;
}
