import { organ, SHELL } from "../../../src/levels/foes/organ";
import { type PaintMesh, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Bone, type Creature, loft, type Part, ring, smooth, through } from "../../arena/creatures/rig";
import type { Effects } from "../things";
import { acts, face as medal, piece, SIDES, TURN as TAU } from "./opera-chamber";
import { C, jewel } from "./opera-pit";

const { tune } = organ;
const STRIDE = 0.88;
const pipes = [-2, -1, 0, 1, 2] as const;
const bones: Bone[] = [
  { name: "frame", at: [0, 0, 0] }, { name: "hips", parent: "frame", at: [0, 0.71, 0] },
  { name: "case", parent: "hips", at: [0, 0.76, 0] }, { name: "jaw", parent: "case", at: [0, 0.83, 0.292] },
  { name: "bellows", parent: "case", at: [0, 1.18, -0.31] },
];
for (const s of SIDES) {
  bones.push({ name: `leg${s}`, parent: "hips", at: [s * 0.33, 0.71, 0] });
  bones.push({ name: `boot${s}`, parent: "frame", at: [s * 0.33, 0.16, 0] });
}
for (const i of pipes) bones.push({ name: `pipe${i}`, parent: "case", at: [i * 0.212, 1.59, -0.06] });
for (let k = 0; k < 11; k++) bones.push({ name: `key${k}`, parent: "case", at: [(k - 5) * 0.087, 1.082, 0.32] });

/** Pipes splay from a common wind chest. A dark return down the bore keeps their mouths open from above. */
function flue(list: Part[], i: number): void {
  const bone = `pipe${i}`, pipe = piece(list, bone), heat = piece(list, bone, "threat");
  const top = 2.8 - Math.abs(i) * 0.205;
  const x = (y: number) => i * (0.212 + 0.157 * (y - 1.59) / (top - 1.59));
  const profile = [[1.52, 0.08], [1.7, 0.09], [1.77, 0.105], [top - 0.17, 0.105], [top - 0.095, 0.119], [top - 0.055, 0.128], [top, 0.128], [top, 0.096], [top - 0.16, 0.08]] as const;
  loft(pipe, profile.map(([h, r]) => ring([x(h), h, -0.06], r, r, 12)), (j, k) => {
    if (j === 7) return C.ink;
    if (j === 6 || j === 4 || k === 1) return C.polish;
    if (j === 1 || j === 5 || k === 4 || k === 9) return C.bronze;
    return C.brass;
  }, "none");
  for (const h of [1.738, top - 0.225]) {
    loft(pipe, [ring([x(h), h, -0.06], 0.115, 0.115, 12), ring([x(h + 0.035), h + 0.035, -0.06], 0.114, 0.114, 12)], C.bronze, "none");
  }
  heat.lathe(x(top - 0.11), top - 0.11, -0.06, [[0.086, 0], [0, 0.008]], C.fire, 12);
  const lip = (h: number, w: number, z: number): Vec3 => [x(top - h) + w, top - h, z];
  pipe.quad(lip(0.383, -0.063, 0.052), lip(0.383, 0.063, 0.052), lip(0.249, 0.063, 0.052), lip(0.249, -0.063, 0.052), C.ink);
  heat.quad(lip(0.35, -0.05, 0.057), lip(0.35, 0.05, 0.057), lip(0.283, 0.05, 0.057), lip(0.283, -0.05, 0.057), C.fire);
  pipe.bar(lip(0.385, -0.071, 0.046), lip(0.385, 0.071, 0.046), 0.022, C.polish);
}

function leg(list: Part[], s: number): void {
  const x = s * 0.33, leg = piece(list, `leg${s}`), boot = piece(list, `boot${s}`);
  boot.box(x, 0, 0.075, 0.42, 0.062, 0.61, C.ink, "");
  boot.box(x, 0.062, 0.075, 0.415, 0.024, 0.602, C.brass, "");
  loft(boot, [ring([x, 0.08, 0.076], 0.204, 0.304, 10), ring([x, 0.17, 0.049], 0.19, 0.272, 10), ring([x, 0.23, -0.01], 0.134, 0.166, 10)], C.violet);
  for (const k of [-1, 0, 1]) boot.box(x + k * 0.119, 0.081, 0.309 - Math.abs(k) * 0.029, 0.09, 0.07, 0.12, C.bronze, "");
  leg.lathe(x, 0, 0, [[0.086, 0.12], [0.123, 0.18], [0.116, 0.25], [0.097, 0.35], [0.14, 0.4], [0.131, 0.5], [0.106, 0.55], [0.16, 0.63], [0.159, 0.77]], C.violet, 10);
  for (const h of [0.19, 0.391, 0.472, 0.615]) leg.lathe(x, h, 0, [[0.103, -0.015], [0.16, 0], [0.16, 0.033], [0.116, 0.046]], C.brass, 10);
  for (const k of SIDES) leg.bar([x + k * 0.107, 0.19, -0.045], [x + k * 0.121, 0.45, -0.045], 0.026, C.bronze, 7);
  medal(leg, x, 0.436, [[0.062, 0.087], [0.159, 0.108], [0.193, 0.072]], C.bronze, 10);
  medal(leg, x, 0.436, [[0.193, 0.05], [0.203, 0.042]], C.polish, 6);
}

function rose(mesh: PaintMesh): void {
  medal(mesh, 0, 1.38, [[0.335, 0.257], [0.385, 0.244]], C.wine, 20);
  for (let i = 0; i < 10; i++) {
    const a = TAU * i / 10;
    const x = Math.sin(a) * 0.189, y = 1.38 + Math.cos(a) * 0.189;
    medal(mesh, x, y, [[0.385, 0.064], [0.419, 0.06], [0.429, 0.046]], C.brass, 8);
    medal(mesh, x, y, [[0.427, 0.038], [0.438, 0.027]], C.velvet, 6);
  }
}

function parts(): Part[] {
  const list: Part[] = [];
  const base = piece(list, "hips"), body = piece(list, "case"), folds = piece(list, "bellows"), jaw = piece(list, "jaw");
  base.box(0, 0.63, 0.025, 1.23, 0.16, 0.765, C.plum, "");
  base.box(0, 0.67, 0.025, 1.36, 0.062, 0.85, C.brass, "");
  base.box(0, 0.73, 0.025, 1.32, 0.06, 0.814, C.violet, "");
  body.box(0, 0.755, 0, 1.14, 0.9, 0.667, C.plum, "");
  body.box(0, 0.77, 0.325, 1.075, 0.86, 0.048, C.violet, "");
  body.box(0, 1.592, 0, 1.26, 0.086, 0.746, C.violet, "");
  body.box(0, 1.644, 0, 1.287, 0.024, 0.769, C.brass, "");
  for (let k = 0; k < 8; k++) {
    const y = 0.836 + k * 0.086;
    folds.box(0, y, -0.365, 0.89, 0.086, 0.119, C.velvet, "");
    folds.box(0, y, -0.413, 0.91, 0.045, 0.074, k % 2 ? C.wine : C.red, "");
  }
  for (const s of SIDES) {
    leg(list, s);
    for (const k of SIDES) {
      const x = s * 0.552, z = k * 0.31;
      body.lathe(x, 0, z, [[0.087, 0.75], [0.085, 0.88], [0.061, 0.92], [0.079, 1.52], [0.097, 1.548], [0.097, 1.615]], C.violet, 8);
      for (const y of [0.82, 1.49, 1.548]) body.lathe(x, y, z, [[0.084, 0], [0.097, 0.017], [0.092, 0.048]], C.brass, 8);
    }
    // Three narrow panels along each side with a raised lancet over the rose.
    for (let k = -1; k <= 1; k++) {
      body.box(s * 0.568, 0.87, k * 0.164, 0.025, 0.601, 0.14, C.velvet, "");
      body.wire([[s * 0.588, 0.887, k * 0.164 - 0.055], [s * 0.588, 1.376, k * 0.164 - 0.055], [s * 0.588, 1.458, k * 0.164], [s * 0.588, 1.376, k * 0.164 + 0.055], [s * 0.588, 0.887, k * 0.164 + 0.055]], 0.013, C.brass);
    }
    const arch: Vec3[] = [[s * 0.472, 1.11, 0.363], [s * 0.472, 1.387, 0.363], [s * 0.409, 1.553, 0.363], [s * 0.253, 1.654, 0.363], [0, 1.804, 0.363]];
    for (let i = 1; i < arch.length; i++) body.twoSided(arch[i - 1]!, arch[i]!, [0, arch[i]![1], 0.36], [0, arch[i - 1]![1], 0.36], C.plum);
    body.wire(arch, 0.033, C.brass, 7);
    body.wire(arch.map(([x, y, z]): Vec3 => [x * 0.84, y * 0.958, z + 0.008]), 0.012, C.polish);
    body.bar([s * 0.499, 0.83, -0.381], [s * 0.499, 1.53, -0.381], 0.036, C.brass, 8);
  }
  rose(body);
  jewel(list, "case", body, 1.38, 0.428, 0.128, 12);
  body.box(0, 0.82, 0.363, 1.02, 0.276, 0.04, C.ink, "");
  piece(list, "case", "threat").box(0, 0.891, 0.39, 0.902, 0.107, 0.015, C.fire, "");
  body.box(0, 1.064, 0.421, 1.08, 0.059, 0.238, C.brass, "");
  jaw.box(0, 0.81, 0.415, 1.05, 0.086, 0.308, C.wine, "");
  jaw.box(0, 0.814, 0.573, 1.053, 0.027, 0.014, C.brass, "");
  for (let k = 0; k < 11; k++) {
    const x = (k - 5) * 0.087, key = piece(list, `key${k}`);
    key.box(x, 0.954, 0.452, 0.081, 0.129, 0.222, C.ivory, "");
    if (k !== 2 && k !== 6 && k !== 9 && k !== 10) key.box(x + 0.042, 1.002, 0.551, 0.044, 0.085, 0.043, C.ink, "");
    jaw.box(x, 0.888, 0.472, 0.073, 0.042, 0.13, C.parchment, "");
  }
  for (const i of pipes) flue(list, i);
  return list;
}

export const loose = /^key/;
export const creature: Creature = {
  name: "organ", height: 2.8, shadow: 0.93, parts, bones, acts: acts(tune, "walk", STRIDE / tune.speed, "volley", 1), burns: [2.8, 0],
  pose(rig, act, t, { time, way, seed }) {
    const breath = Math.sin(2.43 * time + seed);
    const walk = act === "walk", stride = way / STRIDE;
    const pump = act === "windup" ? through([[0, 0], [0.21, -0.21], [0.88, 1], [1.1, 1], [1.24, -0.23]], t)
      : act === "volley" ? through([[0, -0.23], [0.115, -0.54], [0.3, 0.13], [0.5, 0]], t) : 0;
    const open = act === "windup" ? smooth(0.18, 0.98, t) * smooth(tune.windup, 1.096, t) : 0;
    const release = act === "volley" ? smooth(0.42, 0, t) : act === "windup" ? smooth(1.1, tune.windup, t) : 0;
    const sag = act === "rest" ? smooth(0, 0.44, t) * smooth(tune.rest, 1.65, t) : 0;
    const hit = act === "flinch" || act === "stagger" ? Math.sin(smooth(0, act === "flinch" ? tune.flinch : tune.stagger, t) * Math.PI) : 0;
    const fall = act === "death" ? smooth(0.08, 0.73, t) : 0;
    const sink = (walk ? -0.03 * Math.cos(stride * TAU * 2) : 0.008 * breath) - 0.104 * pump - 0.06 * sag - 0.11 * hit - 0.34 * fall;
    if (act === "rise") rig.move("frame", 0, through([[0, -2.81], [0.81, 0.079], [1.058, 0]], t), 0);
    rig.move("hips", 0, sink, 0);
    rig.turn("case", 0.013 * breath - 0.091 * pump + 0.185 * release + 0.128 * sag - 0.185 * hit + 0.643 * fall, 0, walk ? 0.039 * Math.sin(TAU * stride) : hit * 0.124);
    rig.size("bellows", 1, 1, 1.04 + 0.117 * breath + 0.82 * pump);
    rig.turn("jaw", 0.114 + 0.027 * breath + 0.71 * open + 0.37 * sag + 0.4 * hit + 0.9 * fall);
    for (const s of SIDES) {
      // Independent boots keep flat on the floor. Each upper leg is a telescoping piston.
      const k = stride + (s > 0 ? 0 : 0.5), phase = k - Math.floor(k);
      const lift = walk && phase > 0.5 ? 0.13 * Math.sin(TAU * (phase - 0.5)) ** 2 : 0;
      const z = walk ? STRIDE * (phase <= 0.5 ? 0.25 - phase : -0.25 + 0.5 * smooth(0.5, 1, phase)) : 0;
      const h = 0.55 + sink - lift;
      rig.move(`boot${s}`, 0, lift, z);
      rig.turn(`leg${s}`, -Math.atan2(z, h)).size(`leg${s}`, 1, Math.hypot(h, z) / 0.55, 1);
    }
    for (const i of pipes) {
      const tremor = Math.sin(time * 3 + i) * 0.011;
      rig.turn(`pipe${i}`, 0.14 * release - 0.17 * open + tremor - 0.24 * fall, 0, -i * (open * 0.08 + fall * 0.22));
      rig.move(`pipe${i}`, 0, 0.069 * open - 0.092 * release + tremor, 0);
    }
    for (let k = 0; k < 11; k++) {
      const clatter = Math.max(0, Math.sin(time * (open > 0 ? 21 : 4) - k * 1.1 + seed));
      rig.turn(`key${k}`, -(0.094 + 0.38 * open) * clatter + 0.21 * release);
    }
  },
  glow(act, t) {
    const threat = act === "windup" ? 0.51 + 1.4 * smooth(0.09, 1.13, t) : act === "volley" ? 1.9 * smooth(0.44, 0, t) : 0;
    return { weak: act === "rest" ? 1.79 : 1.13, threat, gone: act === "death" ? smooth(0.12, 1, t) : 0 };
  },
};

export const effects: Effects = ({ quick, sound, burst }) => ({
  draws: [SHELL],
  show({ w, k }) {
    for (const bolt of w.bolts) {
      if (bolt.kind !== SHELL) continue;
      const x = bolt.was.x + k * (bolt.x - bolt.was.x), y = bolt.was.y + k * (bolt.y - bolt.was.y), z = bolt.was.z + k * (bolt.z - bolt.was.z);
      const at: Vec3 = [x, y, z];
      quick.box(at, [0.306, 0.306, 0.306], C.fire.color, 1.73, [bolt.t * 11, bolt.t * 6, 0.78]);
      quick.beam(at, [x - bolt.vx * 0.046, y - bolt.vy * 0.046, z - bolt.vz * 0.046], 0.109, C.red.color, 1.13);
      quick.hoop(at, bolt.r, 0.052, C.polish.color, 0, 9);
    }
  },
  happen(e) {
    if ((e.kind === "windup" || e.kind === "lunge") && e.who === "organ") {
      sound(e.kind === "windup" ? "boss-creak" : "phone-blast", e, 0.95, 0.62);
      return true;
    }
    if (e.kind === "bolt" && e.bolt === SHELL) {
      if (e.what === "burst") burst([e.x, e.y, e.z], 6, C.fire.color, 3, 0.066);
      return true;
    }
  },
});
