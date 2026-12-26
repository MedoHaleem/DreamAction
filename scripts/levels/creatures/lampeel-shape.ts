import { PORTRAIT, PORTRAIT_FOOT, spineOf } from "../../../src/levels/foes/lampeel";
import { blend, cross, hex, type Look, PaintMesh, random, type Rgb, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Bone, facet, lerp, type Part, smooth } from "../../arena/creatures/rig";

/**
 * The Lamp Eel's body: one thick tube with a pale belly that winds round to its left, a ragged fin down the back, a blunt
 * head whose nape folds, a jaw, three gills to a side under flaps of skin, and the lantern between its teeth. Numbers
 * from `docs/campaign/reference/views/nightmare-lampeel/parts.json`, in metres, in the pose of its portrait.
 */

const C = {
  back: hex("#1f3d3c"), dark: hex("#28493a"), flank: hex("#3c6a45"), light: hex("#55874f"), head: hex("#5d9155"), crown: hex("#6da062"), shade: hex("#24443a"),
  belly: hex("#8a9160"), bellyLow: hex("#76804f"), bellyEdge: hex("#66704c"), fin: hex("#8a8f5a"), finDark: hex("#4f5f3e"), rim: hex("#122521"),
  mouth: hex("#6b231c"), gullet: hex("#2c0d10"), lip: hex("#c4a06c"), scar: hex("#a5b48c"), eye: hex("#c9ccc4"), eyeLight: hex("#ffffff"), eyeDark: hex("#7f8a88"),
  iron: hex("#3b2d2b"), ironLight: hex("#6d5550"), ironDark: hex("#1c1517"), rust: hex("#7a4430"), glass: hex("#ff4a22"), glassHot: hex("#ff7440"), glassLow: hex("#c4301a"), amber: hex("#ffb02e"), amberHot: hex("#ffd27a"), slit: hex("#5a2a10"), barnacle: hex("#7d8478"), hollow: hex("#3a4440"),
} as const;

const plus = (a: Vec3, b: Vec3, k = 1): Vec3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const less = (a: Vec3, b: Vec3): Vec3 => plus(a, b, -1);
const mix = (a: Vec3, b: Vec3, k: number): Vec3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const flip = ([x, y, z]: Vec3, side: number): Vec3 => [x * side, y, z];
const look = (color: Rgb, id = 1): Look => ({ color, id });

/** One flat triangle that looks away from `from`, whichever way round it was told. */
export function away(mesh: PaintMesh, from: Vec3, a: Vec3, b: Vec3, c: Vec3, tone: Look): void {
  const n = cross(less(b, a), less(c, a));
  const out = less([(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3], from);
  if (n[0] * out[0] + n[1] * out[1] + n[2] * out[2] >= 0) facet(mesh, a, b, c, tone);
  else facet(mesh, a, c, b, tone);
}
function sheet(mesh: PaintMesh, from: Vec3, a: Vec3, b: Vec3, c: Vec3, d: Vec3, tone: Look): void {
  away(mesh, from, a, b, c, tone);
  away(mesh, from, a, c, d, tone);
}

// ---------- Its measure ----------

export const LINE = spineOf(PORTRAIT, PORTRAIT_FOOT);
/** Joints of the body from the neck down to the floor, and of what follows it out of the hole. */
export const RIBS = 14;
export const RIB = LINE.long / RIBS;
export const TAIL = 11;
export const LINK = 0.21;
/** The tail is modelled inside the body, so much further up along it, and a little thinner. */
export const THIN = 0.84;
export const START = LINE.long - 0.46;
export const UP = TAIL * LINK - 0.44;

/** [metres down from the end of the neck, half its width, half its depth]. */
const GIRTH = [[-0.28, 0.24, 0.24], [-0.14, 0.33, 0.33], [0, 0.355, 0.375], [0.15, 0.35, 0.368], [0.3, 0.338, 0.338], [0.55, 0.335, 0.335], [0.85, 0.325, 0.345], [1.15, 0.33, 0.362], [1.5, 0.335, 0.372], [1.85, 0.345, 0.37], [2.3, 0.35, 0.37], [6, 0.35, 0.36]] as const;
export function girth(down: number): [wide: number, deep: number] {
  const i = Math.max(1, GIRTH.findIndex(([at]) => at >= down));
  const [a, b] = [GIRTH[i - 1]!, GIRTH[i]!];
  const k = Math.max(0, Math.min(1, (down - a[0]) / (b[0] - a[0])));
  return [lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
}
/** How far the belly has wound round to its left; the fin does not follow it. */
const wound = (down: number): number => 0.62 * smooth(0.25, 1.9, down);
/** It leans to the right of its back, so that its ragged edge is seen beside the body from the front as well. */
const FIN = (down: number): number => Math.PI + lerp(0.6, 0.86, smooth(-0.1, 0.2, down)) - 0.32 * smooth(0.9, 1.4, down) - wound(down);

/** A place of the skin: metres down the body, the angle from the belly to its left, and metres off the skin. */
function skin(down: number, angle: number, off = 0, thin = 1, up = 0): Vec3 {
  const { p, left, front } = LINE.at(down - up);
  const [wide, deep] = girth(down);
  const a = angle + wound(down);
  const [x, z] = [Math.sin(a) * wide * thin, Math.cos(a) * deep * thin];
  const k = 1 + off / (Math.hypot(x, z) || 1);
  const at = plus(plus(p, left, x * k), front, z * k);
  // The portrait is cut level with the floor.
  const { up: way } = LINE.at(down - up);
  return at[1] < 0 || down - up > LINE.long - 1e-6 ? plus(at, way, -at[1] / way[1]) : at;
}
const SIDES = 14;
/** Angles of the skin's edges: the belly has a wide middle facet and one to each side of it. */
const EDGES = [-0.19, 0.19, 0.42, 0.72, 1.18, 1.66, 2.16, 2.66, 3.62, 4.12, 4.62, 5.1, 5.56, 5.86];

function hide(down: number, side: number, chance: () => number): Rgb {
  const a = ((EDGES[side]! + (side === SIDES - 1 ? EDGES[0]! + Math.PI * 2 : EDGES[side + 1]!)) / 2 + Math.PI * 2) % (Math.PI * 2);
  const round = Math.min(a, Math.PI * 2 - a);
  const tone = (chance() - 0.5) * 0.3;
  // The end of it, which the open mouth shows.
  if (down < -0.14) return round < 1.6 ? blend(C.gullet, C.bellyEdge, 0.35) : C.back;
  const low = smooth(1.2, 2.4, down);
  if (round < 0.35) return blend(blend(C.belly, C.bellyLow, 0.25 + low * 0.45), round < 0.15 ? C.belly : C.bellyLow, Math.max(0, 0.35 + tone));
  if (round < 0.6) return blend(C.bellyEdge, C.bellyLow, 0.35 + tone);
  // Its left catches the light in the picture, and the other side lies in the shade.
  const lit = a < Math.PI ? 0.3 : 0;
  const base = round < 1.05 ? blend(C.flank, C.light, lit) : round < 1.6 ? blend(C.flank, C.dark, 0.3 - lit) : round < 2.1 ? blend(C.dark, C.flank, 0.25 + lit * 0.4) : round < 2.6 ? blend(C.dark, C.back, 0.5) : C.back;
  return tone > 0 ? blend(base, C.light, tone * 1.1) : blend(base, C.rim, -tone * 1.2);
}

/** Under the hood its end is cut aslant: up to the nape behind, but in front no higher than the keel of the jaw, so that it never comes up through the floor of the mouth. */
function neck(down: number, angle: number): Vec3 {
  if (down > 0.01) return skin(down, angle);
  const front = smooth(0.45, 0.95, Math.cos(angle));
  const [low, thin] = down < -0.2 ? [0.02, 0.5] : down < -0.05 ? [0.03, 0.68] : [0.05, 0.92];
  return skin(lerp(down, low, front), angle, 0, lerp(1, thin, front));
}
function tube(meshOf: (n: number) => PaintMesh, downs: readonly number[], seed: number, thin = 1, up = 0): void {
  const chance = random(seed);
  const rings = downs.map((down) => EDGES.map((a) => (up ? skin(down, a, 0, thin, up) : neck(down, a))));
  for (let n = 0; n < rings.length - 1; n++) {
    const middle = LINE.at((downs[n]! + downs[n + 1]!) / 2 - up).p;
    for (let i = 0; i < SIDES; i++) {
      const j = (i + 1) % SIDES;
      const down = (downs[n]! + downs[n + 1]!) / 2;
      sheet(meshOf(n), middle, rings[n]![i]!, rings[n]![j]!, rings[n + 1]![j]!, rings[n + 1]![i]!, look(hide(down, i, chance), 1 + (i % 3)));
    }
  }
}
/** Closes a ring towards a point on its axis. */
function lid(mesh: PaintMesh, down: number, inner: number, out: number, tone: Rgb, thin = 1, up = 0): void {
  const ring = EDGES.map((a) => (up ? skin(down, a, 0, thin, up) : neck(down, a)));
  const { p, up: way } = LINE.at(down - up);
  ring.forEach((q, i) => away(mesh, LINE.at(inner - up).p, q, ring[(i + 1) % SIDES]!, plus(p, way, out), look(tone)));
}

// ---------- Bones ----------

export const JOINT = {
  head: [-0.01, 2.42, 0.04], jaw: [0, 2.45, 0.12], lamp: [0, 2.755, 0.565], flame: [0, 2.3, 0.565], eye: [0.236, 2.812, 0.478],
} as const satisfies Record<string, Vec3>;
export const LAMP: Vec3 = [0, 2.43, 0.565];

/** A place on the neck: metres up, metres forward, and off the skin there; and which way that lies. */
function onNeck(up: number, forth: number, side: number, off: number): Vec3 {
  const down = PORTRAIT.h[1] - up;
  const [{ p }, [wide, deep]] = [LINE.at(down), girth(down)];
  const z = (forth - p[2]) / deep;
  const x = Math.sqrt(Math.max(0.05, 1 - z * z));
  const long = Math.hypot(x / wide, z / deep);
  return [p[0] + side * (x * wide * 0.975 + (x / wide / long) * off), up, p[2] + z * deep * 0.975 + (z / deep / long) * off];
}
/** Slits of a side, from the top one down: the front end, the middle, and the end at the back, each [up, forward]. */
const SLITS = [[[2.08, 0.3], [2.155, 0.15], [2.25, 0.02]], [[1.985, 0.285], [2.055, 0.12], [2.15, -0.02]], [[1.885, 0.265], [1.93, 0.1], [2.02, -0.045]]] as const;
/** The joint of the body that a slit moves with: the one its middle lies at. */
const ribOf = (n: number): string => `b${Math.round((PORTRAIT.h[1] - SLITS[n]![1][0]) / RIB)}`;
type On = readonly [up: number, forth: number];

export const bones: Bone[] = [
  ...Array.from({ length: RIBS + 1 }, (_, i): Bone => ({ name: `b${i}`, at: LINE.at(i * RIB).p as Vec3 })),
  ...Array.from({ length: TAIL + 1 }, (_, i): Bone => ({ name: `t${i}`, at: LINE.at(START + i * LINK - UP).p as Vec3 })),
  // The fin has bones of its own on the same places: it folds, and bristles.
  ...Array.from({ length: RIBS + 1 }, (_, i): Bone => ({ name: `f${i}`, at: skin(i * RIB, FIN(i * RIB), -0.03) })),
  { name: "nape", at: JOINT.head }, { name: "head", at: JOINT.head }, { name: "jaw", parent: "head", at: JOINT.jaw }, { name: "lamp", parent: "head", at: JOINT.lamp }, { name: "flame", parent: "lamp", at: JOINT.flame },
  ...([["left", 1], ["right", -1]] as const).flatMap(([side, k]): Bone[] => [
    { name: `eye ${side}`, parent: "head", at: flip(JOINT.eye, k) },
    ...SLITS.flatMap(([, [up, forth]], n): Bone[] => [{ name: `gill ${side} ${n}`, parent: ribOf(n), at: onNeck(up, forth, k, 0) }, { name: `flap ${side} ${n}`, parent: ribOf(n), at: onNeck(up + 0.05, forth, k, 0) }]),
  ]),
];

/** Shares of a point between two joints that lie one after the other on the line. */
function between(a: { p: readonly [number, number, number]; up: readonly [number, number, number] }, b: typeof a, bone: string): (p: Vec3) => { bone: string; share: number } {
  const past = (p: Vec3, { p: o, up }: typeof a): number => (o[0] - p[0]) * up[0] + (o[1] - p[1]) * up[1] + (o[2] - p[2]) * up[2];
  return (p) => {
    const [below, above] = [past(p, a), -past(p, b)];
    return { bone, share: below <= 0 ? 0 : above <= 0 ? 1 : below / (below + above) };
  };
}

// ---------- Body and fin ----------

/** The fin's edge, as read off the side view: metres up, and how far it stands off the back. */
const EDGE: readonly (readonly [up: number, out: number])[] = [
  [2.4, 0.0], [2.27, 0.11], [2.24, 0.07], [2.08, 0.15], [1.87, 0.165], [1.86, 0.1], [1.74, 0.14], [1.6, 0.09], [1.52, 0.125], [1.36, 0.085], [1.22, 0.085], [1.09, 0.15], [1.055, 0.09], [0.97, 0.135], [0.89, 0.165], [0.9, 0.08],
  [0.8, 0.165], [0.61, 0.22], [0.635, 0.14], [0.44, 0.23], [0.31, 0.225], [0.16, 0.18], [0.2, 0.13], [0.11, 0.12], [0, 0.07],
];
const downAt = (up: number): number => {
  let down = -0.14;
  while (LINE.at(down).p[1] > up && down < LINE.long) down += 0.005;
  return down;
};
function fins(meshes: readonly PaintMesh[]): void {
  const chance = random(77);
  // The side view shows how far it stands off behind; leaning, it has to be longer for that.
  const edge = EDGE.map(([up, out], i) => ({ down: downAt(up), out: i ? out * 1.15 + (up > 1.2 ? 0.16 : up > 0.8 ? 0.11 : up > 0.25 ? 0.075 : 0) : out }));
  edge.slice(0, -1).forEach((a, i) => {
    const b = edge[i + 1]!;
    const down = (a.down + b.down) / 2;
    const mesh = meshes[Math.max(0, Math.min(RIBS - 1, Math.floor(down / RIB)))]!;
    const [p, q] = [skin(a.down, FIN(a.down), a.out), skin(b.down, FIN(b.down), b.out)];
    const tone = blend(C.fin, C.finDark, 0.15 + chance() * 0.35);
    for (const side of [1, -1]) {
      const [r, s] = [skin(a.down - 0.02, FIN(a.down) + side * 0.1, -0.065), skin(b.down + 0.02, FIN(b.down) + side * 0.1, -0.065)];
      const inside = plus(mix(r, s, 0.5), less(skin(down, FIN(down) + side * 0.5), skin(down, FIN(down))), -1);
      const [c, d] = [mix(r, p, 0.45), mix(s, q, 0.45)];
      if (b.down > a.down + 0.02) sheet(mesh, inside, r, s, d, c, look(blend(tone, C.finDark, 0.75), 20));
      sheet(mesh, inside, c, d, q, p, look(tone, 21));
      // A ray of the fin, slanting down and out to its edge.
      if (i % 2) continue;
      const [e, f] = [skin(a.down - 0.1, FIN(a.down) + side * 0.12, 0), skin(a.down - 0.075, FIN(a.down) + side * 0.12, 0.004)];
      const tip = skin(a.down + 0.005, FIN(a.down) + side * 0.02, a.out * 0.93);
      away(mesh, inside, e, f, plus(tip, [side * 0.008, 0, 0]), look(C.finDark, 22));
    }
  });
}
/** What years in the river have left on it: long scars where a hawser ran, a row of pale pores down each flank, and barnacles. */
function wear(meshes: readonly PaintMesh[]): void {
  const meshAt = (down: number): PaintMesh => meshes[Math.max(0, Math.min(RIBS - 1, Math.floor(down / RIB)))]!;
  const mark = (down: number, angle: number, long: number, wide: number, slant: number, tone: Rgb): void => {
    const [a, b] = [skin(down - long / 2, angle - slant, 0.007), skin(down + long / 2, angle + slant, 0.007)];
    const [c, d] = [skin(down, angle - wide, 0.012), skin(down, angle + wide, 0.012)];
    const from = LINE.at(down).p;
    away(meshAt(down), from, a, c, d, look(tone, 5));
    away(meshAt(down), from, b, c, d, look(blend(tone, C.dark, 0.25), 5));
  };
  for (const side of [1, -1]) for (let i = 0; i < 11; i++) mark(0.42 + i * 0.17, side * 1.5, 0.055, 0.05, 0, blend(C.light, C.scar, 0.35));
  for (const [down, angle, long, slant] of [[0.62, 1.02, 0.22, 0.24], [0.7, 1.12, 0.17, 0.2], [1.32, -1.1, 0.28, -0.3], [1.42, -1.22, 0.2, -0.24], [1.02, 2.1, 0.24, 0.16], [0.98, 0.12, 0.16, 0.14], [1.5, -0.1, 0.13, -0.16]] as const) mark(down, angle, long, 0.035, slant, C.scar);
  const chance = random(12);
  // Three colonies, one large in the middle of each and the others crowded round it.
  const colonies = ([[1.74, 1.2, 7], [2.02, -1.2, 6], [1.22, 2.2, 5]] as const).flatMap(([down, angle, count]) => Array.from({ length: count }, (_, i): readonly [number, number, number] => {
    const [a, far] = [i * 2.4 + down, i ? 0.045 + i * 0.011 : 0];
    return [down + Math.cos(a) * far * 1.3, angle + (Math.sin(a) * far) / 0.34, i ? 0.013 + chance() * 0.012 : 0.032];
  }));
  for (const [down, angle, r] of colonies) {
    const from = LINE.at(down).p;
    const rim = (k: number, off: number): Vec3[] => Array.from({ length: 5 }, (_, i) => skin(down + Math.cos(i * 1.257 + down) * r * k, angle + (Math.sin(i * 1.257 + down) * r * k) / 0.34, off));
    const [low, high] = [rim(1, -0.004), rim(0.5, r * 0.75)];
    low.forEach((p, i) => {
      const j = (i + 1) % 5;
      sheet(meshAt(down), from, p, low[j]!, high[j]!, high[i]!, look(blend(C.barnacle, C.shade, chance() * 0.35), 6));
      away(meshAt(down), from, high[i]!, high[j]!, skin(down, angle, r * 0.3), look(C.hollow, 7));
    });
  }
}
function bodyParts(): Part[] {
  const [body, fin] = [Array.from({ length: RIBS }, () => new PaintMesh()), Array.from({ length: RIBS }, () => new PaintMesh())];
  tube((n) => body[Math.max(0, n - 2)]!, [-0.26, -0.13, ...Array.from({ length: RIBS + 1 }, (_, i) => i * RIB)], 5);
  lid(body[0]!, -0.26, 0.3, -0.12, C.gullet);
  wear(body);
  fins(fin);
  const tail = Array.from({ length: TAIL }, () => new PaintMesh());
  tube((n) => tail[n]!, Array.from({ length: TAIL + 1 }, (_, i) => START + i * LINK), 9, THIN, UP);
  return [
    ...body.flatMap((mesh, i): Part[] => {
      const [a, b] = [LINE.at(i * RIB), LINE.at((i + 1) * RIB)];
      return [{ bone: `b${i}`, mesh, bend: between(a, b, `b${i + 1}`) }, ...(fin[i]!.triangles ? [{ bone: `f${i}`, mesh: fin[i]!, bend: between(a, b, `f${i + 1}`) }] : [])];
    }),
    ...tail.map((mesh, i): Part => ({ bone: `t${i}`, mesh, bend: between(LINE.at(START + i * LINK - UP), LINE.at(START + (i + 1) * LINK - UP), `t${i + 1}`) })),
  ];
}

// ---------- The head ----------

/** Half outlines of the skull, from its tip back and down to the nape: palate, lip, cheek, brow, crown's side, crown. */
const SKULL: readonly (readonly Vec3[])[] = [
  [[0, 2.822, 0.715], [0.08, 2.812, 0.708], [0.112, 2.838, 0.695], [0.1, 2.872, 0.695], [0.055, 2.89, 0.703], [0, 2.895, 0.708]],
  [[0, 2.805, 0.66], [0.142, 2.768, 0.65], [0.178, 2.808, 0.64], [0.155, 2.882, 0.645], [0.08, 2.93, 0.655], [0, 2.938, 0.66]],
  [[0, 2.76, 0.55], [0.205, 2.7, 0.55], [0.243, 2.745, 0.55], [0.212, 2.865, 0.55], [0.115, 2.95, 0.55], [0, 2.968, 0.55]],
  [[0, 2.71, 0.4], [0.292, 2.605, 0.38], [0.33, 2.67, 0.38], [0.298, 2.845, 0.38], [0.18, 2.965, 0.39], [0, 3, 0.4]],
  [[0, 2.63, 0.24], [0.35, 2.47, 0.2], [0.384, 2.55, 0.18], [0.342, 2.79, 0.18], [0.2, 2.94, 0.18], [0, 2.98, 0.18]],
  [[0, 2.56, 0.06], [0.352, 2.385, 0.13], [0.392, 2.47, 0.04], [0.37, 2.7, -0.03], [0.21, 2.85, -0.055], [0, 2.892, -0.06]],
  [[0, 2.45, 0], [0.335, 2.31, 0.09], [0.385, 2.4, -0.06], [0.352, 2.55, -0.18], [0.2, 2.68, -0.25], [0, 2.715, -0.265]],
  [[0, 2.3, -0.02], [0.32, 2.24, 0.07], [0.374, 2.28, -0.09], [0.338, 2.32, -0.27], [0.19, 2.35, -0.385], [0, 2.36, -0.418]],
];
/** Tones of the skull's faces between two outlines: lip, cheek, brow, side of the crown, crown. */
const FACES: readonly (readonly Rgb[])[] = [
  [C.head, C.light, C.head, C.crown], [C.flank, C.light, C.head, C.crown], [C.flank, C.light, C.crown, C.crown], [C.flank, C.flank, C.head, C.crown], [C.dark, C.flank, C.light, C.head], [C.dark, C.flank, C.flank, C.light], [C.dark, C.dark, C.dark, C.flank],
];
/** Half outlines of the lower jaw, front to back: floor of the mouth, inner lip, outer lip, side, keel. */
const JAW: readonly (readonly Vec3[])[] = [
  [[0, 2.196, 0.7], [0.05, 2.2, 0.698], [0.085, 2.208, 0.69], [0.075, 2.165, 0.685], [0, 2.155, 0.69]],
  [[0, 2.2, 0.62], [0.13, 2.222, 0.62], [0.172, 2.232, 0.62], [0.15, 2.145, 0.62], [0, 2.122, 0.625]],
  [[0, 2.235, 0.48], [0.205, 2.285, 0.48], [0.255, 2.302, 0.48], [0.232, 2.165, 0.48], [0, 2.128, 0.49]],
  [[0, 2.285, 0.33], [0.272, 2.362, 0.33], [0.32, 2.378, 0.33], [0.3, 2.19, 0.33], [0, 2.075, 0.34]],
  [[0, 2.35, 0.18], [0.3, 2.43, 0.18], [0.358, 2.448, 0.18], [0.345, 2.225, 0.16], [0, 2.02, 0.2]],
  [[0, 2.3, -0.02], [0.26, 2.38, -0.02], [0.33, 2.37, -0.04], [0.31, 2.2, -0.02], [0, 2.04, 0.06]],
];

function shell(mesh: PaintMesh, a: readonly Vec3[], b: readonly Vec3[], from: Vec3, tones: (n: number, side: number) => Look): void {
  for (const side of [1, -1]) for (let i = 0; i < a.length - 1; i++) sheet(mesh, from, flip(a[i]!, side), flip(a[i + 1]!, side), flip(b[i + 1]!, side), flip(b[i]!, side), tones(i, side));
}
function headParts(): Part[] {
  const [head, fold, jaw] = [new PaintMesh(), new PaintMesh(), new PaintMesh()];
  const chance = random(31);
  const worn = (color: Rgb, side: number): Rgb => {
    const k = chance() * 0.22;
    return side > 0 ? blend(color, C.crown, k) : blend(color, C.dark, k + 0.12);
  };
  SKULL.slice(0, -1).forEach((a, n) => {
    const b = SKULL[n + 1]!;
    const heart: Vec3 = [0, (a[0]![1] + a[5]![1] + b[0]![1] + b[5]![1]) / 4, (a[0]![2] + a[5]![2] + b[0]![2] + b[5]![2]) / 4];
    const mesh = n === SKULL.length - 2 ? fold : head;
    shell(mesh, a.slice(1), b.slice(1), heart, (i, side) => look(worn(FACES[n]![i]!, side), 30 + i));
    // The palate, with a pale lip along its edge.
    if (n > 4) return;
    for (const side of [1, -1]) {
      const [p, q, r, s] = [flip(a[0]!, side), flip(a[1]!, side), flip(b[1]!, side), flip(b[0]!, side)];
      const [t, u] = [mix(q, p, 0.16), mix(r, s, 0.16)];
      const above = plus(heart, [0, 0.4, 0]);
      sheet(mesh, above, p, t, u, s, look(n > 3 ? C.gullet : C.mouth, 40));
      sheet(mesh, above, t, q, r, u, look(C.lip, 41));
    }
  });
  const tip = SKULL[0]!;
  for (const side of [1, -1]) for (let i = 0; i < 5; i++) away(head, [0, 2.85, 0.5], [0, 2.85, 0.722], flip(tip[i]!, side), flip(tip[i + 1]!, side), look(blend(C.head, C.crown, i / 5), 30));
  // Behind the lantern it goes down into the dark.
  const throat: Vec3[] = [[0, 2.64, 0.27], [0.25, 2.575, 0.25], [0.34, 2.455, 0.2], [0.25, 2.36, 0.24], [0, 2.3, 0.26]];
  for (const side of [1, -1]) throat.slice(0, -1).forEach((p, i) => away(head, [0, 2.45, -0.4], flip(p, side), flip(throat[i + 1]!, side), [0, 2.46, 0.235], look(C.gullet, 42)));
  // Its wall goes on down behind the floor of the jaw, however far that drops.
  const below: Vec3[] = [[0, 2.17, 0.2], [0.25, 2.22, 0.185], [0.325, 2.33, 0.165]];
  for (const side of [1, -1]) [[4, 3], [3, 2]].forEach(([a, b], i) => sheet(head, [0, 2.3, -0.6], flip(throat[a!]!, side), flip(throat[b!]!, side), flip(below[i + 1]!, side), flip(below[i]!, side), look(C.gullet, 42)));
  // Skin is stretched across the corners of its mouth.
  const web = new PaintMesh();
  for (const side of [1, -1]) for (const from of [-1, 1]) {
    const [corner, high, low, middle] = ([[0.345, 2.455, 0.18], [0.282, 2.607, 0.375], [0.262, 2.352, 0.35], [0.24, 2.47, 0.3]] as const).map((p) => flip(p, side)) as [Vec3, Vec3, Vec3, Vec3];
    const out: Vec3 = [side * from * 3, 2.46, 0.25];
    away(web, out, corner, high, middle, look(C.mouth, 43));
    away(web, out, corner, middle, low, look(blend(C.mouth, C.gullet, 0.4), 43));
  }

  JAW.slice(0, -1).forEach((a, n) => {
    const b = JAW[n + 1]!;
    const heart: Vec3 = [0, (a[1]![1] + a[4]![1]) / 2 - 0.01, (a[0]![2] + b[0]![2]) / 2];
    shell(jaw, a, b, heart, (i, side) => look(i === 0 ? (n > 2 ? C.gullet : C.mouth) : i === 1 ? C.lip : i === 2 ? worn(n < 2 ? C.light : C.flank, side) : worn(n < 1 ? C.light : C.dark, side), 44 + i));
  });
  for (const side of [1, -1]) for (let i = 0; i < 4; i++) away(jaw, [0, 2.18, 0.5], [0, 2.18, 0.705], flip(JAW[0]![i]!, side), flip(JAW[0]![i + 1]!, side), look(blend(C.light, C.head, 0.5), 46));

  const parts: Part[] = [dewlap()];
  for (const [side, name] of [[1, "left"], [-1, "right"]] as const) {
    // Nostrils, a heavy lid over each eye, and three warts along the brow.
    const nostril = ([[0.055, 2.872, 0.712], [0.082, 2.884, 0.7], [0.078, 2.857, 0.71]] as const).map((p) => flip(p, side));
    away(head, [0, 2.85, 0.5], nostril[0]!, nostril[1]!, nostril[2]!, look(C.rim, 47));
    const e = flip(JOINT.eye, side);
    const out: Vec3 = [0.78 * side, 0.12, 0.61];
    const [u, v]: [Vec3, Vec3] = [[-0.62 * side, 0, 0.79], [0, 1, 0]];
    const round = (r: number, off: number, n = 8, high = 1): Vec3[] => Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2 + 0.2;
      return plus(plus(plus(e, u, Math.cos(a) * r), v, Math.sin(a) * r * high), out, off);
    });
    const [socket, brim] = [round(0.085, -0.02), round(0.062, 0.022)];
    socket.forEach((p, i) => sheet(head, plus(e, out, -0.2), p, socket[(i + 1) % 8]!, brim[(i + 1) % 8]!, brim[i]!, look(i < 4 ? blend(C.head, C.dark, 0.4) : C.shade, 48)));
    const eye = new PaintMesh();
    const [rim, ring] = [round(0.056, 0.012), round(0.034, 0.045)];
    rim.forEach((p, i) => {
      const j = (i + 1) % 8;
      sheet(eye, plus(e, out, -0.1), p, rim[j]!, ring[j]!, ring[i]!, { ...look(i > 3 ? C.eyeDark : C.eye, 50), glow: 0 });
      away(eye, plus(e, out, -0.1), ring[i]!, ring[j]!, plus(e, out, 0.056), look(i === 1 || i === 2 ? C.eyeLight : C.eye, 51));
    });
    parts.push({ bone: `eye ${name}`, mesh: eye });
    for (const [x, y, z, r] of [[0.2, 2.945, 0.28, 0.022], [0.255, 2.905, 0.16, 0.026], [0.3, 2.83, 0.02, 0.022]] as const) {
      const at = flip([x, y, z], side);
      const foot = [[1, 0], [0, 1], [-1, 0], [0, -1]].map(([a, b]): Vec3 => [at[0] + a! * r * 1.2, at[1] - Math.abs(a!) * r * 0.5 - 0.008, at[2] + b! * r * 1.4]);
      foot.forEach((p, i) => away(head, plus(at, [0, -0.1, 0]), p, foot[(i + 1) % 4]!, plus(at, [side * r * 0.4, r * 0.35, 0]), look(i % 2 ? C.crown : C.light, 52)));
    }
    parts.push(...gills(side, name));
  }
  return [
    { bone: "head", mesh: head }, { bone: "jaw", mesh: jaw }, { bone: "head", mesh: web, bend: ([, y]) => ({ bone: "jaw", share: y < 2.4 ? 1 : y < 2.5 ? 0.5 : 0 }) },
    // The skin of the nape folds: its lower edge goes with the neck by half.
    { bone: "nape", mesh: fold, bend: ([, y, z]) => ({ bone: "head", share: smooth(-0.02, 0.1, y - (2.3 - (z + 0.09) * 0.55)) }) },
    ...parts,
  ];
}

/** Loose skin between the keel of the jaw and the neck. It lies folded inside them, and is drawn out when the head looks at the sky. */
function dewlap(): Part {
  const mesh = new PaintMesh();
  const high: Vec3[] = [[0, 2.055, 0.09], [0.16, 2.13, 0.05], [0.3, 2.21, 0], [0.322, 2.35, -0.03]];
  const low = [0, 0.5, 1, 1.5].map((a): Vec3 => skin(0.13, a, 0, 0.965));
  const middle = high.map((p, i) => plus(mix(p, low[i]!, 0.5), [0, 0, 0.012]));
  // Told by hand which way they look, for as modelled they lie folded: the upper edge, turned up with the jaw, looks ahead where now it looks down.
  const outs = [0, 0.5, 1, 1.5].map((a): readonly Vec3[] => [[Math.sin(a), -Math.cos(a), 0], [Math.sin(a), -Math.cos(a) * 0.7, Math.cos(a) * 0.7], [Math.sin(a), 0, Math.cos(a)]]);
  const rows = [high, middle, low];
  for (const side of [1, -1]) for (const row of [0, 1]) for (let i = 0; i < 3; i++) {
    const at = (down: number, on: number): [Vec3, Vec3] => [flip(rows[row + down]![i + on]!, side), flip(outs[i + on]![row + down]!, side)];
    const [p, q, r, s] = [at(0, 0), at(0, 1), at(1, 1), at(1, 0)];
    const tone = look(blend(i ? C.flank : C.bellyLow, C.dark, i ? 0.4 : 0.15), 54);
    for (const [a, b, c] of side > 0 ? [[p, s, r], [p, r, q]] : [[p, r, s], [p, q, r]]) mesh.tri(a![0], b![0], c![0], a![1], b![1], c![1], tone);
  }
  const shares = new Map([...[1, -1].flatMap((side) => [...high.map((p) => [flip(p, side), 0] as const), ...middle.map((p) => [flip(p, side), 0.5] as const), ...low.map((p) => [flip(p, side), 1] as const)])].map(([p, share]) => [keyOf(p), share]));
  return { bone: "jaw", mesh, bend: (p) => ({ bone: "b0", share: shares.get(keyOf(p)) ?? 0.5 }) };
}
const keyOf = (p: Vec3): string => p.map((v) => Math.round(v * 1000)).join(" ");

/** Three slits: a dark bed in the neck, the amber leaf in it, and a flap of skin that lifts off it. */
function gills(side: number, name: string): Part[] {
  const parts: Part[] = [];
  SLITS.forEach(([front, middle, back], n) => {
    const bed = new PaintMesh();
    parts.push({ bone: ribOf(n), mesh: bed });
    const half = (a: On, b: On): On => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const [p, q] = [half(front, middle), half(middle, back)];
    const at = ([up, forth]: On, more: On, off: number): Vec3 => onNeck(up + more[0], forth + more[1], side, off);
    const inside = at(middle, [0, 0], -0.3);
    const leaf = (k: number, off: number): Vec3[] => [
      at(front, [-0.006 * k, 0.012 * k], off), at(p, [-0.023 * k, 0], off), at(middle, [-0.027 * k, -0.01], off), at(q, [-0.02 * k, -0.012], off), at(back, [0.012 * k, -0.006 * k], off), at(q, [0.018 * k, 0.01], off), at(middle, [0.022 * k, 0.012], off), at(p, [0.018 * k, 0.006], off),
    ];
    const fan = (mesh: PaintMesh, points: readonly Vec3[], heart: Vec3, tone: (i: number) => Look): void => points.forEach((v, i) => away(mesh, inside, v, points[(i + 1) % points.length]!, heart, tone(i)));
    const [skirt, brim] = [leaf(2.5, -0.035), leaf(1.75, 0.012)];
    skirt.forEach((v, i) => sheet(bed, inside, v, skirt[(i + 1) % 8]!, brim[(i + 1) % 8]!, brim[i]!, look(C.shade, 60)));
    fan(bed, brim, at(middle, [0, 0], 0.006), () => look(C.slit, 61));
    const amber = new PaintMesh();
    // A swollen leaf with its root in the skin: from ahead, where the slit is seen edge-on, its flank still shows.
    const [root, edge] = [leaf(1.5, -0.03), leaf(1.35, 0.026)];
    root.forEach((v, i) => sheet(amber, inside, v, root[(i + 1) % 8]!, edge[(i + 1) % 8]!, edge[i]!, look(C.amber, 62)));
    fan(amber, edge, at(middle, [0, 0], 0.05), () => look(C.amber, 62));
    parts.push({ bone: `gill ${name} ${n}`, lit: "weak", mesh: amber });
    const flap = new PaintMesh();
    const top = [at(p, [0.066, -0.02], -0.03), at(middle, [0.084, 0.012], -0.03), at(back, [0.066, 0.012], -0.03)];
    const low = [at(p, [0.042, -0.02], 0.02), at(middle, [0.046, 0.012], 0.055), at(back, [0.036, 0.002], 0.035)];
    for (const i of [0, 1]) {
      sheet(flap, inside, top[i]!, top[i + 1]!, low[i + 1]!, low[i]!, look(i ? C.flank : C.light, 63));
      // Its underside is seen when it lifts.
      sheet(flap, plus(at(middle, [0, 0], 0.4), [0, 0.5, 0]), top[i]!, top[i + 1]!, low[i + 1]!, low[i]!, look(C.mouth, 64));
    }
    parts.push({ bone: `flap ${name} ${n}`, mesh: flap });
  });
  return parts;
}

// ---------- The lantern ----------

function lampParts(): Part[] {
  const [iron, glass, flame] = [new PaintMesh(), new PaintMesh(), new PaintMesh()];
  const [cx, , cz] = LAMP;
  // One pane looks straight ahead.
  const ring = (r: number, y: number): Vec3[] => Array.from({ length: 6 }, (_, i): Vec3 => {
    const a = (i + 0.5) * (Math.PI / 3);
    return [cx + Math.sin(a) * r, y, cz + Math.cos(a) * r];
  });
  const tier = (rows: readonly (readonly [r: number, y: number, tone: Rgb])[]): void => rows.slice(0, -1).forEach(([r, y, tone], n) => {
    const [next, high] = [rows[n + 1]![0], rows[n + 1]![1]];
    const [a, b] = [ring(r, y), ring(next, high)];
    const from: Vec3 = [cx, (y + high) / 2 + (next < r && Math.abs(high - y) < 0.004 ? (n === 0 ? 1 : -1) * 0.5 : 0), cz];
    a.forEach((p, i) => sheet(iron, from, p, a[(i + 1) % 6]!, b[(i + 1) % 6]!, b[i]!, look(blend(tone, i % 3 === 0 ? C.ironLight : C.ironDark, 0.22 + 0.1 * (i % 2)), 70)));
  });
  const shut = (r: number, y: number, up: number, tone: Rgb): void => ring(r, y).forEach((p, i, all) => away(iron, [cx, y - up, cz], p, all[(i + 1) % 6]!, [cx, y, cz], look(tone, 71)));
  // Foot, eave, roof, collar, chimney.
  shut(0.12, 2.262, -1, C.ironDark);
  tier([[0.12, 2.262, C.iron], [0.162, 2.268, C.ironLight], [0.162, 2.29, C.iron], [0.13, 2.298, C.rust]]);
  tier([[0.175, 2.568, C.ironDark], [0.218, 2.575, C.iron], [0.222, 2.598, C.ironLight], [0.19, 2.61, C.iron], [0.098, 2.675, C.ironLight], [0.098, 2.69, C.iron], [0.066, 2.695, C.iron], [0.066, 2.718, C.rust]]);
  shut(0.066, 2.718, 1, C.ironDark);
  shut(0.175, 2.568, -1, C.ironDark);
  iron.bar([cx, 2.71, cz], [cx, 2.79, cz], 0.02, look(C.iron, 72), 5);
  const [low, high] = [ring(0.128, 2.296), ring(0.182, 2.57)];
  const inwards = (p: Vec3, by: number): Vec3 => [cx + (p[0] - cx) * by, p[1], cz + (p[2] - cz) * by];
  low.forEach((p, i) => {
    const j = (i + 1) % 6;
    // A bar at every corner, with a rivet above and below.
    iron.bar(p, high[i]!, 0.0115, look(i % 2 ? C.iron : C.ironLight, 73), 4);
    for (const k of [0.05, 0.95]) {
      const at = mix(p, high[i]!, k);
      const out: Vec3 = [(at[0] - cx) * 0.13, 0, (at[2] - cz) * 0.13];
      iron.box(at[0] + out[0], at[1] - 0.011, at[2] + out[2], 0.022, 0.022, 0.022, look(C.rust, 74), "");
    }
    const [a, b, c, d] = [inwards(p, 0.95), inwards(low[j]!, 0.95), inwards(high[j]!, 0.95), inwards(high[i]!, 0.95)];
    const heart = LAMP;
    // Glass that is brightest at its foot, where the flame stands.
    const [e, f] = [mix(a, d, 0.5), mix(b, c, 0.5)];
    sheet(glass, heart, a, b, f, e, look(C.glassHot, 80));
    sheet(glass, heart, e, f, c, d, look(i === 1 ? C.glassLow : C.glass, 81));
    // One pane is cracked across.
    if (i === 5 || i === 2) for (const [s, t, u] of [[0.12, 0.3, 0.55], [0.55, 0.52, 0.86]] as const) {
      const on = (across: number, up: number): Vec3 => plus(mix(mix(a, b, across), mix(d, c, across), up), less(mix(e, f, 0.5), heart), 0.03);
      away(iron, heart, on(s, t), on(s + 0.04, t), on(s + 0.42, u), look(C.ironDark, 75));
    }
    // The flame, painted on the glass from inside.
    const on = (across: number, up: number): Vec3 => plus(mix(mix(a, b, across), mix(d, c, across), up), less(mix(e, f, 0.5), heart), 0.035);
    const shape = [on(0.5, 0.02), on(0.76, 0.14), on(0.72, 0.4), on(0.52, 0.86), on(0.36, 0.52), on(0.22, 0.2)];
    shape.forEach((q, n) => away(flame, heart, q, shape[(n + 1) % 6]!, on(0.5, 0.26), look(n === 1 || n === 2 ? C.amber : C.amberHot, 82)));
  });
  return [{ bone: "lamp", mesh: iron }, { bone: "lamp", lit: "threat", mesh: glass }, { bone: "flame", lit: "weak", mesh: flame }];
}

export const parts = (): Part[] => [...bodyParts(), ...headParts(), ...lampParts()];
