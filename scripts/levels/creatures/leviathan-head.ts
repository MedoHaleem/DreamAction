import { blend, hex, type Look, PaintMesh, type Rgb, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { facet, lerp, loft, type Part, smooth } from "../../arena/creatures/rig";
import { away, C, layNeck, girth, shield } from "./leviathan-body";

/** The Leviathan's head: skull, brows, eyes, jaw, teeth, four horns, two frills and the pouch. Metres, in the pose of its portrait. */

/** Joints: the head on the neck, the jaw, a frill's two halves, the pouch below the throat. */
export const JOINT = {
  head: [0, 4.9, -0.14], jaw: [0, 4.76, 0.2], frill: [0.42, 4.86, 0.16], fan: [0.42, 4.72, 0.18], pouch: [0, 4.5, 0.3], tongue: [0, 4.62, 0.36], lid: [0.02, 4.24, 0.04], eye: [0.31, 5.07, 0.56],
} as const satisfies Record<string, Vec3>;

/** So many times larger than modelled are the lids of the pouch when they are shut. As modelled they are hidden inside of it. */
export const LID = 2;

const HORN: Rgb = hex("#2b3330");
const HORN_LIGHT: Rgb = hex("#4a5750");
const HORN_DARK: Rgb = hex("#161b1e");
const TOOTH: Look = { color: hex("#dcc9a3"), id: 70 };
const TOOTH_DARK: Look = { color: hex("#a08a68"), id: 71 };
const MOUTH: Rgb = hex("#5e1322");
const GUM: Rgb = hex("#7c1f33");
const FRILL: Rgb = hex("#b5432f");
const FRILL_DARK: Rgb = hex("#6e211c");
const EMBER: Rgb = hex("#ff4a22");

const flip = ([x, y, z]: Vec3, side: number): Vec3 => [x * side, y, z];
const mix = (a: Vec3, b: Vec3, k: number): Vec3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const look = (color: Rgb, id = 20): Look => ({ color, id });
/** Lighter above, darker below, as on the portrait. What lies on top keeps some light of its own, so that no sky swallows its face. */
const hide = (k: number): Look => (k > 0 ? { ...look(blend(C.scale[0]!, C.bright, k)), glow: 0.8 * smooth(0.05, 0.4, k) } : look(blend(C.scale[1]!, C.deep, -k)));

/** Half sections of the skull from its front to its nape: palate, lip, cheek, ledge under the eye, brow, crown. */
const SKULL: readonly (readonly [z: number, ...half: (readonly [x: number, y: number])[]])[] = [
  [1.225, [0, 4.85], [0.1, 4.83], [0.145, 4.89], [0.135, 4.95], [0.08, 4.985], [0, 4.99]],
  [1.1, [0, 4.85], [0.2, 4.785], [0.235, 4.87], [0.2, 4.97], [0.12, 5.03], [0, 5.045]],
  [0.86, [0, 4.87], [0.245, 4.82], [0.27, 4.9], [0.215, 5], [0.12, 5.075], [0, 5.1]],
  [0.64, [0, 4.89], [0.31, 4.86], [0.345, 4.93], [0.27, 5.02], [0.18, 5.17], [0, 5.255]],
  [0.4, [0, 4.88], [0.37, 4.855], [0.425, 4.93], [0.36, 5.07], [0.3, 5.25], [0, 5.36]],
  [0.14, [0, 4.8], [0.38, 4.77], [0.465, 4.91], [0.45, 5.1], [0.34, 5.29], [0, 5.375]],
  [-0.12, [0, 4.6], [0.34, 4.66], [0.455, 4.84], [0.45, 5.06], [0.32, 5.22], [0, 5.29]],
  [-0.36, [0, 4.5], [0.25, 4.62], [0.36, 4.8], [0.36, 4.98], [0.24, 5.08], [0, 5.12]],
];

/** Half sections of the lower jaw, front to back: floor of the mouth, inner lip, outer lip, side, keel. */
const JAW: readonly (readonly [z: number, ...half: (readonly [x: number, y: number])[]])[] = [
  [1.075, [0, 4.4], [0.1, 4.415], [0.13, 4.415], [0.12, 4.33], [0, 4.29]],
  [0.99, [0, 4.36], [0.13, 4.41], [0.185, 4.42], [0.18, 4.32], [0, 4.255]],
  [0.84, [0, 4.37], [0.15, 4.435], [0.22, 4.45], [0.215, 4.36], [0, 4.29]],
  [0.68, [0, 4.42], [0.2, 4.52], [0.275, 4.535], [0.27, 4.42], [0, 4.37]],
  [0.5, [0, 4.5], [0.26, 4.66], [0.34, 4.685], [0.33, 4.53], [0, 4.46]],
  [0.3, [0, 4.56], [0.32, 4.79], [0.41, 4.82], [0.4, 4.59], [0, 4.49]],
  [0.08, [0, 4.73], [0.31, 4.83], [0.385, 4.86], [0.36, 4.75], [0, 4.7]],
];

/** A whole ring from half of one, counter-clockwise as seen from the front. */
const whole = ([z, ...half]: (typeof SKULL)[number]): Vec3[] => {
  const right = half.map(([x, y]): Vec3 => [x, y, z]);
  return [...right, ...right.slice(1, -1).reverse().map((p) => flip(p, -1))];
};

function tooth(mesh: PaintMesh, root: Vec3, long: number, wide: number, down: 1 | -1, lean: number, side: number): void {
  const tip: Vec3 = [root[0] + lean * side, root[1] - down * long, root[2] + 0.015];
  const base = [[1, 0], [0, 1], [-1, 0], [0, -1]].map(([x, z]): Vec3 => [root[0] + x! * wide, root[1] + down * 0.02, root[2] + z! * wide]);
  base.forEach((p, i) => away(mesh, root, p, base[(i + 1) % 4]!, tip, i === 0 || i === 1 ? TOOTH : TOOTH_DARK));
}

/** A horn along its middle line: flat-sided, darker below, with growth rings near its root. */
function horn(mesh: PaintMesh, line: readonly (readonly [...Vec3, number])[], side: number, dye?: (high: number, ring: number, i: number) => Look): void {
  const sides = 6;
  const rings = line.map(([x, y, z, r], n): Vec3[] => {
    const [a, b] = [line[Math.max(0, n - 1)]!, line[Math.min(line.length - 1, n + 1)]!];
    const way = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as const;
    const l = Math.hypot(...way);
    const t: Vec3 = [way[0] / l, way[1] / l, way[2] / l];
    // Two ways across it: one as nearly up as can be, and one to its side.
    const k = t[1];
    const up: Vec3 = [-t[0] * k, 1 - t[1] * k, -t[2] * k];
    const ul = Math.hypot(...up) || 1;
    const u: Vec3 = [up[0] / ul, up[1] / ul, up[2] / ul];
    const v: Vec3 = [t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]];
    return Array.from({ length: sides }, (_, i): Vec3 => {
      const angle = (i / sides) * Math.PI * 2;
      const [c, s] = [Math.cos(angle) * r, Math.sin(angle) * r * 0.86];
      return flip([x + u[0] * c + v[0] * s, y + u[1] * c + v[1] * s, z + u[2] * c + v[2] * s], side);
    });
  });
  for (let n = 0; n < rings.length - 1; n++) {
    const middle = flip(mix(line[n]!.slice(0, 3) as unknown as Vec3, line[n + 1]!.slice(0, 3) as unknown as Vec3, 0.5), side);
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides;
      const high = Math.cos(((i + 0.5) / sides) * Math.PI * 2);
      const tone = dye?.(high, n, i) ?? look(blend(high > 0 ? blend(HORN, HORN_LIGHT, high) : blend(HORN, HORN_DARK, -high), HORN_DARK, n % 2 ? 0.12 : 0), 24);
      away(mesh, middle, rings[n]![i]!, rings[n]![j]!, rings[n + 1]![j]!, tone);
      away(mesh, middle, rings[n]![i]!, rings[n + 1]![j]!, rings[n + 1]![i]!, tone);
    }
  }
}
/** What is left of a horn that has broken: pale, splintered bone, hidden in the root of the rest as long as that is there. */
function stump(mesh: PaintMesh, line: readonly (readonly [...Vec3, number])[], side: number): void {
  const [a, b, c] = [line[2]!, line[3]!, line[4]!];
  const at = (k: number, up: number, out: number): Vec3 => flip([lerp(b[0], c[0], k) + out * b[3], lerp(b[1], c[1], k) + up * b[3], lerp(b[2], c[2], k)], side);
  const middle = flip([lerp(a[0], b[0], 0.8), lerp(a[1], b[1], 0.8), lerp(a[2], b[2], 0.8)], side);
  const rim = Array.from({ length: 6 }, (_, i): Vec3 => { const angle = (i / 6) * Math.PI * 2; return at(0, Math.cos(angle) * 0.86, Math.sin(angle) * 0.74); });
  const teeth = [0.42, 0.12, 0.34, 0.06, 0.26, 0.16];
  rim.forEach((p, i) => {
    const q = rim[(i + 1) % 6]!;
    const angle = ((i + 0.5) / 6) * Math.PI * 2;
    const point = at(teeth[i]!, Math.cos(angle) * 0.5, Math.sin(angle) * 0.44);
    away(mesh, middle, p, q, point, i % 2 ? TOOTH : TOOTH_DARK);
    away(mesh, middle, q, at(teeth[(i + 1) % 6]!, Math.cos(angle + 1.05) * 0.5, Math.sin(angle + 1.05) * 0.44), point, TOOTH_DARK);
    away(mesh, middle, point, at(teeth[(i + 1) % 6]!, Math.cos(angle + 1.05) * 0.5, Math.sin(angle + 1.05) * 0.44), at(0.03, 0, 0), look(hex("#6f3a2c"), 72));
  });
}
/** Where the two that break come off, on its left and on its right. */
export const BREAK = { left: [0.5, 5.53, -0.34], right: [-0.7, 5.275, -0.5] } as const;
const UPPER = [[0.24, 5.3, 0.2, 0.115], [0.33, 5.38, 0.06, 0.112], [0.42, 5.47, -0.1, 0.1], [0.5, 5.53, -0.34, 0.085], [0.555, 5.6, -0.56, 0.07], [0.6, 5.74, -0.74, 0.05], [0.77, 5.995, -0.94, 0.006]] as const;
const LOWER = [[0.4, 5.21, 0.12, 0.12], [0.5, 5.26, -0.06, 0.105], [0.6, 5.285, -0.25, 0.09], [0.7, 5.275, -0.5, 0.07], [0.78, 5.325, -0.68, 0.055], [0.835, 5.42, -0.8, 0.036], [0.895, 5.59, -0.94, 0.005]] as const;

/** A frill's ribs, from its joint to their points, and which half of the fan each belongs to. */
const RIBS: readonly { root: Vec3; tip: Vec3; upper: boolean }[] = [
  { root: [0.44, 4.98, 0.14], tip: [0.845, 5.12, -0.52], upper: true }, { root: [0.45, 4.87, 0.14], tip: [0.88, 4.85, -0.49], upper: true },
  { root: [0.44, 4.77, 0.16], tip: [0.765, 4.585, -0.28], upper: false }, { root: [0.4, 4.68, 0.2], tip: [0.61, 4.44, -0.05], upper: false },
];

function frill(side: number): [upper: PaintMesh, lower: PaintMesh] {
  const [upper, lower] = [new PaintMesh(), new PaintMesh()];
  const behind: Vec3 = [0, 4.8, 0.5];
  RIBS.forEach(({ root, tip, upper: high }, n) => {
    const mesh = high ? upper : lower;
    const [a, b] = [flip(root, side), flip(tip, side)];
    // A rib is a thin thorn with three sides.
    const base = [[0, 0.045, 0], [0.012 * side, -0.035, 0.03], [0.012 * side, -0.035, -0.03]].map(([x, y, z]): Vec3 => [a[0] + x!, a[1] + y!, a[2] + z!]);
    const knee = base.map((p): Vec3 => { const q = mix(p, b, 0.55); return [q[0] + (p[0] - a[0]) * 0.3 + 0.02 * side, q[1] + (p[1] - a[1]) * 0.3 + 0.012, q[2] + (p[2] - a[2]) * 0.3]; });
    const middle = mix(a, b, 0.5);
    base.forEach((p, i) => {
      const j = (i + 1) % 3;
      away(mesh, middle, p, base[j]!, knee[j]!, hide(i ? -0.2 : 0.25));
      away(mesh, middle, p, knee[j]!, knee[i]!, hide(i ? -0.2 : 0.25));
      away(mesh, middle, knee[i]!, knee[j]!, b, hide(i ? -0.3 : 0.1));
    });
    const next = RIBS[n + 1];
    if (!next) return;
    const [c, d] = [flip(next.root, side), flip(next.tip, side)];
    // The skin between two ribs sags between their points, and has a fold down its middle.
    const inner = mix(a, c, 0.5);
    const [ra, rb] = [mix(a, b, 0.94), mix(c, d, 0.94)];
    const hem = mix(mix(a, b, 0.76), mix(c, d, 0.76), 0.5);
    const crease: Vec3 = [hem[0] - 0.045 * side, hem[1], hem[2] + 0.02];
    for (const [p, q, r, tone] of [[a, ra, crease, 0.05], [a, crease, inner, 0.3], [inner, crease, c, 0.2], [c, crease, rb, 0.42]] as const) {
      const skin: Look = { color: blend(FRILL, FRILL_DARK, tone), id: 30 };
      away(mesh, behind, p, q, r, skin);
      facet(mesh, ...(backOf(p, q, r, behind)), { color: blend(FRILL, FRILL_DARK, tone + 0.35), id: 31 });
    }
  });
  return [upper, lower];
}
/** The same triangle as seen from behind. */
function backOf(a: Vec3, b: Vec3, c: Vec3, from: Vec3): [Vec3, Vec3, Vec3] {
  const [u, v] = [[b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]] as const;
  const n = [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!] as const;
  const out = [(a[0] + b[0] + c[0]) / 3 - from[0], (a[1] + b[1] + c[1]) / 3 - from[1], (a[2] + b[2] + c[2]) / 3 - from[2]] as const;
  return n[0] * out[0] + n[1] * out[1] + n[2] * out[2] >= 0 ? [a, c, b] : [a, b, c];
}

/** The pouch from the throat down: how high, half as wide, half as deep, and how far in front its middle is. */
const POUCH = [[4.66, 0.2, 0.22, 0.28], [4.56, 0.265, 0.36, 0.29], [4.45, 0.305, 0.43, 0.32], [4.32, 0.35, 0.445, 0.38], [4.18, 0.37, 0.46, 0.395], [4.05, 0.35, 0.43, 0.405], [3.93, 0.275, 0.335, 0.415], [3.84, 0.155, 0.19, 0.42]] as const;
const FOLDS = 5;
const pouchAt = ([y, wide, deep, front]: (typeof POUCH)[number], a: number, more = 1): Vec3 => {
  const crease = 1 - 0.05 * Math.max(0, Math.cos(a * FOLDS + 0.6)) * smooth(4.1, 4.5, y) + 0.012 * Math.sin(a * 3 + y * 9);
  return [Math.sin(a) * wide * crease * more, 4.2 + (y - 4.2) * more, front + Math.cos(a) * deep * crease * more];
};
/** Half of the hide that is shut over the pouch while it is hard: dull, creased, with a thick hem where it meets the other half. */
function lid(side: number): PaintMesh {
  const mesh = new PaintMesh();
  const [hide_, crease, hem] = [hex("#454a36"), hex("#282c22"), hex("#646a50")];
  const joint: Vec3 = [JOINT.lid[0] * side, JOINT.lid[1], JOINT.lid[2]];
  const small = (p: Vec3): Vec3 => mix(joint, p, 1 / LID);
  const steps = [-0.1, 0.12, 0.6, 1.15, 1.75, 2.4, 3.2];
  const core = small([0.1 * side, 4.2, 0.38]);
  const rows = POUCH.map((row, n) => steps.map((a, i) => {
    // Its creases run back and up from the hem, so that it looks drawn tight.
    const [x, y, z] = pouchAt(row, a, (i === 0 ? 1.1 : i === 1 ? 1.15 : 1.08 + ((i + n) % 2) * 0.03));
    return small([(x + (i === 0 ? 0 : 0.012)) * side, y, z]);
  }));
  rows.slice(0, -1).forEach((row, n) => row.slice(0, -1).forEach((p, i) => {
    const [q, r, s] = [row[i + 1]!, rows[n + 1]![i + 1]!, rows[n + 1]![i]!];
    const one = i === 0 ? hem : blend(hide_, crease, (i + n) % 2 ? 0.5 : 0.08);
    const other = i === 0 ? blend(hem, hide_, 0.4) : blend(hide_, crease, (i + n) % 2 ? 0.3 : 0.2);
    away(mesh, core, p, q, r, look(one, 45));
    away(mesh, core, p, r, s, look(other, 45));
  }));
  const foot = rows[rows.length - 1]!;
  const under = small([0, 3.76, 0.42]);
  foot.slice(0, -1).forEach((p, i) => away(mesh, core, p, foot[i + 1]!, under, look(blend(hide_, crease, 0.6), 45)));
  return mesh;
}

/**
 * The skin of its throat, from under the jaw to the first plate of the belly: hide at its sides, plates in the middle. One
 * end goes with the jaw and the other with the neck, so that it stays shut however the head nods.
 */
const GORGE_DOWN = 0.5;
function gorge(): Part[] {
  const mesh = new PaintMesh();
  const sides = 8;
  const ringOf = (z: number, wide: number, top: number, low: number): Vec3[] => Array.from({ length: sides + 1 }, (_, i): Vec3 => {
    const a = (i / sides - 0.5) * Math.PI;
    return [Math.sin(a) * wide, lerp(top, low, Math.cos(a) ** 0.8), z];
  });
  const [wide, deep] = girth(GORGE_DOWN);
  const neck = Array.from({ length: sides + 1 }, (_, i): Vec3 => { const a = (i / sides - 0.5) * Math.PI; return layNeck(GORGE_DOWN, Math.sin(a) * wide * 0.9, lerp(0.1, 0.93, Math.cos(a) ** 0.6) * deep); });
  const [first, second] = [ringOf(0.42, 0.37, 4.72, 4.5), ringOf(0.14, 0.4, 4.8, 4.52)];
  const between = (k: number, sag: number): Vec3[] => second.map((p, i) => { const q = mix(p, neck[i]!, k); return [q[0], q[1] - sag * Math.cos((i / sides - 0.5) * Math.PI), q[2]]; });
  const rows = [first, second, between(0.36, 0.05), between(0.7, 0.04), neck];
  const goes: readonly (readonly [bone: string, share: number])[] = [["jaw", 1], ["jaw", 0.55], ["n1", 0.28], ["n1", 0.68], ["n1", 1]];
  const known = new Map<string, { bone: string; share: number }>();
  const key = (p: Vec3): string => p.map((v) => Math.round(v * 1000)).join();
  rows.forEach((row, n) => row.forEach((p) => known.set(key(p), { bone: goes[n]![0], share: goes[n]![1] })));
  rows.slice(0, -1).forEach((row, n) => row.slice(0, -1).forEach((p, i) => {
    const next = rows[n + 1]!;
    const off = Math.abs(i - (sides - 1) / 2);
    const tone = off > 2.6 ? hide(-0.1 - (n % 2) * 0.16) : off > 1.6 ? hide(-0.42 + (n % 2) * 0.12) : look(blend(C.bellyLow, C.bellyDark, n === 0 ? 0.8 : 0.3 + (n % 2) * 0.22 + (off > 1 ? 0.16 : 0)), 21);
    const inside: Vec3 = [0, 4.95, 0.05];
    away(mesh, inside, p, row[i + 1]!, next[i + 1]!, tone);
    away(mesh, inside, p, next[i + 1]!, next[i]!, tone);
  }));
  return [{ bone: "head", mesh, bend: (p) => known.get(key(p)) ?? { bone: "head", share: 0 } }];
}

export function headParts(): Part[] {
  const [skull, jaw, cheeks, eyes, eyesRight, throat, pouch, tongue] = Array.from({ length: 8 }, () => new PaintMesh()) as [PaintMesh, PaintMesh, PaintMesh, PaintMesh, PaintMesh, PaintMesh, PaintMesh, PaintMesh];
  const [hornLeft, hornRight] = [new PaintMesh(), new PaintMesh()];

  // ---- The skull: sides of a ring run palate, lip, cheek, ledge, brow, and back on the other side.
  const count = 5;
  loft(skull, [...SKULL].reverse().map(whole), (ring, sideOf) => {
    const s = sideOf < count ? sideOf : 2 * count - 1 - sideOf;
    // The cap at the front is the tip of its nose.
    if (ring === SKULL.length - 1) return hide(0.1 + s * 0.08);
    // Behind the gullet its underside is hide: there one looks at it from outside.
    if (s === 0) return ring < 3 ? hide(-0.55) : look(blend(MOUTH, GUM, 0.3), 26);
    const front = ring / (SKULL.length - 1);
    return [hide(0), hide(-0.35 + front * 0.2), hide(0.05), hide(0.25 + front * 0.15), hide(0.42 + (ring % 2) * 0.18)][s]!;
  });
  for (const side of [1, -1]) {
    const f = (x: number, y: number, z: number): Vec3 => flip([x, y, z], side);
    const inside: Vec3 = [0, 4.98, 0.3];
    const plateOf = (outline: readonly Vec3[], peak: Vec3, thick: number, tone: number, bare: readonly number[] = []): void => {
      const sink: Vec3 = [(inside[0] - peak[0]) * thick, (inside[1] - peak[1]) * thick, (inside[2] - peak[2]) * thick * 0.6];
      shield(skull, outline, peak, sink, (i) => hide(tone + (i % 2 ? -0.12 : 0.1)), hide(-0.75), bare);
    };
    // The brow: a heavy slab that comes down to the nose over the eye, and gives it its scowl.
    plateOf([f(0.13, 5.03, 0.83), f(0.29, 5.13, 0.63), f(0.42, 5.235, 0.34), f(0.44, 5.33, 0.16), f(0.28, 5.35, 0.24), f(0.16, 5.2, 0.6)], f(0.33, 5.27, 0.42), 0.22, 0.4);
    // Behind it a second one, that ends in a corner over the temple.
    plateOf([f(0.4, 5.15, 0.34), f(0.49, 5.2, 0.12), f(0.475, 5.31, -0.02), f(0.42, 5.34, 0.12)], f(0.47, 5.25, 0.14), 0.2, 0.15);
    // The cheek runs back from the corner of the mouth.
    plateOf([f(0.33, 4.94, 0.6), f(0.42, 5.03, 0.4), f(0.475, 5.04, 0.12), f(0.47, 4.84, 0.02), f(0.42, 4.85, 0.34)], f(0.485, 4.95, 0.24), 0.16, 0.12);
    plateOf([f(0.455, 5.12, 0.04), f(0.47, 5.08, -0.2), f(0.42, 4.84, -0.24), f(0.47, 4.86, 0.02)], f(0.5, 4.98, -0.08), 0.16, -0.15);
    // The lip over the teeth.
    plateOf([f(0.24, 4.9, 1.08), f(0.275, 4.91, 0.84), f(0.345, 4.95, 0.62), f(0.33, 4.85, 0.6), f(0.265, 4.81, 0.86), f(0.215, 4.775, 1.07)], f(0.3, 4.87, 0.84), 0.12, 0.2);
    // The nostril: a dark slit under a raised rim.
    shield(skull, [f(0.06, 5.02, 1.18), f(0.13, 5.05, 1.06), f(0.2, 5, 1.02), f(0.185, 4.95, 1.1), f(0.11, 4.95, 1.2)], f(0.145, 5.02, 1.12), f(0, -0.05, -0.03), hide(0.35), hide(-0.6));
    shield(skull, [f(0.115, 4.965, 1.2), f(0.175, 5.005, 1.105), f(0.195, 4.955, 1.11), f(0.15, 4.93, 1.185)], f(0.168, 4.966, 1.165), f(0, 0, -0.02), look(hex("#0a1519"), 27), look(hex("#0a1519"), 27));
    // The nape: plates that lie over the end of the neck.
    plateOf([f(0, 5.33, 0.02), f(0.2, 5.3, -0.02), f(0.24, 5.06, -0.4), f(0.1, 4.99, -0.6), f(0, 5.03, -0.64)], f(0.1, 5.2, -0.26), 0.1, 0.22);
    plateOf([f(0.24, 5.25, -0.04), f(0.44, 5.11, -0.06), f(0.4, 4.87, -0.42), f(0.24, 4.95, -0.52)], f(0.38, 5.06, -0.26), 0.12, 0.02);
    plateOf([f(0.45, 5.0, -0.12), f(0.4, 4.7, -0.02), f(0.3, 4.58, -0.26), f(0.37, 4.76, -0.46)], f(0.43, 4.8, -0.24), 0.12, -0.35);
    // Collars of hide out of which the horns grow, their rims turned up.
    for (const line of [UPPER, LOWER]) {
      const at = (k: number, wide: number): readonly [...Vec3, number] => {
        const [a, b] = [line[0], line[1]];
        return [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k), lerp(a[3], b[3], k) * wide];
      };
      horn(skull, [at(-0.55, 1.05), at(0.05, 1.42), at(0.55, 1.36), at(0.98, 1.2), at(0.86, 0.9)], side, (high, ring, i) => hide(ring > 2 ? -0.8 : high * 0.34 + (ring === 1 ? 0.12 : -0.06) + ((i + ring) % 2) * 0.1));
    }
    // Two of the four can break: on its left the upper one, on its right the lower.
    const [whole_, breaks] = side > 0 ? [LOWER, UPPER] : [UPPER, LOWER];
    horn(skull, whole_, side);
    horn(skull, breaks.slice(0, 4), side);
    horn(side > 0 ? hornLeft : hornRight, breaks.slice(3), side);
    stump(skull, breaks, side);

    // ---- The eye: an ember almond with a slit, sunk in a dark hollow.
    const socket = [f(0.215, 5.04, 0.71), f(0.315, 5.12, 0.6), f(0.4, 5.13, 0.42), f(0.385, 5.04, 0.42), f(0.3, 5, 0.58)];
    shield(skull, socket, f(0.33, 5.07, 0.565), f(-0.03, 0, -0.03), look(hex("#0b1a20"), 28), look(hex("#0b1a20"), 28));
    const eye = [f(0.245, 5.045, 0.695), f(0.32, 5.105, 0.605), f(0.385, 5.105, 0.49), f(0.375, 5.055, 0.49), f(0.31, 5.02, 0.6)];
    const ball = f(0.352, 5.07, 0.602);
    eye.forEach((p, i) => away(side > 0 ? eyes : eyesRight, inside, p, eye[(i + 1) % eye.length]!, ball, { color: blend(EMBER, hex("#ff6a30"), i < 2 ? 0.5 : 0), glow: 0.95, id: 40 }));
    shield(skull, [f(0.337, 5.107, 0.6), f(0.359, 5.103, 0.565), f(0.362, 5.032, 0.572), f(0.34, 5.032, 0.607)], f(0.366, 5.07, 0.597), f(-0.03, 0, -0.03), look(hex("#140508"), 29), look(hex("#140508"), 29));

    // ---- Teeth of the upper jaw, along the lip from the front to the corner.
    for (const [x, y, z, long, wide] of [[0.055, 4.835, 1.2, 0.075, 0.022], [0.14, 4.82, 1.165, 0.185, 0.036], [0.205, 4.79, 1.06, 0.17, 0.034], [0.232, 4.81, 0.95, 0.09, 0.025], [0.247, 4.82, 0.86, 0.11, 0.028], [0.265, 4.83, 0.78, 0.1, 0.026], [0.29, 4.845, 0.69, 0.13, 0.028], [0.31, 4.855, 0.6, 0.09, 0.024]] as const) {
      tooth(skull, f(x, y, z), long * 0.88, wide, 1, -0.01, side);
    }
    for (const [x, y, z, long, wide] of [[0.045, 4.41, 1.055, 0.08, 0.02], [0.115, 4.415, 1.045, 0.185, 0.034], [0.165, 4.42, 0.96, 0.17, 0.034], [0.18, 4.435, 0.87, 0.1, 0.024], [0.205, 4.46, 0.79, 0.12, 0.026], [0.24, 4.52, 0.68, 0.16, 0.03], [0.275, 4.6, 0.58, 0.15, 0.028], [0.315, 4.7, 0.46, 0.1, 0.024]] as const) {
      tooth(jaw, f(x, y, z), long * 0.84, wide, -1, -0.012, side);
    }
    // ---- The jaw's own plates: along its side, at its hinge, and two spikes below the chin.
    const chin = (outline: readonly Vec3[], peak: Vec3, tone: number): void => shield(jaw, outline, peak, f(-0.05, 0.01, 0), (i) => hide(tone + (i % 2 ? -0.12 : 0.1)), hide(-0.7));
    chin([f(0.19, 4.43, 0.98), f(0.23, 4.47, 0.82), f(0.35, 4.68, 0.5), f(0.34, 4.52, 0.5), f(0.225, 4.35, 0.8), f(0.185, 4.31, 0.97)], f(0.275, 4.47, 0.74), 0.12);
    chin([f(0.35, 4.7, 0.5), f(0.43, 4.86, 0.24), f(0.42, 4.78, 0.02), f(0.4, 4.6, 0.12), f(0.35, 4.52, 0.46)], f(0.435, 4.7, 0.28), 0);
    for (const [x, z, long] of [[0.15, 1.0, 0.085], [0.17, 0.87, 0.12]] as const) {
      const base = [f(x - 0.05, 4.33, z + 0.05), f(x + 0.06, 4.36, z + 0.04), f(x + 0.05, 4.37, z - 0.07), f(x - 0.05, 4.34, z - 0.06)];
      const tip = f(x + 0.03, 4.335 - long, z - 0.02);
      base.forEach((p, i) => away(jaw, f(x, 4.36, z), p, base[(i + 1) % 4]!, tip, hide(i < 2 ? 0 : -0.4)));
    }
    // ---- The skin of the cheek, between both jaws.
    const [u0, u1, u2] = [f(0.27, 4.87, 0.75), f(0.35, 4.86, 0.44), f(0.37, 4.8, 0.2)];
    const [l0, l1, l2] = [f(0.225, 4.545, 0.65), f(0.32, 4.76, 0.36), f(0.35, 4.8, 0.14)];
    const [m0, m1] = [mix(u0, l0, 0.5), mix(u1, l1, 0.5)];
    const [h0, h1]: [Vec3, Vec3] = [[m0[0] * 0.9, m0[1], m0[2] - 0.03], [m1[0] * 1.02, m1[1], m1[2] - 0.02]];
    const bowl: Vec3 = [0, 4.75, 0.4];
    for (const [a, b, c, tone] of [[u0, u1, h0, 0.1], [u1, h1, h0, 0.25], [h0, h1, l1, 0.35], [h0, l1, l0, 0.2], [u1, u2, h1, 0], [h1, u2, l1, 0.1], [l1, u2, l2, 0.1]] as const) {
      away(cheeks, bowl, a, b, c, look(blend(GUM, MOUTH, tone), 32));
      facet(cheeks, ...backOf(a, b, c, bowl), look(blend(GUM, MOUTH, 0.4 + tone), 33));
    }
  }
  // Plates down the nose, and the small crest between the horns.
  ([[0.98, 0.09], [0.8, 0.1], [0.63, 0.13], [0.45, 0.16], [0.27, 0.17]] as const).forEach(([z, wide], i) => {
    const y = [5.075, 5.12, 5.235, 5.345, 5.375][i]!;
    const back = [5.115, 5.225, 5.34, 5.385, 5.385][i]!;
    shield(skull, [[0, y - 0.03, z + 0.11], [wide, y - 0.035, z + 0.03], [wide * 0.9, back - 0.05, z - 0.14], [0, back + 0.005, z - 0.17], [-wide * 0.9, back - 0.05, z - 0.14], [-wide, y - 0.035, z + 0.03]], [0, y + 0.03, z - 0.02], [0, -0.06, 0], (n) => hide(0.45 + (n % 2) * 0.15 - (n === 2 || n === 3 ? 0.2 : 0)), hide(-0.5));
  });
  for (const side of [1, -1]) {
    away(skull, [0, 5.2, 0.3], [0.09 * side, 5.36, 0.32], [0, 5.36, 0.4], [0, 5.445, 0.22], hide(0.5));
    away(skull, [0, 5.2, 0.3], [0.09 * side, 5.36, 0.32], [0, 5.37, 0.06], [0, 5.445, 0.22], hide(0.1));
  }

  // ---- The jaw.
  // Its half sections run from above to below, so the whole ones are turned round.
  const jawRings = [...JAW].reverse().map((one) => { const [first, ...rest] = whole(one as unknown as (typeof SKULL)[number]); return [first!, ...rest.reverse()]; });
  loft(jaw, jawRings, (ring, sideOf) => {
    const s = sideOf < 4 ? sideOf : 7 - sideOf;
    if (ring === JAW.length - 1) return hide(0.15 - s * 0.12);
    if (ring === 0) return hide(-0.4 - s * 0.05);
    return [look(blend(MOUTH, GUM, 0.15), 34), hide(0.3), hide(-0.05), hide(-0.45)][s]!;
  });
  // Under its tongue the jaw is closed with a second floor, or the pouch would be seen from within.
  const bed = ([[0.06, 0.33, 4.68], [0.3, 0.32, 4.63], [0.5, 0.26, 4.57], [0.68, 0.2, 4.47], [0.86, 0.15, 4.42]] as const).map(([z, w, y]): Vec3[] => [[-w, y + 0.03, z], [0, y, z], [w, y + 0.03, z]]);
  bed.slice(0, -1).forEach((a, n) => { const b = bed[n + 1]!; for (const i of [0, 1]) for (const [p, q, r] of [[a[i]!, a[i + 1]!, b[i + 1]!], [a[i]!, b[i + 1]!, b[i]!]] as const) away(jaw, [0, -5, 0.5], p, q, r, look(blend(MOUTH, GUM, (n + i) % 2 ? 0.1 : 0.3), 34)); });
  // ---- The mouth: a dark hollow at the back whose bottom glows when it breathes.
  const gullet = Array.from({ length: 8 }, (_, i): Vec3 => { const a = (i / 8) * Math.PI * 2; return [Math.cos(a) * 0.31, 4.745 + Math.sin(a) * 0.13, 0.26]; });
  gullet.forEach((p, i) => {
    const q = gullet[(i + 1) % 8]!;
    facet(skull, p, q, [0, 4.74, 0.14], look(hex("#2a0a12"), 35));
    const [a, b] = [[p, 0.62] as const, [q, 0.62] as const].map(([[x, y], k]): Vec3 => [x * k, 4.745 + (y - 4.745) * k, 0.275]) as [Vec3, Vec3];
    facet(throat, a, b, [0, 4.745, 0.2], { color: blend(EMBER, hex("#b8200f"), i % 2 ? 0.6 : 0.25), id: 41 });
  });
  const wet = blend(GUM, hex("#a8364a"), 0.6);
  loft(tongue, ([[0.3, 0.13, 4.62, 0.05], [0.5, 0.15, 4.62, 0.055], [0.7, 0.13, 4.535, 0.045], [0.86, 0.1, 4.47, 0.035], [0.98, 0.03, 4.475, 0.012]] as const).map(([z, w, y, h]): Vec3[] => [[0, y - h, z], [w, y, z], [w * 0.5, y + h, z], [0, y + h * 0.55, z], [-w * 0.5, y + h, z], [-w, y, z]]), (ring, side) => look(blend(wet, MOUTH, side === 0 || side === 5 ? 0.6 : (ring % 2) * 0.15), 36));

  // ---- The pouch: a heavy drop of amber skin under the throat, brightest where it is thinnest.
  const [bright, amber, dusk] = [hex("#ffc648"), hex("#f0951f"), hex("#8f4110")];
  const sides = 14;
  const core: Vec3 = [0, 4.2, 0.38];
  const ringsOf = POUCH.map((row, n) => Array.from({ length: sides }, (_, i) => pouchAt(row, ((i + (n % 2) * 0.5) / sides) * Math.PI * 2)));
  const tone = (p: Vec3, more = 0): Look => {
    const front = Math.max(0, (p[2] - 0.38) / 0.45);
    const low = Math.max(0, Math.min(1, (4.58 - p[1]) / 0.5));
    // Folds of skin run down from the throat and lose themselves in the drop.
    const fold = Math.max(0, Math.cos(Math.atan2(p[0], p[2] - 0.38) * FOLDS + 0.6)) * 0.26 * (1 - low * 0.8);
    const glint = Math.max(0, 1 - Math.hypot(p[0] - 0.05, p[1] - 4.17, (p[2] - 0.86) * 0.7) / 0.34);
    const k = Math.max(0, Math.min(1, 0.16 + low * (0.3 + 0.3 * front) + 0.5 * glint + more - fold));
    return { color: k > 0.55 ? blend(amber, bright, Math.min(1, (k - 0.55) * 2)) : blend(dusk, amber, k / 0.55), id: 42 };
  };
  const between = (...of: readonly Vec3[]): Vec3 => [0, 1, 2].map((n) => of.reduce((sum, p) => sum + p[n]!, 0) / of.length) as unknown as Vec3;
  ringsOf.slice(0, -1).forEach((ring, n) => ring.forEach((p, i) => {
    const low = ringsOf[n + 1]!;
    const shift = n % 2;
    const [q, r, s] = [ring[(i + 1) % sides]!, low[(i + shift) % sides]!, low[(i + shift + sides - 1) % sides]!];
    for (const [a, b, c] of shift ? [[p, q, r], [p, r, low[i]!]] as const : [[p, r, s], [p, q, r]] as const) away(pouch, core, a, b, c, tone(between(a, b, c, between(p, q, r, s))));
  }));
  const last = ringsOf[ringsOf.length - 1]!;
  last.forEach((p, i) => away(pouch, core, p, last[(i + 1) % sides]!, [0, 3.795, 0.4], tone([0, 4, 0.6], -0.1)));

  const share = (p: Vec3): { bone: string; share: number } => ({ bone: "jaw", share: p[1] < 4.7 || (Math.abs(p[0]) > 0.3 && p[2] < 0.38 && p[1] < 4.79) ? 1 : p[1] < 4.8 && p[2] > 0.2 && p[2] < 0.6 ? 0.5 : 0 });
  const [leftUp, leftLow] = frill(1);
  const [rightUp, rightLow] = frill(-1);
  return [
    ...gorge(), { bone: "horn left", mesh: hornLeft }, { bone: "horn right", mesh: hornRight },
    { bone: "head", mesh: skull }, { bone: "jaw", mesh: jaw }, { bone: "head", mesh: cheeks, bend: share }, { bone: "eye left", mesh: eyes }, { bone: "eye right", mesh: eyesRight }, { bone: "head", lit: "threat", mesh: throat },
    { bone: "tongue", mesh: tongue }, { bone: "pouch", lit: "weak", mesh: pouch }, { bone: "lid left", mesh: lid(1) }, { bone: "lid right", mesh: lid(-1) },
    { bone: "frill left", mesh: leftUp }, { bone: "fan left", mesh: leftLow }, { bone: "frill right", mesh: rightUp }, { bone: "fan right", mesh: rightLow },
  ];
}
