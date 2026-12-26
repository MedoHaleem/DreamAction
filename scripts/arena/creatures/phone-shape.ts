import { Euler, Matrix4, Quaternion, Vector3 } from "three";
import { blend, hex, type Look, PaintMesh, random, type Rgb, scale, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Bone, facet, loft, type Part, ring } from "./rig";

/**
 * The Phone's shape. Its casing is measured in centimetres on a base that lies flat, x to its left, y up, z forward,
 * and `TILT` hangs it nose down in the air. Measurements: docs/arena/reference/views/phone/parts.json.
 */

const TEAL = hex("#2d6462");
const LIGHT = hex("#5c9f92");
const DARK = hex("#1f434b");
const DEEP = hex("#142b35");
const PIN = hex("#a39f95");
/** Redder than it should look: lit brightly, it turns lighter, and must not become the player's gold. */
const EMBER = hex("#ff4010");
const BREAK = hex("#ff7a1c");
const BURNT = hex("#2a0a08");

/** How far its nose hangs down as modelled. On the floor it has to come back by this much. */
export const TILT = 0.208;
const FLOATS = new Vector3(0, 1.352, 0.06);
const CASING = new Matrix4().compose(FLOATS, new Quaternion().setFromEuler(new Euler(TILT, 0, 0)), new Vector3(0.01, 0.01, 0.01));
/** The dial's own directions: x to its left, y up the slope, z out of the face. */
const FACE = CASING.clone().multiply(new Matrix4().makeTranslation(0, 27.2, 15.8)).multiply(new Matrix4().makeRotationX(-0.939));
const EYE_DEEP = -11;

const put = (m: Matrix4, p: Vec3): Vec3 => new Vector3(...p).applyMatrix4(m).toArray();
export const onCasing = (x: number, y: number, z: number): Vec3 => put(CASING, [x, y, z]);
export const BODY = onCasing(0, 20, 0);
/** Where the cord leaves the casing, and the way the dial looks. */
export const SOCKET = onCasing(0, 8, -38);
export const OUT: Vec3 = new Vector3(0, 0, 1).transformDirection(FACE).toArray();
export const FEET: readonly Vec3[] = [[21, -3, 26], [-21, -3, 26], [21, -3, -27], [-21, -3, -27]].map(([x, y, z]) => onCasing(x!, y!, z!));
export const HANDSET: Vec3 = [0, 2.08, -0.012];

/** Moves a finished mesh from the measurements it was drawn in to where it belongs. */
function carried(m: Matrix4, draw: (mesh: PaintMesh) => void): PaintMesh {
  const mesh = new PaintMesh();
  draw(mesh);
  const { data } = mesh;
  for (let i = 0; i < data.length; i += 14) {
    const p = put(m, [data[i]!, data[i + 1]!, data[i + 2]!]);
    const n = new Vector3(data[i + 3]!, data[i + 4]!, data[i + 5]!).transformDirection(m);
    data.splice(i, 6, ...p, n.x, n.y, n.z);
  }
  return mesh;
}

/** Each facet a little lighter or darker than the last, so that planes stay apart at night. */
function worn(base: Rgb, seed: number, by = 0.34): () => Look {
  const next = random(seed);
  return () => {
    const k = next();
    return { color: k > 0.86 ? blend(base, LIGHT, 0.45) : scale(base, 1 - by / 2 + k * by) };
  };
}

/** Two triangles of a side share one shade. */
const bySide = (seed: number, tone: (ring: number, side: number) => Rgb, by = 0.3) => (r: number, side: number): Look => ({
  color: scale(tone(r, side), 1 - by / 2 + by * random(seed + r * 31 + side * 7)()),
});

/** A level slice through the casing with its corners cut: half its width, front, back, and the size of the cut at either end. */
const slice = (y: number, half: number, front: number, back: number, cut: number, rear = cut): Vec3[] => [
  [half - cut, y, front], [half, y, front - cut], [half, y, back + rear], [half - rear, y, back],
  [rear - half, y, back], [-half, y, back + rear], [-half, y, front - cut], [cut - half, y, front],
];
const block = (y: number, x0: number, x1: number, z0: number, z1: number): Vec3[] => [[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]];

// ---------- The casing, which breaks ----------

interface Tri { p: readonly Vec3[]; color: Rgb }
export interface Shard { bone: string; at: Vec3; outer: PaintMesh; rims: PaintMesh }

/** The casing in eight pieces, cut by three planes. Whole, no seam shows; apart, each is a lump whose breaks glow. */
export const SHARDS: readonly Shard[] = (() => {
  const whole = new PaintMesh();
  loft(whole, [slice(0, 30.4, 35.6, -36.5, 4), slice(11.4, 30.5, 35.3, -36.9, 5), slice(14.7, 29.6, 26, -36.7, 5), slice(21.5, 19.5, 8, -32, 3)],
    bySide(3, (r) => [TEAL, blend(TEAL, LIGHT, 0.45), blend(TEAL, LIGHT, 0.2), TEAL][r]!), "last");
  loft(whole, [slice(-0.2, 29, 34, -35, 4), slice(0, 30.4, 35.6, -36.5, 4)], { color: DEEP }, "first");
  loft(whole, [slice(11.4, 30.6, 35.5, -5, 5, 1), slice(17, 28, 30, -5.5, 8, 1), slice(38.5, 22.8, 0.7, -8, 7, 1), slice(42.4, 16.5, -4.4, -9, 2, 1)],
    bySide(11, (r, side) => (side === 3 ? DEEP : r === 0 ? blend(TEAL, LIGHT, 0.35) : r >= 2 ? blend(TEAL, LIGHT, 0.55) : side === 7 ? TEAL : side % 6 === 0 ? blend(TEAL, LIGHT, 0.3) : blend(TEAL, DARK, 0.4))), "last");
  const tris: Tri[] = [];
  for (let i = 0; i < whole.data.length; i += 42) {
    const at = (k: number): Vec3 => [whole.data[i + k]!, whole.data[i + k + 1]!, whole.data[i + k + 2]!];
    tris.push({ p: [at(0), at(14), at(28)], color: [whole.data[i + 6]!, whole.data[i + 7]!, whole.data[i + 8]!] });
  }
  const middle = new Vector3(0, 17, 0);
  const planes = [[1, 0.28, 0.2, 5.5], [0.25, -0.5, 1, -7], [-0.2, 1, 0.3, 14.5]] as const;
  const side = (k: number, p: Vec3): number => planes[k]![0] * p[0] + planes[k]![1] * p[1] + planes[k]![2] * p[2] - planes[k]![3];
  let groups: Tri[][] = [tris];
  planes.forEach((_, k) => (groups = groups.flatMap((group) => [1, -1].map((way) => group.flatMap(({ p, color }) => {
    const kept: Vec3[] = [];
    p.forEach((a, i) => {
      const b = p[(i + 1) % p.length]!;
      const [da, db] = [side(k, a) * way, side(k, b) * way];
      if (da >= 0) kept.push(a);
      if (da * db < 0) kept.push([0, 1, 2].map((n) => a[n]! + ((b[n]! - a[n]!) * da) / (da - db)) as unknown as Vec3);
    });
    return kept.length < 3 ? [] : [{ p: kept, color }];
  })))));
  return groups.map((group, n): Shard => {
    const all = group.flatMap(({ p }) => p);
    const at = [0, 1, 2].map((k) => all.reduce((sum, p) => sum + p[k]!, 0) / all.length) as unknown as Vec3;
    const core = new Vector3(...at).lerp(middle, 0.85).toArray();
    const outer = carried(CASING, (mesh) => {
      for (const { p, color } of group) for (let i = 1; i < p.length - 1; i++) facet(mesh, p[0]!, p[i]!, p[i + 1]!, { color });
    });
    const rims = carried(CASING, (mesh) => {
      for (const { p } of group) {
        p.forEach((a, i) => {
          const b = p[(i + 1) % p.length]!;
          if (!planes.some((_, k) => Math.abs(side(k, a)) < 1e-6 && Math.abs(side(k, b)) < 1e-6)) return;
          facet(mesh, b, a, core, { color: BREAK });
          // Bright at the edge and burnt out within; one glowing colour all over looks like paper.
          mesh.data.splice(mesh.data.length - 8, 3, ...BURNT);
        });
      }
    });
    return { bone: `shard${n}`, at: put(CASING, at), outer, rims };
  });
})();

// ---------- The cord ----------

export const COILS = 20;
export const WIRES = 3;
const FLEX = 0.8 / (COILS - 1);
const WIRE = 0.05;
export const coil = (i: number): string => (i < COILS ? `coil${i}` : i < COILS + WIRES ? `wire${i - COILS}` : "plug");
/** Modelled hanging straight down, close together; a pose lays it along a line and draws it out. */
const along = (i: number): number => (i < COILS ? i * FLEX : (COILS - 1) * FLEX + (i - COILS + 1) * WIRE);
const joint = (i: number): Vec3 => [SOCKET[0], SOCKET[1] - along(i), SOCKET[2]];
const CORD_END = along(COILS + WIRES);

function cord(): Part[] {
  const last = COILS + WIRES;
  const parts = Array.from({ length: last + 1 }, (_, i): Part => ({
    bone: coil(i), mesh: new PaintMesh(),
    // Towards whichever neighbour is nearer: two pieces that meet halfway agree there.
    bend: ([, y]) => {
      const down = SOCKET[1] - y;
      const to = down < along(i) ? Math.max(0, i - 1) : Math.min(last, i + 1);
      return { bone: coil(to), share: to === i ? 0 : Math.min(1, Math.abs((down - along(i)) / (along(to) - along(i)))) };
    },
  }));
  const meshAt = (down: number): PaintMesh => {
    let i = 0;
    while (i < last && down > (along(i) + along(i + 1)) / 2) i++;
    return parts[i]!.mesh;
  };
  const turns = 46;
  const sides = 5;
  const pitch = ((COILS - 1) * FLEX) / turns;
  const at = (k: number, r: number, off: number): Vec3 => {
    const a = (k / sides) * Math.PI * 2;
    return [SOCKET[0] + Math.cos(a) * r, SOCKET[1] - (k / sides + off) * pitch, SOCKET[2] + Math.sin(a) * r];
  };
  // One long winding: an upper and a lower slope that meet in an outer edge, around a dark core.
  for (let k = 0; k < turns * sides; k++) {
    const mesh = meshAt(((k + 0.5) / sides) * pitch);
    const thick = k < sides ? 0.034 : 0.045;
    const shade = 0.85 + 0.3 * random(k + 5)();
    const [upper, lower] = [{ color: scale(blend(TEAL, LIGHT, 0.4), shade) }, { color: scale(DARK, shade * 1.1) }];
    const [a0, a1] = [at(k, 0.027, -0.44), at(k + 1, 0.027, -0.44)];
    const [b0, b1] = [at(k, thick, -0.05), at(k + 1, thick, -0.05)];
    const [c0, c1] = [at(k, 0.027, 0.44), at(k + 1, 0.027, 0.44)];
    facet(mesh, a1, b1, b0, upper);
    facet(mesh, a1, b0, a0, upper);
    facet(mesh, b1, c1, c0, lower);
    facet(mesh, b1, c0, b0, lower);
  }
  const tube = (from: number, to: number, r: number, look: Look): void =>
    loft(meshAt((from + to) / 2), [to, from].map((down) => ring([SOCKET[0], SOCKET[1] - down, SOCKET[2]], r, r, r > 0.02 ? 3 : 4)), look, "none");
  for (let i = 0; i < last; i++) tube(along(i), along(i + 1), i < COILS - 1 ? 0.026 : 0.013, { color: i < COILS - 1 ? DEEP : TEAL });
  const plug = new PaintMesh();
  const y = SOCKET[1] - CORD_END;
  const cut = (down: number, x: number, z: number): Vec3[] => ring([0, y - down, SOCKET[2]], x, z, 6, Math.PI / 6);
  loft(plug, [cut(0.1, 0.05, 0.038), cut(0.075, 0.054, 0.042), cut(0.03, 0.05, 0.038), cut(0, 0.022, 0.022)], bySide(41, (r) => (r === 0 ? LIGHT : TEAL)));
  for (const x of [-0.022, 0.022]) loft(plug, [0.165, 0.095].map((down) => ring([x, y - down, SOCKET[2]], 0.008, 0.011, 4)), { color: PIN });
  return [...parts, { bone: "plug", mesh: plug }];
}
/** The points of the plug and the cord's thickness, for keeping them off the floor. */
export const PLUG_LONG = 0.165;
export const CORD_THICK = 0.047;

// ---------- Dial and eye ----------

const round = (r: number, a: number, z: number): Vec3 => [Math.cos(a) * r, Math.sin(a) * r, z];

function dial(): PaintMesh {
  return carried(FACE, (mesh) => {
    const step = (Math.PI * 2 * 26.7) / 360;
    const first = (Math.PI * 2 * 46.5) / 360;
    const angles = [
      ...Array.from({ length: 20 }, (_, i) => first + (i * step) / 2),
      ...Array.from({ length: 4 }, (_, i) => first + step * 10 + (i * (Math.PI * 2 - step * 10)) / 4),
    ];
    const ringOf = (r: number, z: number): Vec3[] => angles.map((a) => round(r, a, z));
    loft(mesh, [ringOf(17.4, 0), ringOf(17.4, 2.2), ringOf(16.7, 3)], bySide(21, (r) => (r === 0 ? DARK : LIGHT)), "none");
    const plate = worn(blend(TEAL, LIGHT, 0.18), 5, 0.2);
    for (let i = 0; i < 10; i++) {
      const [a0, a1] = [first + i * step, first + (i + 1) * step];
      const am = (a0 + a1) / 2;
      const outline = [round(10.2, a0, 3), round(16.7, a0, 3), round(16.7, am, 3), round(16.7, a1, 3), round(10.2, a1, 3), round(10.2, am, 3)];
      const [cx, cy] = round(13.6, am, 0);
      const lip = ((z: number, r: number): Vec3[] => outline.map(([x, y]) => {
        const a = Math.atan2(y - cy, x - cx);
        return [cx + Math.cos(a) * r, cy + Math.sin(a) * r, z];
      }))(3, 2.35);
      for (let k = 0; k < 6; k++) {
        const j = (k + 1) % 6;
        const look = plate();
        facet(mesh, outline[k]!, outline[j]!, lip[j]!, look);
        facet(mesh, outline[k]!, lip[j]!, lip[k]!, look);
        facet(mesh, lip[k]!, lip[j]!, [cx, cy, 0.4], { color: scale(DEEP, k > 2 ? 0.6 : 1) });
      }
    }
    for (let i = 20; i < 24; i++) {
      const [a0, a1] = [angles[i]!, angles[(i + 1) % 24]!];
      const look = plate();
      facet(mesh, round(10.2, a0, 3), round(16.7, a0, 3), round(16.7, a1, 3), look);
      facet(mesh, round(10.2, a0, 3), round(16.7, a1, 3), round(10.2, a1, 3), look);
    }
  });
}

/** The angle from the middle of the eye to the edge of an open lid. */
export const LID = 0.66;

/** A point of the eyeball: `up` and `aside` are angles away from where it looks. */
const onEye = (r: number, up: number, aside: number): Vec3 => [r * Math.sin(aside), r * Math.cos(aside) * Math.sin(up), EYE_DEEP + r * Math.cos(aside) * Math.cos(up)];
const EYE = put(FACE, [0, 0, EYE_DEEP]);

function eye(): Part[] {
  const sides = 14;
  const cap = (r: number, open: number): Vec3[] => Array.from({ length: sides }, (_, i) => round(r * Math.sin(open), (i / sides) * Math.PI * 2, EYE_DEEP + r * Math.cos(open)));
  const flat = (r: number, z: number): Vec3[] => Array.from({ length: sides }, (_, i) => round(r, (i / sides) * Math.PI * 2, z));
  const socket = carried(FACE, (mesh) => loft(mesh, [flat(10.7, 1.6), flat(10.4, 3.2), flat(9.5, 3.2)], { color: DEEP }));
  const iris = carried(FACE, (mesh) =>
    loft(mesh, [cap(17, 0.6), cap(17, 0.47), cap(17, 0.31), cap(17, 0.12)],
      bySide(8, (r) => [hex("#c9330b"), hex("#f0640f"), hex("#ff9a20"), hex("#ffc648")][r]!, 0.24), "last"));
  const heat = carried(FACE, (mesh) => loft(mesh, [cap(17.2, 0.56), cap(17.35, 0.23)], { color: hex("#fff3d0") }, "last"));
  const pupil = carried(FACE, (mesh) => {
    const rows = [[-0.43, 0], [-0.24, 0.07], [0, 0.1], [0.24, 0.07], [0.43, 0]].map(([up, wide]) => [onEye(17.45, up!, -wide!), onEye(17.7, up!, 0), onEye(17.45, up!, wide!)] as const);
    for (let i = 0; i < 4; i++) {
      for (const k of [0, 1] as const) {
        facet(mesh, rows[i]![k], rows[i]![k + 1]!, rows[i + 1]![k + 1]!, { color: hex("#3a0d06") });
        facet(mesh, rows[i]![k], rows[i + 1]![k + 1]!, rows[i + 1]![k], { color: hex("#3a0d06") });
      }
    }
  });
  /** A lid is a strip of a larger ball, turned away under the dial until it closes. */
  const lid = (way: 1 | -1): PaintMesh => carried(FACE, (mesh) => {
    const look = bySide(way + 60, (r) => (r === 0 ? LIGHT : TEAL), 0.24);
    const spot = (i: number, k: number): Vec3 => onEye(18, way * (LID + [0, 0.12, 0.42, 0.74][i]!), way * (k / 6 - 0.5) * 1.7);
    for (let i = 0; i < 3; i++) {
      for (let k = 0; k < 6; k++) {
        facet(mesh, spot(i, k), spot(i, k + 1), spot(i + 1, k + 1), look(i, k));
        facet(mesh, spot(i, k), spot(i + 1, k + 1), spot(i + 1, k), look(i, k));
      }
    }
  });
  return [
    { bone: "eye", mesh: socket }, { bone: "eye", lit: "weak", mesh: iris }, { bone: "heat", lit: "weak", mesh: heat }, { bone: "pupil", lit: "weak", mesh: pupil },
    { bone: "lidUp", mesh: lid(1) }, { bone: "lidLow", mesh: lid(-1) },
  ];
}

// ---------- The rest ----------

/** One half of the handset, `way` 1 its left one. Measured in centimetres from the middle of its top. */
function half(way: 1 | -1): PaintMesh {
  const place = new Matrix4().makeTranslation(0, 2.2, HANDSET[2]).multiply(new Matrix4().makeScale(0.01, 0.01, 0.01));
  return carried(place, (mesh) => {
    // Seen from its end: a ridge on top, straight sides, a blunt keel.
    const cut = (x: number, top: number, below: Vec3, deep: number): Vec3[] => {
      const spot = (k: number, z: number): Vec3 => [way * (x + (below[0] - x) * k), -(top + (below[1] - top) * k), z];
      return [spot(0, 0), spot(0.16, deep), spot(0.85, deep), spot(1, 0), spot(0.85, -deep), spot(0.16, -deep)];
    };
    const handle = [cut(0, 0, [0, 11.6, 0], 5.6), cut(16, 2.3, [16, 10.2, 0], 5.5), cut(26, 5.4, [19.5, 14, 0], 5.6), cut(33.6, 9.2, [22, 18, 0], 6.4)];
    loft(mesh, way > 0 ? handle : handle.map((r) => [...r].reverse()), bySide(70, (_, i) => (way > 0 ? i === 0 || i === 5 : i >= 4) ? blend(TEAL, LIGHT, 0.55) : i % 3 === 0 ? DARK : TEAL));
    const axis = new Vector3(-0.31 * way, -0.951, 0);
    const across = new Vector3(0.951 * way, -0.31, 0);
    const cup = (up: number, r: number, off = 0): Vec3[] => Array.from({ length: 8 }, (_, i): Vec3 => {
      const a = ((i + 0.5) / 8) * Math.PI * 2;
      const p = new Vector3(25.6 * way, -23.9, 0).addScaledVector(axis, -up).addScaledVector(across, Math.sin(a) * r + off).add(new Vector3(0, 0, Math.cos(a) * r));
      return p.toArray();
    });
    const rings = [cup(0, 9.4), cup(1.3, 10.4), cup(4.7, 10.4), cup(5.5, 10.4), cup(11.4, 8.9, 0.9), cup(16.6, 4.6, 1.6)];
    loft(mesh, way > 0 ? rings : rings.map((r) => [...r].reverse()), bySide(90, (r) => [DEEP, DARK, LIGHT, TEAL, blend(TEAL, LIGHT, 0.25), TEAL][r]!, 0.5));
  });
}

/** One cheek of the cradle with its two horns. */
function cheek(way: 1 | -1): PaintMesh {
  return carried(CASING, (mesh) => {
    const level = (y: number, inner: number, outer: number, z0: number, z1: number): Vec3[] => (way > 0 ? block(y, inner, outer, z0, z1) : block(y, -outer, -inner, z0, z1));
    const look = bySide(way + 30, (r, side) => (r >= 1 && side !== 1 && side !== 3 ? blend(TEAL, LIGHT, 0.4) : side === (way > 0 ? 3 : 1) ? DEEP : TEAL));
    loft(mesh, [level(14, 11, 19.8, -34, -5), level(21.5, 11, 19.4, -32.2, -5.6), level(42.8, 11, 16.8, -25.4, -8.4)], look);
    loft(mesh, [level(42, 11, 16.8, -14.6, -8.7), level(47.2, 11.2, 16.4, -12.9, -10)], look);
    loft(mesh, [level(42, 11, 16.8, -26.2, -23.2), level(46.8, 11.2, 16.4, -27.4, -24.8)], look);
  });
}

/** Splinters of light: thin crooked strokes; `both` for one that is also seen from behind. */
function splinter(mesh: PaintMesh, points: readonly Vec3[], wide: number, side: Vec3, both = false): void {
  for (let i = 0; i < points.length - 1; i++) {
    const [p, q] = [points[i]!, points[i + 1]!];
    const w = (k: number): number => wide * (1 - k / (points.length - 1));
    const off = (v: Vec3, k: number): Vec3 => [v[0] + side[0] * k, v[1] + side[1] * k, v[2] + side[2] * k];
    for (const [a, b, c] of [[off(p, w(i)), off(p, -w(i)), off(q, w(i + 1))], [off(p, -w(i)), off(q, -w(i + 1)), off(q, w(i + 1))]] as const) {
      facet(mesh, a, b, c, { color: EMBER });
      if (both) facet(mesh, c, b, a, { color: EMBER });
    }
  }
}

function cracks(): PaintMesh {
  return carried(FACE, (mesh) => {
    for (const [a, long] of [[0.72, 8], [0.5, 6], [2.45, 5], [3.95, 5], [5.5, 5.5]] as const) {
      const spot = (r: number, turn: number): Vec3 => round(r, a + turn, 0.35);
      splinter(mesh, [spot(18.2, 0), spot(18.2 + long * 0.45, 0.07), spot(18.2 + long * 0.55, -0.02), spot(18.2 + long, 0.05)], 0.8, round(1, a + Math.PI / 2, 0));
    }
  });
}

function sparks(way: 1 | -1): PaintMesh {
  const mesh = new PaintMesh();
  const next = random(way + 7);
  for (let i = 0; i < 3; i++) {
    const x = way * (0.08 + next() * 0.22);
    const [y, z] = [1.86 + next() * 0.1, -0.03 + (next() - 0.5) * 0.12];
    const lean = way * (0.02 + next() * 0.05);
    splinter(mesh, [[x, y, z], [x + lean, y + 0.045, z], [x + lean * 0.4, y + 0.05, z], [x + lean * 1.6, y + 0.11, z]], 0.009, [0.8, 0, 0.6], true);
  }
  return mesh;
}

export const FOOT_BONES = ["foot0", "foot1", "foot2", "foot3"] as const;
/** What flies off the body when it breaks, each a bone of its own. */
export const PIECES: readonly { bone: string; at: Vec3 }[] = [
  ...SHARDS.map(({ bone, at }) => ({ bone, at })),
  { bone: "cheekL", at: onCasing(14, 32, -18) }, { bone: "cheekR", at: onCasing(-14, 32, -18) },
  { bone: "dial", at: put(FACE, [0, 0, 1.5]) }, { bone: "eye", at: EYE },
  ...FOOT_BONES.map((bone, i) => ({ bone, at: FEET[i]! })),
];

export const BONES: readonly Bone[] = [
  { name: "body", at: BODY },
  ...PIECES.map(({ bone, at }) => ({ name: bone, parent: "body", at })),
  { name: "cracks", parent: "body", at: put(FACE, [0, 0, 0]) },
  ...["pupil", "heat", "lidUp", "lidLow"].map((name) => ({ name, parent: "eye", at: EYE })),
  { name: "handset", at: HANDSET }, { name: "handsetL", parent: "handset", at: [0.2, 2.08, HANDSET[2]] }, { name: "handsetR", parent: "handset", at: [-0.2, 2.08, HANDSET[2]] },
  { name: "sparksL", parent: "body", at: [0.2, 1.88, -0.03] }, { name: "sparksR", parent: "body", at: [-0.2, 1.88, -0.03] },
  ...Array.from({ length: COILS + WIRES + 1 }, (_, i) => ({ name: coil(i), at: joint(i) })),
];

export function phoneParts(): Part[] {
  const lintel = carried(CASING, (mesh) => loft(mesh, [block(39, -11, 11, -11.5, -8), block(44, -11, 11, -11.2, -9)], { color: blend(TEAL, LIGHT, 0.3) }));
  const stop = carried(FACE, (mesh) => {
    const spot = (r: number, a: number, z: number): Vec3 => round(r, -0.42 + a, z);
    loft(mesh, [[spot(10.8, -0.03, 3.1), spot(18.2, -0.09, 3.1), spot(18.2, 0.09, 3.1), spot(10.8, 0.03, 3.1)], [spot(11, -0.02, 4), spot(17.8, -0.07, 4.2), spot(17.8, 0.07, 4.2), spot(11, 0.02, 4)]], { color: hex("#8d9a92") });
  });
  const parts: Part[] = [
    ...SHARDS.flatMap(({ bone, outer, rims }): Part[] => [{ bone, mesh: outer }, { bone, lit: "threat", mesh: rims }]),
    { bone: "cheekL", mesh: cheek(1) }, { bone: "cheekR", mesh: cheek(-1) }, { bone: "cheekL", mesh: lintel },
    { bone: "dial", mesh: dial() }, { bone: "eye", mesh: stop }, ...eye(),
    { bone: "cracks", lit: "threat", mesh: cracks() }, { bone: "sparksL", lit: "threat", mesh: sparks(1) }, { bone: "sparksR", lit: "threat", mesh: sparks(-1) },
    ...FOOT_BONES.map((bone, i): Part => ({
      bone, mesh: carried(CASING, (mesh) => {
        const [x, z] = [i % 2 ? -21 : 21, i < 2 ? 26 : -27];
        loft(mesh, [block(-3, x - 4.8, x + 4.8, z - 5, z + 5), block(0.4, x - 5.4, x + 5.4, z - 5.6, z + 5.6)], { color: DEEP });
      }),
    })),
    { bone: "handsetL", mesh: half(1) }, { bone: "handsetR", mesh: half(-1) },
    ...cord(),
  ];
  return parts.filter(({ mesh }) => mesh.data.length > 0);
}
