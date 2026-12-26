import { blend, hex, type Look, PaintMesh, type Rgb, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Bone, facet, loft, type Part } from "./rig";

/**
 * The Intruder's body, in centimetres as in `docs/arena/reference/views/intruder/parts.json`: a hooded cloth figure
 * without legs. Bones are in metres, like everything outside this file.
 */

const C = {
  cloth: hex("#46306c"), light: hex("#8d74ba"), dark: hex("#261a40"), slate: hex("#56608c"), plum: hex("#553264"), lining: hex("#1d1530"),
  hollow: hex("#0e0a18"), edge: hex("#2a1420"),
  ember: hex("#ff2408"), emberCore: hex("#ff5a20"), amber: hex("#ff9420"), amberCore: hex("#ffd98a"), amberDeep: hex("#e06a10"),
} as const;

const m = ([x, y, z]: Vec3): Vec3 => [x / 100, y / 100, z / 100];
const pick = (a: number, b: number): number => {
  const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return v - Math.floor(v);
};
/** Cloth of many violets: `lift` -1..1 leans towards the dark or the light ones, and each facet strays a little. */
const cloth = (a: number, b: number, lift = 0): Look => {
  const r = pick(a, b);
  const base: Rgb = r < 0.1 ? blend(C.cloth, C.slate, 0.7) : r < 0.18 ? blend(C.cloth, C.plum, 0.7) : C.cloth;
  const k = Math.max(-1, Math.min(1, lift + (pick(b + 7, a) - 0.5) * 0.55));
  return { color: blend(base, k > 0 ? C.light : C.dark, Math.abs(k)) };
};

/** Like `loft`, open at both ends, but its panes are cut along either way by turns and the two halves catch light apart. */
function planes(mesh: PaintMesh, rings: readonly (readonly Vec3[])[], look: (ring: number, side: number, half: 0 | 1) => Look): void {
  for (let r = 0; r < rings.length - 1; r++) {
    const [low, high] = [rings[r]!, rings[r + 1]!];
    for (let i = 0; i < low.length; i++) {
      const j = (i + 1) % low.length;
      const [a, b, c, d] = [low[i]!, low[j]!, high[j]!, high[i]!];
      if ((r + i) % 2) {
        facet(mesh, a, b, d, look(r, i, 0));
        facet(mesh, b, c, d, look(r, i, 1));
      } else {
        facet(mesh, a, b, c, look(r, i, 0));
        facet(mesh, a, c, d, look(r, i, 1));
      }
    }
  }
}

// ---------- Bones ----------

/** Where the five cloth points hang, as turns about the upright axis from straight ahead, and how low each tip ends. */
export const POINTS = [
  { a: 0, tip: 10 }, { a: (Math.PI * 2) / 5, tip: 18.5 }, { a: (Math.PI * 4) / 5, tip: 13 }, { a: (Math.PI * 6) / 5, tip: 11 }, { a: (Math.PI * 8) / 5, tip: 17 },
] as const;
const HEM = { wide: 30.6, front: 25.2, back: 25.6 };
const hemAt = (a: number, y: number, r = 1): Vec3 => [Math.sin(a) * HEM.wide * r, y, Math.cos(a) * (Math.cos(a) > 0 ? HEM.front : HEM.back) * r];
/** The tip of each point, in metres. */
export const TIPS: readonly Vec3[] = POINTS.map(({ a, tip }, i) => m(hemAt(a - (i === 0 ? 0.13 : 0.03), tip, 0.93)));

const SIDES = [["L", 1], ["R", -1]] as const;
/** The left hand's fingers from the back to the front, then the thumb: root, knuckle, tip. */
const FINGERS: readonly (readonly [Vec3, Vec3, Vec3])[] = [
  [[39, 89.5, -0.2], [37, 81.4, -1.6], [33.6, 73.6, -2]],
  [[39.2, 89, 3.8], [37.2, 80.8, 4], [32.8, 73.2, 4]],
  [[38.8, 89.5, 7.6], [36.4, 82, 9.2], [31.2, 77.6, 9.8]],
  [[34.6, 97, 6], [30.2, 90.6, 8.6], [29.4, 83.6, 8.4]],
];
export const ARM = { shoulder: [0.205, 1.645, -0.045], elbow: [0.31, 1.305, -0.072], wrist: [0.373, 1.014, 0.012] } as const satisfies Record<string, Vec3>;
const flip = ([x, y, z]: Vec3, s: number): Vec3 => [x * s, y, z];

export const BONES: readonly Bone[] = [
  { name: "body", at: [0, 1.16, 0] },
  { name: "chest", parent: "body", at: [0, 1.28, -0.01] },
  { name: "head", parent: "chest", at: [0, 1.73, -0.02] },
  { name: "crack", parent: "chest", at: [0, 1.45, 0.14] },
  ...SIDES.flatMap(([n, s]): Bone[] => [
    { name: `arm${n}`, parent: "chest", at: flip(ARM.shoulder, s) },
    { name: `fore${n}`, parent: `arm${n}`, at: flip(ARM.elbow, s) },
    { name: `hand${n}`, parent: `fore${n}`, at: flip(ARM.wrist, s) },
    ...FINGERS.map(([root], i): Bone => ({ name: `finger${n}${i}`, parent: `hand${n}`, at: flip(m(root), s) })),
  ]),
  // The robe is a chain of three, and each point of the hem two more.
  { name: "robe1", parent: "body", at: [0, 1.16, 0] },
  { name: "robe2", parent: "robe1", at: [0, 0.9, 0] },
  { name: "robe3", parent: "robe2", at: [0, 0.66, 0] },
  ...POINTS.flatMap(({ a }, i): Bone[] => [
    { name: `hem${i}`, parent: "robe3", at: m(hemAt(a, 47, 0.95)) },
    { name: `tail${i}`, parent: `hem${i}`, at: m(hemAt(a, 28, 0.93)) },
  ]),
];

// ---------- Body ----------

/** A ring with a flat breast: `w` to each side, `f` ahead, `b` behind. */
type Row = readonly [y: number, wide: number, front: number, back: number];
const torso = ([y, w, f, b]: Row): Vec3[] => {
  const half: readonly (readonly [number, number])[] = [[0.42, 1], [0.86, 0.56], [1, -0.05], [0.82, -0.66], [0.4, -1]];
  const at = ([x, z]: readonly [number, number]): Vec3 => m([x * w, y, z > 0 ? z * f : z * b]);
  return [...half.map(at), ...[...half].reverse().map(([x, z]) => at([-x, z]))];
};
const CHEST = [[116, 14.6, 13.2, 10.2], [124, 14.4, 13.4, 10.3], [131, 13.9, 13.3, 10.6], [141, 15.4, 14.3, 11.6], [152, 18, 14.6, 12.8], [161, 20.5, 13.4, 13.4], [168, 19, 10.4, 12.2], [173.8, 11.4, 3, 9.6], [177, 6, 1, 6]] as const satisfies readonly Row[];

/** How far forward the breast is at a height. */
const breast = (y: number): number => {
  const i = Math.max(0, CHEST.findIndex((row) => row[0] > y) - 1);
  const [a, b] = [CHEST[i]!, CHEST[i + 1]!];
  return a[2] + ((b[2] - a[2]) * (y - a[0])) / (b[0] - a[0]);
};

function trunk(): Part {
  const mesh = new PaintMesh();
  planes(mesh, CHEST.map(torso), (r, i, h) => {
    const ahead = i === 9 || i === 0 || i === 8;
    // In the hood's shade below the chin; black would look like a hole in the breast.
    if (r >= 6 && i === 9) return { color: blend(C.dark, C.cloth, 0.35) };
    // The yoke over the shoulders is lightest, the sides fall away.
    return cloth(r * 2 + h, i + 20, (r >= 5 ? 0.5 : r === 4 ? 0.15 : -0.25) + (ahead ? 0.1 : -0.1) + (h ? 0.18 : -0.12));
  });
  return { bone: "body", mesh, bend: ([, y]) => ({ bone: "chest", share: Math.max(0, Math.min(1, (y - 1.18) / 0.2)) }) };
}

/** Between breast and hood, so that a bowed head does not come off. */
function neck(): Part {
  const mesh = new PaintMesh();
  loft(mesh, [oval([0, 169, -3], 10, 8.4, 8), oval([0, 175.5, -2.6], 9, 7.8, 8), oval([0, 183, -1.5], 7.4, 6.2, 8)], (r, i) => ({ color: blend(C.dark, C.cloth, r ? 0 : 0.25 + (i % 2) * 0.2) }), "none");
  return { bone: "chest", mesh, bend: ([, y]) => ({ bone: "head", share: Math.max(0, Math.min(1, (y - 1.7) / 0.1)) }) };
}

/** A fold wrapped round the waist, higher on its own left. */
function sash(): Part {
  const mesh = new PaintMesh();
  const band = (up: number, out: number): Vec3[] =>
    torso([0, 15 + out, 13.6 + out, 9.6 + out]).map(([x, , z]) => [x, (122.5 + up) / 100 + x * (0.42 - up * 0.022) + Math.max(0, z) * 0.06, z]);
  // Two folds, one over the other, that part towards its right hip.
  planes(mesh, [band(-13, 1.2), band(-9.5, 2.4), band(-5.2, 0.6)], (r, i, h) => cloth(r * 2 + h + 40, i, r ? 0.45 : -0.5));
  planes(mesh, [band(-6.5, 0), band(-3.4, 1.7), band(1.2, 1.2), band(4.6, -1.4)], (r, i, h) => cloth(r * 2 + h + 48, i, r === 2 ? 0.65 : r === 1 ? 0.05 + h * 0.25 : -0.7));
  return { bone: "body", mesh };
}

// ---------- Hood ----------

/** Half a loop round the face, from the peak down its own left side to the chin; the other half mirrors it. */
const loop = (peak: Vec3, side: readonly Vec3[], chin: Vec3): Vec3[] =>
  [peak, ...side.map((p) => flip(p, -1)), chin, ...[...side].reverse()].map(m);
const all = (p: Vec3): Vec3[] => Array.from({ length: 10 }, () => m(p));

function hood(): Part[] {
  const mesh = new PaintMesh();
  const [rings, dark] = [
    [
      all([0, 191.4, -6.1]),
      loop([0, 199.8, -9], [[4.6, 198.2, -7.4], [6.8, 190.6, -5.4], [9.8, 178.2, -11.4], [8.4, 173.6, -10.2]], [0, 173.4, -10.8]),
      loop([0, 205, -1.7], [[6.2, 201.4, -1.2], [10, 191, 0.6], [13.4, 179, -2], [11, 174, -2]], [0, 171, -4]),
      loop([0, 204.8, 8.3], [[7.3, 200.6, 8.2], [11, 189.6, 7.4], [14.2, 177.6, 6], [11.6, 173.8, 6.4]], [0, 167.4, 9]),
      loop([0, 197.8, 21.4], [[6.7, 195.4, 19.6], [9.6, 186, 16.8], [12, 176.6, 15.4], [10.2, 173, 15]], [0, 165.4, 14.2]),
      loop([0, 195.8, 20.4], [[5.4, 193.8, 18.8], [8.2, 185.4, 15.8], [10.2, 177, 14.6], [8.6, 174.4, 14.3]], [0, 168, 13.8]),
    ],
    [
      loop([0, 195.8, 20.4], [[5.4, 193.8, 18.8], [8.2, 185.4, 15.8], [10.2, 177, 14.6], [8.6, 174.4, 14.3]], [0, 168, 13.8]),
      loop([0, 196, 8], [[5.6, 194, 7.6], [8.4, 185.4, 6.4], [10, 177.4, 6], [8.2, 175, 6.4]], [0, 170, 8]),
      all([0, 185, 4]),
    ],
  ] as const;
  planes(mesh, rings, (r, i, h) => {
    const top = i < 2 || i > 7;
    return cloth(r * 2 + h + 60, i, r === 4 ? 0.9 : (r === 3 ? 0.2 : r === 2 ? -0.05 : -0.25) + (top ? 0.3 : 0) + (h ? 0.2 : -0.15) - (i === 3 || i === 4 || i === 5 ? 0.35 : 0));
  });
  const hollow = new PaintMesh();
  loft(hollow, dark, { color: C.hollow }, "none");
  const eyes = new PaintMesh();
  for (const s of [1, -1]) {
    const at = (x: number, y: number, z = 0): Vec3 => m([s * (3.9 + x), 187.6 + y, 11.4 + z]);
    // Slanting towards the nose, with a hot middle.
    const rim = [at(-2, -0.9), at(-0.3, -1.3), at(2.1, 0.5), at(1.2, 1.4), at(-1, 0.6)];
    rim.forEach((p, i) => {
      const q = rim[(i + 1) % rim.length]!;
      const [a, b] = s > 0 ? [p, q] : [q, p];
      facet(eyes, a, b, at(0, 0, 0.7), { color: i === 1 || i === 3 ? C.emberCore : C.ember });
    });
  }
  return [{ bone: "head", mesh }, { bone: "head", mesh: hollow }, { bone: "head", lit: "threat", mesh: eyes }];
}

// ---------- Crack ----------

type Flat = readonly (readonly [x: number, y: number])[];
/** Half as wide as on the sheet, its middle at 145, and proud of the cloth, because the player aims at it. */
const HEART: Flat = [[4.6, 1.6], [3.2, 6.2], [0.6, 5.4], [-1.6, 8.4], [-3, 4.6], [-5.6, 3.8], [-4.2, 0.4], [-5.4, -3.4], [-2.4, -4.8], [-0.8, -8.2], [1.4, -5.2], [4, -5.6], [3.2, -1.4]];
/** Splinters broken off round it, and veins that run out: in any order round. */
const CHIPS: readonly Flat[] = [
  [[7.4, 4.6], [6.6, 7.8], [4.2, 7.4], [4.9, 4.2]], [[-6.2, 5.2], [-4, 6.2], [-4.6, 8.6], [-7.2, 7.6]], [[7, -1.4], [5, 0], [4.6, -3.4]], [[-6.6, -4.4], [-4.6, -5.6], [-5, -8.2]],
  [[5.6, 8.6], [6.6, 8.6], [6.6, 12.6]], [[-3.2, 9.4], [-2.2, 9.6], [-4.4, 13.4]], [[-0.4, -9], [0.4, -9], [1.8, -13], [0.2, -17]], [[4.6, -6.6], [5.4, -5.8], [8.6, -8.8]], [[-6.4, 1.2], [-6.2, 0], [-9, -0.6]],
];

function crack(): Part[] {
  const at = (x: number, y: number, out: number): Vec3 => m([x, 145 + y, breast(145 + y) + out]);
  const [edge, light] = [new PaintMesh(), new PaintMesh()];
  const middle = (flat: Flat): [number, number] => [flat.reduce((sum, p) => sum + p[0], 0) / flat.length, flat.reduce((sum, p) => sum + p[1], 0) / flat.length];
  const ahead = (flat: Flat): Flat => (flat.reduce((sum, [x, y], i) => sum + x * flat[(i + 1) % flat.length]![1] - y * flat[(i + 1) % flat.length]![0], 0) > 0 ? flat : [...flat].reverse());
  const plate = (flat: Flat, by: number): void => {
    const [cx, cy] = middle(flat);
    const grown = flat.map(([x, y]): [number, number] => {
      const far = Math.hypot(x - cx, y - cy) || 1;
      return [x + ((x - cx) / far) * by, y + ((y - cy) / far) * by];
    });
    loft(edge, [grown.map(([x, y]) => at(x, y, -0.6)), grown.map(([x, y]) => at(x, y, 0.8))], { color: C.edge }, "last");
  };
  plate(HEART, 1);
  HEART.forEach((p, i) => {
    const q = HEART[(i + 1) % HEART.length]!;
    const [a, b, c, d] = [at(p[0], p[1], 1), at(q[0], q[1], 1), at(q[0] * 0.5, q[1] * 0.5, 2.6), at(p[0] * 0.5, p[1] * 0.5, 2.6)];
    facet(light, a, b, c, { color: i % 3 === 0 ? C.amberDeep : C.amber });
    facet(light, a, c, d, { color: i % 4 === 1 ? blend(C.amber, C.amberCore, 0.4) : C.amber });
    facet(light, d, c, at(0, 0, 3.2), { color: i % 2 ? C.amberCore : blend(C.amber, C.amberCore, 0.6) });
  });
  CHIPS.map(ahead).forEach((flat, n) => {
    plate(flat, 0.7);
    const [cx, cy] = middle(flat);
    flat.forEach((p, i) => {
      const q = flat[(i + 1) % flat.length]!;
      facet(light, at(p[0], p[1], 1), at(q[0], q[1], 1), at(cx, cy, 1.5), { color: (i + n) % 2 ? C.amberDeep : C.amber });
    });
  });
  return [{ bone: "crack", mesh: edge }, { bone: "crack", lit: "weak", mesh: light }];
}

// ---------- Arms ----------

const oval = ([x, y, z]: Vec3, wide: number, deep: number, sides: number, turn = 0): Vec3[] =>
  Array.from({ length: sides }, (_, i) => {
    const a = turn + (i / sides) * Math.PI * 2;
    return m([x + Math.sin(a) * wide, y, z + Math.cos(a) * deep]);
  });

/** The same piece for the other side. */
function mirrored(piece: PaintMesh): PaintMesh {
  const out = new PaintMesh();
  const { data } = piece;
  for (let i = 0; i < data.length; i += 42) {
    const p = [0, 28, 14].map((k): Vec3 => [-data[i + k]!, data[i + k + 1]!, data[i + k + 2]!]);
    facet(out, p[0]!, p[1]!, p[2]!, { color: [data[i + 6]!, data[i + 7]!, data[i + 8]!] });
  }
  return out;
}

function arms(): Part[] {
  const turn = Math.PI / 6;
  const elbow = oval([30.8, 129.5, -7.2], 6.3, 6, 6, turn);
  const upper = new PaintMesh();
  planes(upper, [
    elbow, oval([27.4, 139, -9.2], 5.2, 5.2, 6, turn), oval([23.4, 150, -8.6], 5.4, 6.8, 6, turn), oval([20.8, 160, -6], 6.8, 8.6, 6, turn),
    oval([19.6, 167.6, -4.6], 7.4, 8, 6, turn), oval([14.4, 173, -4], 4.4, 5, 6, turn), oval([13, 171, -4], 0, 0, 6, turn),
  ], (r, i, h) => cloth(r * 2 + h + 80, i, (r > 2 ? 0.4 : 0) + (h ? 0.3 : -0.3)));
  const lower = new PaintMesh();
  const wrist = oval([37.3, 101.4, 1.2], 3, 3.9, 6, turn);
  planes(lower, [wrist, oval([34.4, 114, -3.6], 4.3, 5, 6, turn), oval([32, 123.5, -6.6], 5.9, 6, 6, turn), elbow], (r, i, h) => cloth(r * 2 + h + 90, i, (i % 2 ? 0.35 : -0.25) + (h ? 0.2 : -0.1)));
  const hand = new PaintMesh();
  loft(hand, [
    oval([39, 87.6, 3.8], 2.4, 5.2, 6, turn), oval([38, 95, 3], 3.7, 5, 6, turn), wrist,
  ], (r, i) => cloth(r + 100, i, i % 2 ? 0.6 : 0), "both");
  const fingers = FINGERS.map(([root, knuckle, tip], i) => {
    const mesh = new PaintMesh();
    const thick = i === 3 ? 2.1 : 1.9;
    loft(mesh, [oval(tip, 0, 0, 4), oval(knuckle, thick * 0.85, thick * 0.85, 4), oval(root, thick, thick, 4)], (r, k) => (r === 0 ? { color: blend(C.lining, C.dark, k / 4) } : cloth(i + 110, k, 0.2)), "last");
    return mesh;
  });
  const near = (from: number, to: number) => (y: number): number => Math.max(0, Math.min(1, (y - from) / (to - from)));
  return SIDES.flatMap(([n, s]): Part[] => {
    const own = (mesh: PaintMesh): PaintMesh => (s > 0 ? mesh : mirrored(mesh));
    return [
      { bone: `arm${n}`, mesh: own(upper), bend: ([, y]) => ({ bone: `fore${n}`, share: 0.5 * (1 - near(1.295, 1.39)(y)) }) },
      { bone: `fore${n}`, mesh: own(lower), bend: ([, y]) => ({ bone: `arm${n}`, share: 0.5 * near(1.235, 1.295)(y) }) },
      { bone: `hand${n}`, mesh: own(hand), bend: ([, y]) => ({ bone: `fore${n}`, share: y > 1.01 ? 1 : 0 }) },
      ...fingers.map((mesh, i): Part => ({ bone: `finger${n}${i}`, mesh: own(mesh) })),
    ];
  });
}

// ---------- Robe ----------

const FOLDS = 20;
/** Down the robe: height, half width, ahead and behind; then the bones, and the height at which each has it whole. */
const ROBE = [
  [122, 14.4, 13.2, 10.2], [112, 16.6, 14.4, 11.6], [103, 18.2, 15.6, 13], [90, 20.6, 17.4, 15.2], [78, 23, 18.6, 17.4], [67, 25.6, 20, 19.4], [56, 28, 22, 22],
] as const satisfies readonly Row[];
const CHAIN = [["body", 1.22], ["robe1", 1.03], ["robe2", 0.78], ["robe3", 0.56]] as const;

/** Pleats that stand out by turns and wind round the body on their way down. */
const pleats = ([y, w, f, b]: Row, inset = 0): Vec3[] =>
  Array.from({ length: FOLDS }, (_, i) => {
    const a = (i / FOLDS) * Math.PI * 2 + ((y - 56) / 66) * 1.25;
    const k = (i % 2 ? 0.93 : 1.035) - inset / w;
    return m([Math.sin(a) * w * k, y, Math.cos(a) * (Math.cos(a) > 0 ? f : b) * k]);
  });
/** The torn edge: low at a point, high between two. The points hang well below it, or they would be lost in the paint. */
const hem = (inset = 0): Vec3[] =>
  Array.from({ length: FOLDS }, (_, i) => {
    const a = (i / FOLDS) * Math.PI * 2;
    const y = [34, 42, 50.5, 41][i % 4]!;
    return m(hemAt(a, y, (i % 4 === 2 ? 0.93 : 1) - inset / 28));
  });

function robe(): Part[] {
  const out: Part[] = [];
  // A pleat keeps its colour all the way down; every third one is worn light.
  const shade = (r: number, i: number, h = 0): Look => cloth(i + 130, (r >> 1) + h * 0.5, (i % 2 ? (i % 3 ? 0.2 : 0.65) : -0.6) - r * 0.05);
  const rings = ROBE.map((row) => pleats(row));
  // Each stretch between two bones of the chain is a part, so that no corner needs more than two bones.
  for (let k = 0; k < 3; k++) {
    const [[bone, high], [next, low]] = [CHAIN[k]!, CHAIN[k + 1]!];
    const mesh = new PaintMesh();
    const own = rings.slice(k * 2, k * 2 + 3).reverse();
    planes(mesh, own, (r, i, h) => shade(k * 2 + 1 - r, i, h));
    out.push({ bone, mesh, bend: ([, y]) => ({ bone: next, share: Math.max(0, Math.min(1, (high - y) / (high - low))) }) });
  }
  const [top, edge] = [rings[6]!, hem()];
  const [inTop, inEdge] = [pleats([56, 28, 22, 22], 2), hem(1.6)];
  POINTS.forEach(({ a, tip }, n) => {
    const mesh = new PaintMesh();
    const strip = (low: readonly Vec3[], high: readonly Vec3[], look: (i: number) => Look): void => {
      for (let i = n * 4 - 2; i < n * 4 + 2; i++) {
        const [p, q] = [(i + FOLDS) % FOLDS, (i + 1 + FOLDS) % FOLDS];
        facet(mesh, low[p]!, low[q]!, high[q]!, look(p));
        facet(mesh, low[p]!, high[q]!, high[p]!, look(p));
      }
    };
    strip(edge, top, (i) => shade(6, i));
    strip(inTop, inEdge, () => ({ color: C.lining }));
    strip(inEdge, edge, () => ({ color: C.dark }));
    strip(Array.from({ length: FOLDS }, () => m([0, 60, 0])), inTop, () => ({ color: C.lining }));
    const side = (k: number): string => `hem${(n + k + 5) % 5}`;
    out.push({
      bone: `hem${n}`, mesh,
      bend: ([x, y, z]) => {
        if (y > 0.5) return { bone: "robe3", share: 1 };
        const off = Math.atan2(x / HEM.wide, z / (z > 0 ? HEM.front : HEM.back)) - a;
        const round = Math.atan2(Math.sin(off), Math.cos(off));
        return { bone: side(Math.sign(round) || 1), share: Math.abs(round) > 0.5 ? 0.5 : 0 };
      },
    });
    // The point itself: a flat, crooked, tapering tongue.
    const tongue = new PaintMesh();
    const sway = n % 2 ? 1 : -1;
    const cut = (y: number, r: number, wide: number, thick: number, aside: number): Vec3[] => {
      const [x, , z] = hemAt(a, y, r);
      const [along, out_]: [Vec3, Vec3] = [[Math.cos(a), 0, -Math.sin(a)], [Math.sin(a), 0, Math.cos(a)]];
      return ([[thick, 0], [0, wide], [-thick, 0], [0, -wide]] as const).map(([o, l]) => m([x + out_[0] * o + along[0] * (l + aside), y, z + out_[2] * o + along[2] * (l + aside)]));
    };
    const end = TIPS[n]!;
    loft(tongue, [
      Array.from({ length: 4 }, () => end), cut(tip + (29 - tip) * 0.45, 0.99, 1.7, 1.4, 2.2 * sway), cut(29, 0.93, 3.4, 2, -1.7 * sway), cut(38, 0.87, 5.4, 1.8, 0.5 * sway), cut(47, 0.82, 6.5, 1.6, 0),
    ], (r, i) => cloth(r + 150 + n * 5, i, i === 0 ? 0.2 : i === 3 ? -0.25 : -0.6), "last");
    out.push({ bone: `hem${n}`, mesh: tongue, bend: ([, y]) => ({ bone: `tail${n}`, share: Math.max(0, Math.min(1, (0.37 - y) / 0.14)) }) });
  });
  return out;
}

export const shape = (): Part[] => [trunk(), neck(), sash(), ...hood(), ...crack(), ...arms(), ...robe()];
