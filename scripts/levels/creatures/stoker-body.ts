import { Matrix4 } from "three";
import { blend, hex, PaintMesh, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import type { Bone, Part } from "../../arena/creatures/rig";
import { sideDraft, stump, VALVE_JOINT } from "./stoker-valve";
import { beam, block, type Coat, facing, hull, iron, lump, type Marks, mid, moved, plain, plate, plus, rim, rings, rivet, rivets, rod, shine, tube, wear } from "./stoker-forge";

/** The Stoker's body: numbers from `docs/campaign/reference/views/nightmare-stoker/parts.json`, in metres. */

export const J = {
  hips: [0, 0.98, 0], belly: [0, 1, 0], chest: [0, 2.08, 0], head: [0, 2.44, 0.14], stack: [0, 2.93, -0.06], box: [0, 2.46, -0.6], door: [0.42, 1.495, 0.86],
  armL: [0.92, 2.42, 0], foreL: [1.2, 1.655, 0], handL: [1.32, 0.78, 0], cylL: [1.1, 2.33, 0], rodL: [1.325, 1.83, 0],
  armR: [-0.92, 2.42, 0], foreR: [-1.17, 1.65, -0.1], handR: [-1.41, 1.635, 0.8], cylR: [-1.09, 2.33, 0], rodR: [-1.31, 1.83, -0.1],
  plateL: [0.8, 2.5, 0], plateR: [-0.8, 2.5, 0],
  thighL: [0.42, 1.05, -0.02], shinL: [0.5, 0.58, 0.1], footL: [0.52, 0.17, -0.02],
  thighR: [-0.42, 1.05, -0.02], shinR: [-0.5, 0.58, 0.1], footR: [-0.52, 0.17, -0.02],
  valveL: [0.81, 1.87, -0.06], valveR: [-0.81, 1.87, -0.06],
} as const satisfies Record<string, Vec3>;
/** Where a shaft goes through the left fist, and how far the blade's edge lies below the right one. */
export const GRIP: Vec3 = [1.28, 0.53, 0];
export const BLADE = 1.635;
/** How far the door is open as it is modelled. */
export const OPEN = (118 / 180) * Math.PI;
/** The light behind the slits in the door, which goes out when the door is wide open. */
const SLITS = 0.916;
export const GLEAM: Vec3 = [J.door[0] - Math.cos(OPEN) * J.door[0] + Math.sin(OPEN) * (SLITS - J.door[2]), 1.495, J.door[2] + Math.sin(OPEN) * J.door[0] + Math.cos(OPEN) * (SLITS - J.door[2])];
/** Where the coals lie in the box that he throws, and the toe and heel he rolls over. */
export const COALS: readonly Vec3[] = [[-0.27, 2.97, -0.4], [0.05, 3.03, -0.36], [0.3, 2.97, -0.44], [-0.13, 3.03, -0.62], [0.18, 3.02, -0.66]];
export const [TOE, HEEL] = [0.44, -0.3];
/** Cracks are modelled this small, behind the firebox where nobody sees them, and grow when they open. */
export const HEAT = { low: [0, 1.5, -0.35], high: [0, 2.2, -0.3], small: 1 / 20 } as const;
/** Flames: their feet on the grate. */
const FLAMES: readonly (readonly [x: number, z: number, high: number, wide: number])[] = [[-0.19, 0.42, 0.34, 0.1], [0.03, 0.36, 0.5, 0.14], [0.21, 0.42, 0.3, 0.09], [-0.09, 0.14, 0.42, 0.16], [0.14, 0.12, 0.46, 0.15]];

export const BONES: readonly Bone[] = [
  { name: "hips", at: J.hips }, { name: "belly", parent: "hips", at: J.belly }, { name: "chest", parent: "belly", at: J.chest },
  { name: "head", parent: "chest", at: J.head }, { name: "stack", parent: "chest", at: J.stack }, { name: "box", parent: "chest", at: J.box }, { name: "door", parent: "belly", at: J.door }, { name: "gleam", parent: "door", at: GLEAM },
  // Cracks that open as it wears out.
  ...["heat1", "heat2"].flatMap((name): Bone[] => [{ name, parent: "belly", at: HEAT.low }, { name: `${name}up`, parent: "chest", at: HEAT.high }]),
  ...FLAMES.map(([x, z], i): Bone => ({ name: `flame${i}`, parent: "belly", at: [x, 1.2, z] })),
  ...(["L", "R"] as const).flatMap((s): Bone[] => [
    { name: `plate${s}`, parent: "chest", at: J[`plate${s}`] }, { name: `arm${s}`, parent: "chest", at: J[`arm${s}`] }, { name: `fore${s}`, parent: `arm${s}`, at: J[`fore${s}`] },
    { name: `hand${s}`, parent: `fore${s}`, at: J[`hand${s}`] }, { name: `cyl${s}`, parent: `arm${s}`, at: J[`cyl${s}`] }, { name: `rod${s}`, parent: `fore${s}`, at: J[`rod${s}`] },
    { name: `thigh${s}`, parent: "hips", at: J[`thigh${s}`] }, { name: `shin${s}`, parent: `thigh${s}`, at: J[`shin${s}`] }, { name: `foot${s}`, parent: `shin${s}`, at: J[`foot${s}`] },
    { name: `valve${s}`, parent: "belly", at: J[`valve${s}`] },
  ]),
  // What breaks off goes by the name that the rules give it.
  ...([["valve-left", 1], ["valve-right", -1]] as const).map(([piece, way]): Bone => ({ name: `piece-${piece}`, parent: "belly", at: [way * VALVE_JOINT[0], VALVE_JOINT[1], VALVE_JOINT[2]] })),
  { name: "shovel", parent: "handR", at: J.handR },
  ...COALS.map((at, i): Bone => ({ name: `coal${i}`, at })),
];

// ---------- The boiler ----------

const SIDES = 16;
const HALF = Math.PI / SIDES;
/** A ring around the upright axis with a flat side in front. */
const drum = (y: number, r: number, z = 0, sides = SIDES): Vec3[] => Array.from({ length: sides }, (_, i): Vec3 => {
  const a = Math.PI / sides + (i / sides) * Math.PI * 2;
  return [Math.sin(a) * r, y, z + Math.cos(a) * r];
});
/** How far out the front of the boiler is, so far beside its middle. */
function skinAt(x: number, r = 0.74): number {
  const i = Math.floor((Math.asin(Math.min(0.999, Math.abs(x) / r)) + HALF) / (2 * HALF));
  const [a, b] = [(i * 2 - 1) * HALF, (i * 2 + 1) * HALF];
  const [ax, az, bx, bz] = [Math.sin(a) * r, Math.cos(a) * r, Math.sin(b) * r, Math.cos(b) * r];
  return az + ((bz - az) * (Math.abs(x) - ax)) / (bx - ax || 1);
}
const HOLE = { y: 1.495, r: 0.35, out: 0.463 } as const;

function boiler(mesh: PaintMesh): void {
  const coat = iron({ light: 0, seed: 1 });
  const seam = rim(2);
  const levels = [0.97, 1.2, 1.495, 1.8, 2.1];
  const all = levels.map((y) => drum(y, 0.74));
  // Five plates in front make room for the firebox.
  for (let r = 0; r < all.length - 1; r++) for (let i = 2; i < SIDES - 3; i++) plate(mesh, [all[r]![i]!, all[r]![i + 1]!, all[r + 1]![i + 1]!, all[r + 1]![i]!], coat);
  // Between the bands: rust comes down from the upper one, up from the lower one and out from under the straps.
  const strapped = [2, 5, 7, 8, 10, 13];
  const [foot, brow] = [drum(1.055, 0.74), drum(2.02, 0.74)];
  for (let i = 2; i < SIDES - 3; i++) {
    const [left, right] = [strapped.includes(i), strapped.includes(i + 1)];
    wear(mesh, [foot[i]!, foot[i + 1]!, brow[i + 1]!, brow[i]!], { rust: [0.8, right ? 0.45 : 0, 0.75, left ? 0.45 : 0], deep: 0.23, sheen: 2, scratches: 1, blots: 1, seed: i });
  }
  const edge = Math.sin(5 * HALF) * 0.74;
  for (const [a, b] of [[0.47, edge], [-edge, -0.47]] as const) {
    wear(mesh, [[a, 1.055, skinAt(a)], [b, 1.055, skinAt(b)], [b, 2.02, skinAt(b)], [a, 2.02, skinAt(a)]], { rust: [0.8, a > 0 ? 0.5 : 0, 0.8, a > 0 ? 0 : 0.5], deep: 0.2, sheen: 1, seed: a > 0 ? 31 : 32 });
  }
  const xs = [1, 3, 5].map((n) => Math.sin(n * HALF) * 0.74);
  const [low, high] = [levels[0]!, levels.at(-1)!];
  const around: [number, number][] = [
    ...levels.slice(2).map((y): [number, number] => [edge, y]), [xs[1]!, high], [xs[0]!, high], [-xs[0]!, high], [-xs[1]!, high],
    ...[...levels].reverse().map((y): [number, number] => [-edge, y]), [-xs[1]!, low], [-xs[0]!, low], [xs[0]!, low], [xs[1]!, low], ...levels.slice(0, 2).map((y): [number, number] => [edge, y]),
  ];
  const inner = around.map(([x, y]): Vec3 => {
    const k = 0.4 / Math.hypot(x, y - HOLE.y);
    return [x * k, HOLE.y + (y - HOLE.y) * k, skinAt(x * k)];
  });
  around.forEach(([x, y], i) => {
    const j = (i + 1) % around.length;
    const [nx, ny] = around[j]!;
    plate(mesh, [inner[i]!, [x, y, skinAt(x)], [nx, ny, skinAt(nx)], inner[j]!], coat);
  });
  for (const [y, r] of [[0.97, 0.765], [2.02, 0.76]] as const) hull(mesh, [drum(y, 0.735), drum(y, r), drum(y + 0.085, r), drum(y + 0.085, 0.735)], seam, "none");
  for (let i = 0; i < SIDES; i++) {
    const a = (i / SIDES) * Math.PI * 2;
    const out: Vec3 = [Math.sin(a), 0, Math.cos(a)];
    for (const y of [1.012, 2.062]) rivet(mesh, [out[0] * 0.752, y, out[2] * 0.752], out);
  }
  // Straps down its sides and back.
  for (const i of [2, 5, 7, 8, 10, 13]) {
    const a = (i / SIDES) * Math.PI * 2 + HALF;
    const at = (y: number, r: number, da: number): Vec3 => [Math.sin(a + da) * r, y, Math.cos(a + da) * r];
    plate(mesh, [at(1.05, 0.752, -0.055), at(1.05, 0.752, 0.055), at(2.02, 0.752, 0.055), at(2.02, 0.752, -0.055)], seam);
    rivets(mesh, at(1.14, 0.755, 0), at(1.93, 0.755, 0), 6, at(0, 1, 0), 0.02);
  }
  // Old wounds: dark cuts with rusty lips, each on one flat side.
  for (const [i, x, y, long, tilt] of [[4, 0.02, 1.7, 0.22, 0.5], [3, -0.02, 1.32, 0.17, -0.4], [7, 0.03, 1.45, 0.26, 0.6], [9, -0.02, 1.72, 0.2, -0.5], [12, 0, 1.4, 0.24, 0.4]] as const) {
    const a = (i / SIDES) * Math.PI * 2;
    const flat = 0.74 * Math.cos(HALF);
    const [dx, dy] = [Math.sin(tilt) * long * 0.5, Math.cos(tilt) * long * 0.5];
    const at = (s: number, t: number, lift: number): Vec3 => [Math.sin(a) * (flat + lift) + Math.cos(a) * (x + s), y + t, Math.cos(a) * (flat + lift) - Math.sin(a) * (x + s)];
    for (const [w, k, lift, color] of [[0.034, 1.15, 0.01, "#6a3319"], [0.014, 0.95, 0.014, "#0b0a0c"]] as const) {
      plate(mesh, [at(-dx * k, -dy * k, lift), at(w + dx * 0.2, 0, lift), at(dx * k, dy * k, lift), at(-w + dx * 0.2, 0.02, lift)], plain(color));
    }
  }
  // A lid, for when it bends so far back that one could look in.
  plate(mesh, drum(2.05, 0.735), plain("#0b0a0c"));
  const under = iron({ light: -0.2, seed: 4 });
  hull(mesh, [drum(0.64, 0.1), drum(0.68, 0.29), drum(0.76, 0.5), drum(0.88, 0.67), drum(0.98, 0.735)], under, "first");
}

/** Rings around the way it looks: a profile of [radius, z], outside first, then the front, then back in. */
const round = (profile: readonly (readonly [number, number])[], sides: number, x: number = 0, y: number = HOLE.y): Vec3[][] => profile.map(([r, z]) => Array.from({ length: sides }, (_, i): Vec3 => {
  const a = ((i + 0.5) / sides) * Math.PI * 2;
  return [x + Math.sin(a) * r, y - Math.cos(a) * r, z];
}));

function firebox(mesh: PaintMesh, fire: PaintMesh, flames: PaintMesh[]): void {
  hull(mesh, round([[HOLE.out, 0.52], [HOLE.out, 0.82], [0.435, 0.86], [0.37, 0.86], [HOLE.r, 0.82], [HOLE.r, 0.6]], 16), rim(6), "none");
  for (let i = 0; i < 12; i++) {
    const a = ((i + 0.5) / 12) * Math.PI * 2;
    rivet(mesh, [Math.sin(a) * 0.402, HOLE.y + Math.cos(a) * 0.402, 0.86], [0, 0, 1], 0.026);
  }
  // The hinge, on its left.
  for (const y of [1.36, 1.63]) beam(mesh, [0.38, y, 0.85], [0.47, y, 0.85], 0.045, 0.04, rim(7));
  const heat = (["#6e1c08", "#7a1a08", "#5c1006", "#4a0c06"] as const).map((c) => ({ color: hex(c) }));
  const walls = round([[HOLE.r, 0.6], [0.38, 0.42], [0.38, 0.2], [0.33, 0.02], [0.05, -0.04]], 16);
  for (let r = 0; r < walls.length - 1; r++) for (let i = 0; i < 16; i++) {
    const j = (i + 1) % 16;
    const low = Math.cos(((i + 0.5) / 16) * Math.PI * 2) > 0.3;
    plate(fire, [walls[r]![i]!, walls[r]![j]!, walls[r + 1]![j]!, walls[r + 1]![i]!], () => heat[low ? Math.max(0, r - 2) : r]!);
  }
  // Coals on the grate: black, with the fire's own light between them.
  const [bed, hot] = [iron({ light: -0.4, rust: 0, seed: 8 }), plain("#ffb02e")];
  for (let i = 0; i < 9; i++) {
    const [x, z] = [((i % 3) - 1) * 0.17 + (Math.floor(i / 3) % 2) * 0.05, 0.5 - Math.floor(i / 3) * 0.17];
    lump(mesh, [x, 1.215 + x * x * 0.6 + (i % 2) * 0.02, z], 0.095, i + 3, bed, { mesh: fire, coat: hot, share: 0.4 });
  }
  FLAMES.forEach(([x, z, high, wide], i) => {
    const tongue = (r: number, h: number, dz: number, colors: readonly string[]): void => {
      const at = [[0, 0.55], [0.22, 1], [0.55, 0.62], [0.8, 0.3], [1, 0.02]].map(([up, w], n) => Array.from({ length: 5 }, (_, k): Vec3 => {
        const a = (k / 5) * Math.PI * 2 + n * 0.35;
        return [x + Math.sin(a) * r * w! + Math.sin(n * 1.9 + i) * r * 0.22, 1.2 + h * up!, z + dz + Math.cos(a) * r * w! * 0.7];
      }));
      hull(flames[i]!, at, ([, y]) => ({ color: hex(colors[Math.min(colors.length - 1, Math.floor(((y - 1.2) / h) * colors.length))]!) }));
    };
    tongue(wide, high, 0, ["#ffb02e", "#ff9a22", "#f0701a", "#d84a12"]);
    tongue(wide * 0.55, high * 0.62, wide * 0.5, ["#ffe9a0", "#ffd062", "#ffb02e"]);
  });
}

function door(mesh: PaintMesh, gleam: PaintMesh): void {
  const shut = new PaintMesh();
  const [r, flat] = [0.41, 0.295];
  hull(shut, round([[0.33, 0.885], [r - 0.02, 0.868], [r, 0.885], [r, 0.93], [r - 0.03, 0.95], [0.31, 0.95], [0.29, 0.93]], 16), rim(9), "none");
  // Four slits between the straps, so that the fire is seen even when the door is shut.
  const [near, wide, low, high] = [0.092, 0.15, 0.032, 0.238];
  const coat = iron({ light: 0.02, rust: 0.38, seed: 10 });
  const rise = (x: number): number => Math.sqrt(Math.max(0, flat * flat - x * x));
  const upright = (xs: readonly number[]): void => {
    const top = xs.map((x): Vec3 => [x, HOLE.y + rise(x), 0.93]);
    plate(shut, [...xs.map((x): Vec3 => [x, HOLE.y - rise(x), 0.93]), ...top.reverse()], coat);
  };
  upright([-near, -0.04, 0.04, near]);
  upright([wide, 0.2, 0.26, flat]);
  upright([-flat, -0.26, -0.2, -wide]);
  for (const x of [1, -1]) for (const y of [1, -1]) {
    const [a, b] = [near * x, wide * x];
    facing(shut, [0, HOLE.y, 0], [[a, HOLE.y + y * high, 0.93], [b, HOLE.y + y * high, 0.93], [b, HOLE.y + y * rise(b), 0.93], [a, HOLE.y + y * rise(a), 0.93]], coat);
    // Each has a sooty rim.
    for (const [side, k] of [[a, -x], [b, x]] as const) beam(shut, [side + k * 0.006, HOLE.y + y * low, 0.935], [side + k * 0.006, HOLE.y + y * (high + 0.01), 0.935], 0.009, 0.012, iron({ light: -0.3 }));
  }
  for (const x of [1, -1]) plate(gleam, ([[-0.035, -high], [0.035, -high], [0.035, high], [-0.035, high]] as const).map(([dx, dy]): Vec3 => [x * (near + wide) * 0.5 + dx, HOLE.y + dy, SLITS]), plain("#ffa31f"));
  for (let i = 0; i < 10; i++) {
    const a = ((i + 0.5) / 10) * Math.PI * 2;
    rivet(shut, [Math.sin(a) * 0.355, HOLE.y + Math.cos(a) * 0.355, 0.95], [0, 0, 1], 0.023);
  }
  // A cross of straps and a latch.
  for (const [a, b] of [[[-0.26, 0], [0.4, 0]], [[0, -0.27], [0, 0.27]]] as const) beam(shut, [a[0], HOLE.y + a[1], 0.945], [b[0], HOLE.y + b[1], 0.945], 0.04, 0.02, rim(11));
  tube(shut, [0, HOLE.y, 0.94], [0, HOLE.y, 1.0], [{ k: 0, w: 0.085 }, { k: 0.7, w: 0.075 }, { k: 1, w: 0.04 }], iron({ light: 0.2, seed: 5 }), { sides: 8, hint: [0, 1, 0], ends: "last" });
  beam(shut, [-0.36, HOLE.y, 0.94], [-0.45, HOLE.y, 0.94], 0.035, 0.035, rim(12));
  // Inside it is burnt to dark rust and does not shine: only the fire is where to shoot. A little lighter towards the hinge.
  const inner = round([[0.33, 0.885], [0.24, 0.9], [0.05, 0.9]], 16).map((ring) => [...ring].reverse());
  hull(shut, inner, ([x]) => ({ color: blend(hex("#43200f"), hex("#6f3218"), Math.min(1, Math.max(0, 0.45 + x * 1.5))) }), "last");
  const open = new Matrix4().makeTranslation(J.door[0], 0, J.door[2]).multiply(new Matrix4().makeRotationY(OPEN)).multiply(new Matrix4().makeTranslation(-J.door[0], 0, -J.door[2]));
  mesh.take(moved(shut, open));
  const lights = moved(gleam, open);
  gleam.data.splice(0, gleam.data.length, ...lights.data);
}

/** A steam cock on its left side: a box with a flap that lifts. */
function valve(mesh: PaintMesh, flap: PaintMesh): void {
  beam(mesh, [0.68, 1.72, -0.06], [0.79, 1.72, -0.06], 0.15, 0.15, rim(14), [0, 1, 0]);
  plate(mesh, [[0.791, 1.6, 0.06], [0.791, 1.6, -0.18], [0.791, 1.84, -0.18], [0.791, 1.84, 0.06]], plain("#0c0d12"));
  for (const y of [1.65, 1.72, 1.79]) beam(mesh, [0.795, y, -0.18], [0.795, y, 0.06], 0.012, 0.012, iron({ light: 0.2 }), [0, 1, 0]);
  beam(flap, [0.813, 1.88, -0.06], [0.813, 1.585, -0.06], 0.145, 0.016, iron({ light: 0.04, rust: 0.5, seed: 15 }), [1, 0, 0]);
  rivets(flap, [0.829, 1.84, -0.16], [0.829, 1.84, 0.04], 2, [1, 0, 0], 0.02);
}

// ---------- Above it ----------

function dome(mesh: PaintMesh, stack: PaintMesh): void {
  const coat = iron({ light: 0.02, worn: 0.55, seed: 20 });
  hull(mesh, [drum(2.0, 0.725), drum(2.105, 0.738), drum(2.22, 0.685), drum(2.36, 0.565), drum(2.47, 0.44)], coat, "last", (r, i) => (r === 1 ? { rust: [0.85, 0, 0, 0], deep: 0.12, sheen: 1, seed: i } : r === 2 ? { sheen: 1, scratches: i % 3 ? 0 : 1, blots: i % 4 ? 0 : 1, seed: i + 20 } : null));
  // A sleeve inside the boiler, long behind: it comes up as the trunk bows. In front it would hang before the fire.
  const sleeve = iron({ light: -0.16, rust: 0.45, seed: 26 });
  const [hem, neck] = [drum(2.02, 0.705).map(([x, y, z]): Vec3 => [x, y - 0.12 - 0.17 * (1 - z / 0.705), z]), drum(2.07, 0.705)];
  hull(mesh, [hem, neck], sleeve, "none", (_, i) => (i > 2 && i < SIDES - 3 ? { rust: [0, 0, 0.6, 0], deep: 0.2, seed: i } : null));
  // One seam in front, one behind.
  for (const way of [1, -1]) {
    const line: Vec3[] = [[0, 2.11, 0.732 * way], [0, 2.22, 0.678 * way], [0, 2.36, 0.56 * way], [0, 2.44, 0.47 * way]];
    for (let i = 0; i < 3; i++) beam(mesh, line[i]!, line[i + 1]!, 0.035, 0.012, rim(21), [0, 1, way]);
    for (let i = 0; i < 3; i++) rivet(mesh, plus(mid(line[i]!, line[i + 1]!), [0.07, 0, 0]), [0, 0.5, way], 0.022);
  }
  // The collar stands high behind the head and open before it.
  const ring = (y: number, r: number, lift: number): Vec3[] => Array.from({ length: 14 }, (_, i): Vec3 => {
    const a = ((i + 0.5) / 14) * Math.PI * 2;
    return [Math.sin(a) * r, y + lift * (0.5 - 0.5 * Math.cos(a)), Math.cos(a) * r * 0.98 + 0.02];
  });
  hull(mesh, [ring(2.38, 0.47, 0.02), ring(2.46, 0.41, 0.24), ring(2.48, 0.4, 0.26), ring(2.48, 0.345, 0.26), ring(2.4, 0.33, 0.04)], rim(22), "none");
  hull(mesh, [ring(2.43, 0.345, 0.03).map(([x, , z]): Vec3 => [x, 2.47, z])], plain("#0b0c11"), "last");
  const pipe = iron({ light: -0.02, seed: 23 });
  tube(mesh, [0, 2.4, -0.06], [0, 2.95, -0.06], [{ k: 0, w: 0.15 }, { k: 1, w: 0.146 }], pipe, { sides: 10, ends: "last", worn: (_, i) => ({ rust: [0, 0, 0.7, 0], deep: 0.16, seed: i }) });
  tube(stack, [0, 2.9, -0.06], [0, 3.4, -0.06], [{ k: 0, w: 0.14 }, { k: 0.58, w: 0.145 }, { k: 0.8, w: 0.2 }, { k: 0.89, w: 0.2 }, { k: 1, w: 0.177 }], pipe, {
    sides: 10, ends: "first", worn: (r, i) => (r === 0 ? { rust: [0.5, 0, 0.5, 0], deep: 0.12, sheen: i % 2, seed: i + 9 } : r === 2 ? { rust: [0.6, 0, 0, 0], deep: 0.05, seed: i + 5 } : null),
  });
  // Its mouth, seen from above: soot all the way down.
  hull(stack, rings([0, 3.4, -0.06], [0, 3.12, -0.06], [{ k: 0, w: 0.177 }, { k: 0.02, w: 0.138 }, { k: 1, w: 0.125 }], { sides: 10 }).map((ring) => [...ring].reverse()), (at) => (at[1] > 3.39 ? rim(25) : plain("#08080a"))(at, [0, 1, 0]), "last");
  tube(stack, [0, 2.93, -0.06], [0, 2.99, -0.06], [{ k: 0, w: 0.146 }, { k: 0.05, w: 0.162 }, { k: 0.95, w: 0.162 }, { k: 1, w: 0.146 }], rim(24), { sides: 10, ends: "none" });
}

/** Where the boiler gives way at each mark on its bar: turns about it, and heights. Never beside the door, where amber says `shoot here`. */
type Line = readonly (readonly [turn: number, up: number])[];
const CRACKS: readonly { readonly low: readonly Line[]; readonly high: readonly Line[] }[] = [
  { low: [[[0.86, 1.08], [0.98, 1.27], [0.84, 1.44], [1.0, 1.66], [0.93, 1.86], [1.05, 1.99]], [[1.0, 1.66], [1.2, 1.74], [1.28, 1.87]], [[2.7, 1.1], [2.55, 1.36], [2.74, 1.6], [2.62, 1.9]]], high: [[[0.42, 2.13], [0.34, 2.22], [0.5, 2.31], [0.36, 2.43]]] },
  {
    low: [[[-0.82, 1.99], [-0.98, 1.8], [-0.84, 1.62], [-1.06, 1.42], [-0.94, 1.22], [-1.08, 1.07]], [[-0.84, 1.62], [-0.72, 1.5]], [[-1.06, 1.42], [-1.3, 1.33], [-1.42, 1.17]], [[-2.5, 1.95], [-2.7, 1.66], [-2.5, 1.42], [-2.66, 1.12]]],
    high: [[[-0.3, 2.13], [-0.44, 2.24], [-0.26, 2.33], [-0.4, 2.44]], [[-0.44, 2.24], [-0.68, 2.29]], [[-2.6, 2.13], [-2.8, 2.3], [-2.6, 2.42]]],
  },
];
/** How far out its iron is, at a turn and a height. */
function hideAt(turn: number, up: number): number {
  const r = up < 2.1 ? 0.74 : up < 2.22 ? 0.738 - ((up - 2.105) / 0.115) * 0.053 : up < 2.36 ? 0.685 - ((up - 2.22) / 0.14) * 0.12 : 0.565 - ((up - 2.36) / 0.11) * 0.125;
  const off = turn - Math.round(turn / (2 * HALF)) * 2 * HALF;
  return (r * Math.cos(HALF)) / Math.cos(off);
}
/** A crack with sooty lips, and the fire's heat in it. */
function crack(lips: PaintMesh, glows: PaintMesh, line: Line): void {
  // Corners between its own, or it would cut through the edges of the plates.
  const fine = line.flatMap(([a, y], i): [number, number][] => {
    const next = line[i + 1];
    return next ? [0, 1, 2].map((k): [number, number] => [a + ((next[0] - a) * k) / 3, y + ((next[1] - y) * k) / 3]) : [[a, y]];
  });
  for (const [mesh, wide, lift, look] of [[lips, 0.05, 0.016, plain("#0b0a0c")], [glows, 0.026, 0.024, plain("#ff4a22")]] as const) {
    const edges = fine.map(([a, y], i): [Vec3, Vec3] => {
      const w = wide * (0.25 + 0.75 * Math.sin((Math.PI * (i + 0.6)) / (fine.length + 0.2))) * (0.8 + 0.4 * ((i * 7) % 3) / 2);
      const at = (turn: number): Vec3 => {
        const r = hideAt(turn, y) + lift;
        return [Math.sin(turn) * r, y, Math.cos(turn) * r];
      };
      return [at(a - w), at(a + w)];
    });
    for (let i = 1; i < edges.length; i++) facing(mesh, [0, edges[i]![0][1], 0], [edges[i - 1]![0], edges[i - 1]![1], edges[i]![1], edges[i]![0]], look);
  }
}

function head(mesh: PaintMesh, eyes: PaintMesh): void {
  const [coat, dark, edge] = [iron({ light: 0.07, worn: 0.8, seed: 30 }), plain("#060609"), iron({ light: 0.42, rust: 0.4, worn: 1, seed: 33 })];
  const inside: Vec3 = [0, 2.68, 0.12];
  // How far ahead the mask is, so far beside its middle: it has a keel.
  const mask = (x: number, z = 0.352): number => z - Math.abs(x) * 0.74;
  const box = (y: number, x: number, z: number): Vec3[] => [[0, y, z], [x, y, z - 0.13], [x, y, 0.03], [-x, y, 0.03], [-x, y, z - 0.13]];
  hull(mesh, [box(2.42, 0.13, 0.3), box(2.79, 0.155, 0.315)], dark, "first");
  for (const way of [1, -1]) {
    const at = (x: number, y: number, z: number): Vec3 => [x * way, y, z];
    const face = (points: Vec3[], look: Coat = coat, marks?: Marks): void => facing(mesh, inside, points, look, marks);
    const [crown, back, star, nose] = [at(0, 2.95, 0.13), at(0, 2.94, 0.02), at(0, 2.854, 0.305), at(0, 2.7, 0.38)];
    const [top, ray, temple, brow, low] = [at(0.132, 2.89, 0.16), at(0.112, 2.842, 0.262), at(0.178, 2.805, 0.15), at(0.152, 2.745, 0.268), at(0.19, 2.69, 0.11)];
    const [topBack, sideBack, lowBack] = [at(0.105, 2.9, 0.02), at(0.158, 2.81, 0.02), at(0.17, 2.67, 0.02)];
    // Brow and skull, in few big plates.
    face([star, ray, top, crown]);
    face([nose, brow, ray, star], coat, { scratches: 1, seed: 5 });
    face([brow, temple, top, ray]);
    face([brow, low, temple]);
    face([low, lowBack, sideBack, temple], coat, { blots: 1, seed: 7 });
    face([temple, sideBack, topBack, top]);
    face([top, topBack, back, crown]);
    face([back, topBack, sideBack, lowBack, at(0, 2.67, 0.02)]);
    // Under the brow it is dark, and there are the eyes, slanting down to the nose.
    facing(mesh, at(0.07, 3, 0.2), [nose, brow, at(0.14, 2.74, 0.2), at(0, 2.71, 0.3)], dark);
    facing(eyes, inside, ([[0.03, 2.681], [0.12, 2.686], [0.142, 2.732], [0.034, 2.704]] as const).map(([x, y]) => at(x, y, mask(x, 0.35))), plain("#ff4a22"));
    // The cheeks beside a black gap, where a nose would be.
    face([at(0.024, 2.678, mask(0.024)), at(0.128, 2.682, mask(0.128)), at(0.12, 2.575, mask(0.12, 0.34)), at(0.024, 2.6, mask(0.024, 0.345))]);
    face([at(0.128, 2.682, mask(0.128)), at(0.182, 2.69, 0.12), at(0.17, 2.57, 0.11), at(0.12, 2.575, mask(0.12, 0.34))]);
    // The jaw: two plates that meet in a keel five centimetres ahead, high in the middle and at the ears.
    const [peak, dip, chin, corner] = [at(0, 2.612, 0.415), at(0.148, 2.552, 0.29), at(0, 2.42, 0.405), at(0.158, 2.458, 0.28)];
    const [ear, strap, bottom] = [at(0.197, 2.69, 0.105), at(0.192, 2.6, 0.06), at(0.182, 2.47, 0.17)];
    face([peak, dip, corner, chin], coat, { rust: [0, 0, 0.7, 0], deep: 0.08, seed: 9 });
    face([dip, ear, strap, bottom, corner]);
    face([chin, corner, bottom, at(0, 2.43, 0.12)], dark);
    // It is as thick as a finger, and its upper edge is worn pale.
    for (const [p, q] of [[peak, dip], [dip, ear]] as const) {
      const [r, s] = [plus(p, [-p[0] * 0.09, 0.003, -0.024]), plus(q, [-q[0] * 0.09, 0.003, -0.024])];
      facing(mesh, [p[0] * 0.8, 2.3, 0.2], [p, q, s, r], edge);
    }
    for (const [p, q, out] of [[star, crown, [0, 0.4, 1]], [star, nose, [0, 0.1, 1]], [star, ray, [0.3 * way, 0.4, 1]], [brow, nose, [0.5 * way, -0.1, 1]], [brow, temple, [way, 0.1, 0.5]], [dip, corner, [0.8 * way, 0, 0.8]]] as const) shine(mesh, p, q, out, 0.009, 0.8);
    tube(mesh, at(0.185, 2.655, 0.1), at(0.232, 2.655, 0.1), [{ k: 0, w: 0.058 }, { k: 0.6, w: 0.058 }, { k: 1, w: 0.034 }], rim(31), { sides: 8, hint: [0, 1, 0], ends: "last" });
    tube(mesh, at(0.23, 2.655, 0.1), at(0.245, 2.655, 0.1), [{ k: 0, w: 0.022 }, { k: 1, w: 0.016 }], edge, { sides: 6, hint: [0, 1, 0], ends: "last" });
  }
  shine(mesh, [0, 2.6, 0.416], [0, 2.43, 0.406], [0, 0, 1], 0.009, 0.8);
}

function coalBox(mesh: PaintMesh, hot: PaintMesh): void {
  const crooked = ([x, y, z]: Vec3): Vec3 => [x + (y - 2.48) * 0.02, y + x * 0.014, z];
  const box = (y0: number, x: number, z0: number, z1: number, tip = 0): Vec3[] => ([[x, y0 - tip, z1], [x, y0 + tip, z0], [-x, y0 + tip, z0], [-x, y0 - tip, z1]] as Vec3[]).map(crooked);
  const coat = iron({ light: -0.04, rust: 0.42, seed: 40 });
  const [low, high] = [box(2.48, 0.41, -1.05, -0.4), box(3.0, 0.6, -1.26, -0.17, 0.045)];
  hull(mesh, [low, mid4(low, high), high, box(3.0, 0.55, -1.21, -0.22, 0.045), box(2.95, 0.53, -1.18, -0.24, 0.04)], coat, "first", (r, i) => (r === 0 ? { rust: [0.7, 0, 0, 0], deep: 0.16, scratches: 1, seed: i } : r === 1 ? { rust: [0, 0, 0.8, 0], deep: 0.17, sheen: 2, blots: 2, seed: i + 5 } : null));
  for (let i = 0; i < 4; i++) beam(mesh, high[i]!, high[(i + 1) % 4]!, 0.035, 0.03, rim(41), [0, 1, 0]);
  for (let i = 0; i < 4; i++) beam(mesh, low[i]!, high[i]!, 0.03, 0.03, rim(42), [0, 0, 1]);
  for (const way of [1, -1]) {
    rivets(mesh, crooked([0.52 * way, 2.78, -0.35]), crooked([0.52 * way, 2.78, -1.08]), 4, [way, 0.3, 0]);
    beam(mesh, [0.3 * way, 2.5, -0.95], [0.26 * way, 1.95, -0.71], 0.04, 0.03, rim(43), [0, 1, 0]);
  }
  plate(hot, box(2.985, 0.53, -1.18, -0.24, 0.04), plain("#e23c14"));
  const [coal, ember] = [iron({ light: -0.36, rust: 0, seed: 44 }), plain("#ff4a22")];
  for (let i = 0; i < 17; i++) {
    const [row, col] = [Math.floor(i / 4), i % 4];
    const [x, z] = [(col - 1.5) * 0.27 + (row % 2 ? 0.09 : -0.05), -0.34 - row * 0.19];
    lump(mesh, crooked([x, 2.94 + 0.13 * (1 - (x / 0.42) ** 2) + (i % 3) * 0.015 + (row - 1.5) * 0.02, z]), 0.125 + (i % 2) * 0.02, i + 50, coal, { mesh: hot, coat: ember, share: 0.16 });
  }
}
const mid4 = (a: readonly Vec3[], b: readonly Vec3[]): Vec3[] => a.map((p, i) => mid(p, b[i]!));

/** The left shoulder: a big dome over the arm, whose plates meet in a point in front and behind, and a riveted rim along its lower sides. */
function shoulder(mesh: PaintMesh): void {
  const edge: readonly (readonly [number, number])[] = [[0.35, 2.82], [0.6, 2.876], [0.865, 2.858], [1.085, 2.69], [1.235, 2.46], [0.645, 2.15]];
  const [middle, inside]: [readonly [number, number], Vec3] = [[0.8, 2.56], [0.82, 2.52, 0]];
  const at = (i: number, z: number, k: number): Vec3 => [middle[0] + (edge[i]![0] - middle[0]) * k, middle[1] + (edge[i]![1] - middle[1]) * k, z];
  const coat = iron({ light: 0.03, worn: 0.65, seed: 60 });
  for (let i = 0; i < 6; i++) {
    const j = (i + 1) % 6;
    const rimmed = i === 4 || i === 5;
    facing(mesh, inside, [at(i, -0.2, 1), at(j, -0.2, 1), at(j, 0.2, 1), at(i, 0.2, 1)], coat, rimmed ? undefined : { sheen: 1, blots: 1, seed: i });
    for (const way of [1, -1]) {
      const [a, b, c, d] = [at(i, 0.2 * way, 1), at(j, 0.2 * way, 1), at(j, 0.41 * way, 0.72), at(i, 0.41 * way, 0.72)];
      const apex: Vec3 = [0.87, 2.6, 0.49 * way];
      facing(mesh, inside, [a, b, c, d], coat, { sheen: 1, scratches: i % 2, seed: i + 7 + way });
      facing(mesh, inside, [c, d, apex], coat);
      // Rust creeps up from under the rim.
      if (rimmed) {
        const [p, q] = [mid(a, d, 0.45), mid(b, c, 0.45)];
        wear(mesh, (way > 0 ? [q, p, d, c] : [p, q, c, d]) as [Vec3, Vec3, Vec3, Vec3], { rust: [1, 0, 0, 0], deep: 0.13, seed: i + way });
      }
      if (i !== 2 && i !== 4) shine(mesh, apex, mid(d, apex, i === 5 ? 0.1 : 0.02), [(d[0] - middle[0]) * 0.8, (d[1] - middle[1]) * 0.8, way], 0.022, 0.85);
    }
  }
  // The rim: along both lower sides, round the edge, and a band on the face of the dome.
  const outward: readonly (readonly [number, number, number])[] = [[0, -0.915, -0.403], [5, -0.483, -1.383], [4, 0.465, -0.885]];
  const off = (n: number, z: number, k: number, far: number): Vec3 => plus(at(outward[n]![0], z, k), [outward[n]![1], outward[n]![2], 0], far);
  const path: readonly (readonly [number, number])[] = [[-0.41, 0.74], [-0.21, 1.01], [0.21, 1.01], [0.41, 0.74]];
  for (const n of [0, 1]) {
    const seed = 61 + n;
    for (let i = 0; i < 3; i++) {
      const [[z0, k0], [z1, k1]] = [path[i]!, path[i + 1]!];
      const layer = (far: number): Vec3[] => [off(n, z0, k0, far), off(n + 1, z0, k0, far), off(n + 1, z1, k1, far), off(n, z1, k1, far)];
      block(mesh, layer(-0.03), layer(0.014), rim(seed));
    }
    for (const way of [1, -1]) {
      const layer = (lift: number): Vec3[] => [off(n, (0.2 + lift) * way, 1.01, 0.014), off(n + 1, (0.2 + lift) * way, 1.01, 0.014), off(n + 1, (0.29 + lift) * way, 0.86, 0), off(n, (0.29 + lift) * way, 0.86, 0)];
      const [under, over] = [layer(-0.02), layer(0.034)];
      block(mesh, under, over, rim(seed + 2));
      const [a, b] = [mid(over[0]!, over[3]!), mid(over[1]!, over[2]!)];
      rivets(mesh, mid(a, b, 0.09), mid(a, b, 0.91), 4, [0, 0, way], 0.026);
      shine(mesh, over[3]!, over[2]!, [0, 0, way], 0.01, 0.7);
    }
  }
  tube(mesh, [0.62, 2.42, 0], [1.06, 2.42, 0], [{ k: 0, w: 0.17 }, { k: 0.3, w: 0.21 }, { k: 0.7, w: 0.21 }, { k: 1, w: 0.15 }], iron({ light: -0.3 }), { sides: 8 });
}

// ---------- Arms ----------

/** Rails, the pin through the elbow, and both halves of the piston. `s` is 1 on its left. */
function arm(s: "L" | "R", upper: PaintMesh, fore: PaintMesh, cyl: PaintMesh, rodMesh: PaintMesh): void {
  const way = s === "L" ? 1 : -1;
  const [a, e, c, r]: Vec3[] = [J[`arm${s}`], J[`fore${s}`], J[`cyl${s}`], J[`rod${s}`]] as Vec3[];
  const rail = iron({ light: 0, rust: 0.5, seed: 70 });
  for (const z of [0.125, -0.125]) beam(upper, plus(a!, [-0.13 * way, 0, z]), plus(e!, [-0.11 * way, -0.02, z]), 0.105, 0.045, rail, [0, 0, 1]);
  for (const k of [0.35, 0.72]) rod(upper, plus(mid(a!, e!, k), [-0.12 * way, 0, -0.19]), plus(mid(a!, e!, k), [-0.12 * way, 0, 0.19]), 0.032, iron({ light: 0.2 }), 6);
  rod(upper, plus(a!, [0, 0, -0.17]), plus(a!, [0, 0, 0.17]), 0.13, iron({ light: -0.2 }), 8);
  rod(upper, plus(c!, [-0.1 * way, 0.02, 0]), c!, 0.05, iron({ light: -0.1 }), 6);
  // The pin: a big round head outside, a smaller one inside.
  const axis = (k: number): Vec3 => plus(e!, [way * 0.33 * k, 0.13 * k, 0]);
  const pin = (from: number, to: number, w: number, coat: Coat, end = w * 0.86): void => tube(fore, axis(from), axis(to), [{ k: 0, w: w * 0.86 }, { k: 0.18, w }, { k: 0.8, w }, { k: 1, w: end }], coat, { sides: 10, hint: [0, 0, 1] });
  pin(-0.62, -0.2, 0.145, rim(71));
  pin(-0.3, 0.3, 0.12, iron({ light: -0.15 }));
  pin(0.18, 0.92, 0.175, rim(72), 0.12);
  pin(0.9, 1.06, 0.105, iron({ light: 0.22, seed: 73 }), 0.08);
  const lever = plus(e!, [way * 0.08, 0.05, 0]);
  beam(fore, lever, r!, 0.05, 0.06, rail, [0, 0, 1]);
  rod(fore, plus(r!, [0, 0, -0.07]), plus(r!, [0, 0, 0.07]), 0.055, iron({ light: 0.2 }), 7);
  tube(cyl, plus(c!, mid([0, 0, 0], [r![0] - c![0], r![1] - c![1], r![2] - c![2]], -0.12)), mid(c!, r!, 0.6), [{ k: 0, w: 0.055 }, { k: 0.08, w: 0.075 }, { k: 0.86, w: 0.075 }, { k: 0.88, w: 0.09 }, { k: 1, w: 0.085 }], iron({ light: 0.02, rust: 0.3, seed: 74 }), { sides: 8 });
  rod(rodMesh, mid(c!, r!, 0.25), r!, 0.036, iron({ light: 0.4, rust: 0.1, worn: 1 }), 6);
}

/** A forearm: a can with two riveted rings, from the elbow to the wrist. */
function can(mesh: PaintMesh, e: Vec3, h: Vec3, from: number, to: number, wide: number, hint: Vec3): void {
  const coat = iron({ light: 0, seed: 80 });
  const long = to - from;
  tube(mesh, mid(e, h, from - 0.16), mid(e, h, from + 0.02), [{ k: 0, w: 0.1 }, { k: 1, w: wide * 0.8 }], iron({ light: -0.12, rust: 0.4 }), { sides: 4, cut: 0.03, hint });
  const S = 12;
  tube(mesh, mid(e, h, from), mid(e, h, to), [{ k: 0, w: wide * 0.9 }, { k: 0.02, w: wide }, { k: 0.2, w: wide }, { k: 0.21, w: wide * 0.93 }, { k: 0.72, w: wide * 0.97 }, { k: 0.73, w: wide * 1.07 }, { k: 0.97, w: wide * 1.07 }, { k: 1, w: wide * 0.95 }], (at, n) => {
    const k = ((at[0] - e[0]) * (h[0] - e[0]) + (at[1] - e[1]) * (h[1] - e[1]) + (at[2] - e[2]) * (h[2] - e[2])) / ((h[0] - e[0]) ** 2 + (h[1] - e[1]) ** 2 + (h[2] - e[2]) ** 2);
    const own = (k - from) / long;
    return (own < 0.2 || own > 0.73 ? rim(81) : coat)(at, n);
  }, { sides: S, hint, worn: (r, i) => (r === 3 ? { rust: [0.7, 0, 0.7, 0], deep: 0.12, sheen: i % 2, scratches: i % 3 ? 0 : 1, seed: i } : null) });
  for (const [k, r] of [[0.1, wide], [0.85, wide * 1.07]] as const) {
    const ring = rings(e, h, [{ k: from + long * k, w: r * 0.966 }], { sides: S, hint, turn: Math.PI / S })[0]!;
    const middle = mid(e, h, from + long * k);
    ring.forEach((p, i) => i % 2 === 0 && rivet(mesh, p, [p[0] - middle[0], p[1] - middle[1], p[2] - middle[2]], 0.026));
  }
}

function leftFist(mesh: PaintMesh): void {
  const [coat, knuckle] = [iron({ light: 0.02, rust: 0.24, seed: 90 }), iron({ light: 0.06, worn: 0.7, seed: 91 })];
  tube(mesh, [1.33, 0.95, 0], [1.33, 0.76, 0], [{ k: 0, w: 0.2 }, { k: 1, w: 0.22 }], iron({ light: -0.2 }), { sides: 8 });
  // The back of the hand outside, four fingers rolled in towards the leg, the thumb across them.
  tube(mesh, [1.36, 0.85, 0], [1.43, 0.34, 0], [{ k: 0, w: 0.19, d: 0.2 }, { k: 0.12, w: 0.225, d: 0.25 }, { k: 0.75, w: 0.155, d: 0.27 }, { k: 1, w: 0.12, d: 0.25 }], coat, { sides: 4, cut: 0.06 });
  beam(mesh, [1.27, 0.8, 0], [1.27, 0.38, 0], 0.12, 0.22, iron({ light: -0.12, seed: 92 }), [0, 0, 1], 0.2);
  for (let i = 0; i < 4; i++) {
    const z = -0.2 + i * 0.133;
    const low = 0.31 + (i === 0 || i === 3 ? 0.02 : 0);
    beam(mesh, [1.52, low + 0.075, z], [1.2, low, z], 0.064, 0.09, knuckle, [0, 1, 0], 0.28);
    beam(mesh, [1.22, low - 0.01, z], [1.08, low + 0.17, z], 0.062, 0.08, knuckle, [1, 0.5, 0], 0.28);
    beam(mesh, [1.085, low + 0.13, z], [1.16, low + 0.33, z], 0.06, 0.07, coat, [1, 0, 0], 0.28);
  }
  beam(mesh, [1.28, 0.72, 0.24], [1.08, 0.6, 0.2], 0.075, 0.075, knuckle, [0, 0, 1], 0.28);
  beam(mesh, [1.09, 0.62, 0.19], [1.07, 0.5, 0.02], 0.065, 0.065, knuckle, [1, 0, 0], 0.28);
}

/** Its outline from the front, from its outer side on under it: ten corners, as in the picture. */
const GAUNTLET: readonly (readonly [side: number, up: number])[] = [[-1.7, 1.62], [-1.61, 1.41], [-1.466, 1.348], [-1.277, 1.335], [-1.16, 1.4], [-1.057, 1.6], [-1.1, 1.81], [-1.345, 1.945], [-1.49, 1.91], [-1.64, 1.81]];
function rightFist(mesh: PaintMesh): void {
  const [coat, knuckle] = [iron({ light: 0, rust: 0.36, seed: 95 }), iron({ light: 0.07, rust: 0.3, worn: 0.75, seed: 96 })];
  const [x, y, z] = J.handR;
  const ring = (k: number, dz: number): Vec3[] => GAUNTLET.map(([side, up]): Vec3 => [x + 0.02 + (side - x - 0.02) * k, y + (up - y) * k, z + dz]);
  tube(mesh, [x, y, z - 0.42], [x, y, z - 0.2], [{ k: 0, w: 0.2 }, { k: 1, w: 0.24 }], iron({ light: -0.2 }), { sides: 8, hint: [0, 1, 0], ends: "none" });
  // A cuff that is open in front, its rim worn pale, and dark inside.
  hull(mesh, [ring(0.72, -0.34), ring(0.98, -0.2), ring(1, -0.04), ring(0.95, 0.03)], coat, "first", (r, i) => (r === 1 ? { rust: [0, 0, 0.5, 0], deep: 0.08, seed: i } : null));
  hull(mesh, [ring(0.95, 0.03), ring(0.88, 0.03)], iron({ light: 0.3, rust: 0.45, worn: 0.9, seed: 97 }), "none");
  hull(mesh, [ring(0.88, 0.03), ring(0.84, -0.02)], iron({ light: -0.4, rust: 0.2, seed: 98 }), "last");
  // Three fingers round the shaft, none as long as the next, each in two pieces with a dark gap between them.
  for (const [left, right, tip, up, half] of [[-1.58, -1.37, -1.315, 1.795, 0.052], [-1.592, -1.37, -1.265, 1.638, 0.066], [-1.572, -1.37, -1.292, 1.49, 0.056]] as const) {
    const piece = (from: number, to: number, w: number, dz: number, d: number): void => tube(mesh, [from, up, z + dz], [to, up, z + dz], [{ k: 0, w: w * 0.72, d: d * 0.66 }, { k: 0.2, w, d }, { k: 0.86, w, d }, { k: 1, w: w * 0.84, d: d * 0.8 }], knuckle, { sides: 4, cut: 0.016, hint: [0, 0, 1] });
    piece(left, right, half, 0.09, 0.085);
    piece(right + 0.012, tip, half * 0.93, 0.082, 0.07);
    shine(mesh, [left + 0.05, up + half * 0.72, z + 0.176], [right - 0.03, up + half * 0.72, z + 0.176], [0, 0.3, 1], 0.008, 0.8);
  }
  // The thumb comes from the upper side and lies down over the two upper ones.
  beam(mesh, [-1.13, 1.79, z + 0.02], [-1.3, 1.895, z + 0.1], 0.06, 0.07, coat, [0, 0, 1], 0.28);
  beam(mesh, [-1.262, 1.89, z + 0.165], [-1.235, 1.69, z + 0.15], 0.066, 0.055, knuckle, [0, 0, 1], 0.3);
  shine(mesh, [-1.2, 1.86, z + 0.222], [-1.18, 1.72, z + 0.208], [0, 0, 1], 0.008, 0.8);
}

// ---------- The shovel ----------

function shovel(mesh: PaintMesh): void {
  const [x, , z] = J.handR;
  const at = (dx: number, up: number, dz = 0): Vec3 => [x + dx, up, z + dz];
  const [wood, coat] = [iron({ light: -0.02, rust: 0.6, worn: 0.5, seed: 100 }), iron({ light: 0.06, rust: 0.42, worn: 0.6, seed: 101 })];
  tube(mesh, at(0, 0.95), at(0, 2.78), [{ k: 0, w: 0.052 }, { k: 0.35, w: 0.056 }, { k: 0.7, w: 0.054 }, { k: 1, w: 0.052 }], wood, { sides: 7 });
  tube(mesh, at(0, 0.74), at(0, 1.09), [{ k: 0, w: 0.05 }, { k: 0.4, w: 0.07 }, { k: 0.96, w: 0.07 }, { k: 1, w: 0.055 }], coat, { sides: 7 });
  tube(mesh, at(0, 2.68), at(0, 2.9), [{ k: 0, w: 0.062 }, { k: 1, w: 0.066 }], rim(102), { sides: 7 });
  beam(mesh, at(-0.258, 2.943), at(0.258, 2.943), 0.057, 0.055, wood, [0, 1, 0]);
  // The pan: a floor, two low walls that taper off towards the edge, and a back.
  const row = (up: number, w: number, wall: number, deep: number): Vec3[] => [at(-w, up, wall), at(-w * 0.8, up, deep), at(0, up, deep - 0.015), at(w * 0.8, up, deep), at(w, up, wall)];
  const pan = [row(0.0, 0.21, 0.05, 0.05), row(0.05, 0.38, 0.075, 0.03), row(0.3, 0.37, 0.12, 0), row(0.62, 0.35, 0.14, -0.02), row(0.81, 0.275, 0.13, -0.02), row(0.88, 0.17, 0.09, 0)];
  const back = pan.map((r) => r.map(([px, py, pz]): Vec3 => [px + Math.sign(px - x) * 0.018, py, pz - 0.028]));
  for (let r = 0; r < pan.length - 1; r++) for (let i = 0; i < 4; i++) {
    const four = [pan[r]![i]!, pan[r]![i + 1]!, pan[r + 1]![i + 1]!, pan[r + 1]![i]!] as [Vec3, Vec3, Vec3, Vec3];
    const floor = i === 1 || i === 2;
    plate(mesh, four, floor ? (r > 2 ? iron({ light: -0.12, rust: 0.42, seed: 105 }) : coat) : iron({ light: -0.14, rust: 0.5, seed: 103 }));
    // Its floor is rusty by the walls and towards the shaft, and scraped by the coal towards the edge.
    if (floor && r < 4) wear(mesh, four, { rust: [r === 1 ? 0.4 : 0, i === 2 ? 0.6 : 0, r === 3 ? 0.8 : 0, i === 1 ? 0.6 : 0], deep: 0.12, blots: r === 2 || r === 1 ? 1 : 0, sheen: r === 1 || r === 2 ? 2 : 0, scratches: r === 1 ? 2 : r === 2 ? 1 : 0, seed: r * 4 + i });
    const behind = [back[r]![i + 1]!, back[r]![i]!, back[r + 1]![i]!, back[r + 1]![i + 1]!] as [Vec3, Vec3, Vec3, Vec3];
    plate(mesh, behind, coat);
    if (floor && r > 0 && r < 4) wear(mesh, behind, { rust: [0, 0, r === 3 ? 0.7 : 0, 0], blots: r < 3 ? 1 : 0, sheen: 1, seed: r * 4 + i + 40 });
  }
  for (const [i, flip] of [[0, true], [4, false]] as const) for (let r = 0; r < pan.length - 1; r++) {
    const four = [pan[r]![i]!, back[r]![i]!, back[r + 1]![i]!, pan[r + 1]![i]!];
    plate(mesh, flip ? four.reverse() : four, iron({ light: 0.4, worn: 1 }));
  }
  for (let i = 0; i < 4; i++) {
    plate(mesh, [back[0]![i]!, back[0]![i + 1]!, pan[0]![i + 1]!, pan[0]![i]!], iron({ light: 0.45, rust: 0.05, worn: 1 }));
    plate(mesh, [pan[5]![i]!, pan[5]![i + 1]!, back[5]![i + 1]!, back[5]![i]!], rim(104));
  }
  tube(mesh, at(0, 0.86, 0.03), at(0, 0.45, 0), [{ k: 0, w: 0.055 }, { k: 1, w: 0.012 }], coat, { sides: 5 });
}

// ---------- Legs ----------

function leg(thigh: PaintMesh, shin: PaintMesh, foot: PaintMesh): void {
  const [h, k, a]: Vec3[] = [J.thighL, J.shinL, J.footL];
  const coat = iron({ light: -0.02, seed: 110 });
  tube(thigh, plus(h!, [-0.02, 0.1, 0]), plus(k!, [0, -0.04, 0]), [{ k: 0, w: 0.2 }, { k: 0.25, w: 0.27 }, { k: 0.6, w: 0.255 }, { k: 1, w: 0.17 }], coat, { sides: 8, worn: (r, i) => (r === 1 ? { rust: [0, 0, 0.5, 0], deep: 0.14, sheen: 1, seed: i } : null) });
  rod(shin, plus(k!, [-0.23, 0, -0.02]), plus(k!, [0.23, 0, -0.02]), 0.15, iron({ light: -0.2 }), 8);
  tube(shin, plus(k!, [0, 0.03, -0.06]), plus(a!, [0, -0.06, 0]), [{ k: 0, w: 0.2, d: 0.19 }, { k: 0.2, w: 0.245, d: 0.24 }, { k: 0.75, w: 0.225, d: 0.235 }, { k: 1, w: 0.19, d: 0.2 }], coat, { sides: 4, cut: 0.055, worn: (r, i) => (r === 1 ? { rust: [0.5, 0, 0.3, 0], deep: 0.13, scratches: i % 2, seed: i } : null) });
  // The shin's own armour with its rivets, and the knee before it.
  const top = plus(k!, [0, -0.05, 0.17]);
  beam(shin, top, [0.51, 0.17, 0.2], 0.2, 0.035, iron({ light: 0.03, rust: 0.4, seed: 111 }), [0, 0.3, 1]);
  rivets(shin, [0.36, 0.42, 0.315], [0.36, 0.23, 0.265], 2, [0, 0, 1], 0.022);
  // The knee: one plate of six corners with a keel, whose upper edge is worn pale. It overlaps the shin.
  const knee: readonly Vec3[] = [[0.455, 0.68, 0.28], [0.648, 0.728, 0.385], [0.787, 0.68, 0.27], [0.772, 0.487, 0.3], [0.648, 0.43, 0.37], [0.452, 0.473, 0.31]];
  const iron6 = iron({ light: 0.08, rust: 0.3, worn: 0.7, seed: 112 });
  const [front, edge, behind] = [0.9, 1, 0.94].map((k, n) => knee.map(([px, py, pz]): Vec3 => [0.62 + (px - 0.62) * k, 0.58 + (py - 0.58) * k, n === 0 ? pz + 0.03 : n === 1 ? pz : 0.1])) as [Vec3[], Vec3[], Vec3[]];
  for (const four of [[5, 4, 1, 0], [4, 3, 2, 1]]) {
    const [p, q, t, u] = four.map((i) => front[i!]!) as [Vec3, Vec3, Vec3, Vec3];
    plate(shin, [p, q, t, u], iron6);
    wear(shin, [p, q, t, u], { rust: [0.3, 0, 0.6, four[0] === 5 ? 0.5 : 0], deep: 0.09, scratches: 1, seed: four[0]! });
  }
  for (let i = 0; i < 6; i++) {
    const j = (i + 1) % 6;
    facing(shin, [0.62, 0.58, 0.1], [edge[i]!, edge[j]!, front[j]!, front[i]!], i < 2 ? iron({ light: 0.42, rust: 0.35, worn: 1, seed: 115 }) : iron6);
    facing(shin, [0.62, 0.58, 0.2], [edge[i]!, edge[j]!, behind[j]!, behind[i]!], iron({ light: -0.08, rust: 0.4, seed: 116 }));
  }
  shine(shin, front[1]!, front[4]!, [0, 0, 1], 0.012, 0.75);
  const box = (y: number, x0: number, x1: number, z0: number, z1: number, cut: number): Vec3[] => [[x1 - cut, y, z1], [x1, y, z1 - cut], [x1, y, z0 + cut], [x1 - cut, y, z0], [x0 + cut, y, z0], [x0, y, z0 + cut], [x0, y, z1 - cut], [x0 + cut, y, z1]];
  hull(foot, [box(0, 0.246, 0.92, -0.32, 0.48, 0.04), box(0.055, 0.246, 0.92, -0.32, 0.48, 0.04)], rim(113));
  hull(foot, [box(0.055, 0.275, 0.89, -0.29, 0.45, 0.05), box(0.13, 0.29, 0.86, -0.28, 0.42, 0.06), box(0.23, 0.32, 0.76, -0.25, 0.14, 0.07)], iron({ light: 0.02, worn: 0.7, seed: 114 }), "both", (r, i) => (r === 0 ? { rust: [0.8, 0, 0, 0], deep: 0.05, seed: i } : { rust: [0.3, 0, 0, 0], deep: 0.07, seed: i + 9 }));
  for (const x of [0.33, 0.83]) rivet(foot, [x, 0.12, 0.43], [0, 0.4, 1], 0.026);
  // Its edges are kicked bright.
  for (const [p, q] of [[[0.6, 0.135, 0.425], [0.6, 0.06, 0.452]], [[0.58, 0.135, 0.42], [0.33, 0.135, 0.42]], [[0.62, 0.135, 0.42], [0.83, 0.135, 0.42]]] as const) shine(foot, p, q, [0, 0.6, 1], 0.009, 0.75);
}

export function stokerParts(): Part[] {
  const make = (): PaintMesh => new PaintMesh();
  const parts: Part[] = [];
  const add = (bone: string, mesh: PaintMesh, lit?: Part["lit"]): void => void (mesh.data.length && parts.push({ bone, mesh, ...(lit && { lit }) }));
  const [belly, fire, doorPlate, gleam, chest, skull, eyes, box, hot] = [make(), make(), make(), make(), make(), make(), make(), make(), make()];
  const flames = FLAMES.map(make);
  boiler(belly);
  firebox(belly, fire, flames);
  const [cock, flap] = [make(), make()];
  valve(cock, flap);
  belly.take(cock);
  belly.take(moved(cock, "mirror"));
  const torn = make();
  stump(torn);
  belly.take(torn);
  belly.take(moved(torn, "mirror"));
  add("belly", belly);
  add("belly", fire, "weak");
  flames.forEach((mesh, i) => add(`flame${i}`, mesh, "weak"));
  door(doorPlate, gleam);
  add("door", doorPlate);
  add("gleam", gleam, "weak");
  add("valveL", flap);
  add("valveR", moved(flap, "mirror"));
  const [draft, glass] = [make(), make()];
  sideDraft(draft, glass);
  add("piece-valve-left", draft);
  add("piece-valve-left", glass, "weak");
  add("piece-valve-right", moved(draft, "mirror"));
  add("piece-valve-right", moved(glass, "mirror"), "weak");
  const pipe = make();
  dome(chest, pipe);
  add("stack", pipe);
  ([1, 2] as const).forEach((n) => {
    for (const [bone, list] of [[`heat${n}`, CRACKS[n - 1]!.low], [`heat${n}up`, CRACKS[n - 1]!.high]] as const) {
      const [lips, glows] = [make(), make()];
      for (const line of list) crack(lips, glows, line);
      const [x, y, z] = bone.endsWith("up") ? HEAT.high : HEAT.low;
      const shrunk = new Matrix4().makeTranslation(x, y, z).multiply(new Matrix4().makeScale(HEAT.small, HEAT.small, HEAT.small)).multiply(new Matrix4().makeTranslation(-x, -y, -z));
      add(bone, moved(lips, shrunk));
      add(bone, moved(glows, shrunk), "threat");
    }
  });
  // The joints that carry the shoulders: they close the slit between plate and dome.
  for (const way of [1, -1]) tube(chest, [0.3 * way, 2.45, 0], [0.86 * way, 2.5, 0], [{ k: 0, w: 0.13 }, { k: 0.55, w: 0.13 }, { k: 0.6, w: 0.1 }, { k: 1, w: 0.1 }], iron({ light: -0.18, seed: 27 }), { sides: 8, ends: "none" });
  add("chest", chest);
  head(skull, eyes);
  add("head", skull);
  add("head", eyes, "threat");
  coalBox(box, hot);
  add("box", box);
  add("box", hot, "threat");
  const big = make();
  shoulder(big);
  add("plateL", big);
  add("plateR", moved(big, "mirror"));
  for (const s of ["L", "R"] as const) {
    const [upper, fore, cyl, rodMesh, fist] = [make(), make(), make(), make(), make()];
    arm(s, upper, fore, cyl, rodMesh);
    if (s === "L") can(fore, J.foreL, J.handL, 0.17, 0.99, 0.265, [0, 0, 1]);
    else can(fore, J.foreR, J.handR, 0.24, 0.72, 0.23, [0, 1, 0]);
    if (s === "L") leftFist(fist);
    else rightFist(fist);
    add(`arm${s}`, upper);
    add(`fore${s}`, fore);
    add(`cyl${s}`, cyl);
    add(`rod${s}`, rodMesh);
    add(`hand${s}`, fist);
  }
  const tool = make();
  shovel(tool);
  add("shovel", tool);
  const limb = [make(), make(), make()] as const;
  leg(...limb);
  (["thigh", "shin", "foot"] as const).forEach((name, i) => {
    add(`${name}L`, limb[i]!);
    add(`${name}R`, moved(limb[i]!, "mirror"));
  });
  COALS.forEach((at, i) => {
    const [cold, warm] = [make(), make()];
    lump(cold, at, 0.15, i + 80, iron({ light: -0.36, rust: 0 }), { mesh: warm, coat: plain("#ff4a22"), share: 0.45 });
    add(`coal${i}`, cold);
    add(`coal${i}`, warm, "threat");
  });
  return parts;
}
