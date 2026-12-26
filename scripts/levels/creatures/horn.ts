import { FAN, horn } from "../../../src/levels/foes/horn";
import { type Look, type PaintMesh, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Bone, type Creature, lerp, loft, type Part, smooth } from "../../arena/creatures/rig";
import type { Effects } from "../things";
import { acts, C, face, light, piece, pin, SIDES, TURN } from "./opera-chamber";

const { tune } = horn;
const bones: Bone[] = [
  { name: "coil", at: [0, 0.55, 0] },
  { name: "bell", parent: "coil", at: [0, 0.55, -0.07] },
  { name: "pearl", parent: "bell", at: [0, 0.55, 0.278] },
];
for (const side of SIDES) bones.push(
  { name: `wing${side}`, parent: "coil", at: [side * 0.426, 0.616, -0.073] },
  { name: `quills${side}`, parent: `wing${side}`, at: [side * 0.814, 0.906, -0.077] },
);
for (let i = 0; i < 3; i++) bones.push({ name: `valve${i}`, parent: "coil", at: [(i - 1) * 0.11, 0.847, -0.24] });

/** Run two turns of pipe behind the bell. The coils narrow inwards and pass behind the crook. */
function tubing(mesh: PaintMesh): void {
  const loops: Vec3[][] = [];
  for (let i = 0; i <= 62; i++) {
    const a = ((i - 8) / 28) * TURN, k = i / 62;
    const c = Math.cos(a), s = Math.sin(a);
    const radius = 0.062 - 0.025 * k;
    const x = 0.55 - 0.36 * k, y = 0.46 - 0.298 * k;
    loops.push(Array.from({ length: 8 }, (_, j): Vec3 => {
      const around = j * TURN / 8;
      const bulge = radius * Math.cos(around);
      return [c * (x + bulge), 0.517 + s * (y + bulge), -0.068 - 0.14 * k - radius * Math.sin(around)];
    }));
  }
  loft(mesh, loops, (band, panel) => band % 13 === 2 ? C.bronze : panel === 5 ? C.gilt : panel < 4 ? C.bronze : C.brass);
  // Join the outer and inner ends back into the instrument.
  mesh.wire([[-0.12, 0.053, -0.068], [-0.095, 0.115, -0.177], [0.09, 0.37, -0.18], [0, 0.55, -0.113]], 0.059, C.brass, 9);
  mesh.wire([[0.171, 0.447, -0.208], [0.25, 0.53, -0.218], [0.202, 0.667, -0.224], [-0.21, 0.667, -0.224],
    [-0.393, 0.527, -0.181], [-0.5, 0.641, -0.17], [-0.5, 0.905, -0.16], [-0.408, 1.005, -0.15]], 0.031, C.gilt, 8);
  mesh.bar([-0.441, 0.97, -0.15], [-0.381, 1.036, -0.15], 0.049, C.brass, 10);
  mesh.bar([-0.403, 1.012, -0.15], [-0.383, 1.033, -0.15], 0.067, C.ivory, 10);
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 0.11;
    mesh.lathe(x, 0.596, -0.24, [[0, 0], [0.046, 0], [0.047, 0.242], [0.035, 0.264], [0, 0.264]], C.bronze, 8);
    for (const y of [0.631, 0.819]) mesh.lathe(x, y, -0.24, [[0.046, 0], [0.053, 0.006], [0.053, 0.024], [0.046, 0.031]], C.gilt, 8);
  }
  for (const side of SIDES) {
    mesh.bar([0, 0.551, -0.083], [side * 0.427, 0.616, -0.073], 0.055, C.wood, 8);
    mesh.bar([side * 0.218, 0.591, -0.069], [side * 0.295, 0.805, -0.102], 0.031, C.brass, 7);
    mesh.bar([side * 0.265, 0.284, -0.124], [side * 0.364, 0.204, -0.087], 0.027, C.velvet, 7);
  }
}

function trumpet(list: Part[]): void {
  const mesh = piece(list, "bell");
  const hot = piece(list, "bell", "threat");
  const y = FAN.up;
  // A continuous flared surface folds over the lip and shrinks back into the lining.
  const bands = [C.bronze, C.gilt, C.wood, C.brass, C.brass, C.gilt, C.brass, C.gilt, C.bronze, C.fold, C.velvet, C.black, C.black];
  face(mesh, 0, y, [[-0.13, 0.088], [-0.014, 0.112], [0.02, 0.13], [0.096, 0.152], [0.196, 0.191],
    [0.273, 0.251], [0.356, 0.355], [0.398, 0.412], [0.424, 0.427], [0.44, 0.4], [0.391, 0.339],
    [0.284, 0.222], [0.144, 0.132]], (band, panel) => band === 4 && panel % 3 === 1 ? C.bronze : bands[band]!, 24);
  face(hot, 0, y, [[0.438, 0.391], [0.426, 0.37], [0.414, 0.364]], C.ember, 24, "none");
  face(hot, 0, y, [[0.308, 0.235], [0.285, 0.21]], C.ember, 24, "none");
  for (let i = 0; i < 12; i++) {
    const a = i * TURN / 12;
    const c = Math.cos(a), s = Math.sin(a);
    mesh.bar([c * 0.244, y + s * 0.244, 0.313], [c * 0.337, y + s * 0.337, 0.396], 0.009, i % 3 ? C.bronze : C.gilt);
    mesh.bar([c * 0.14, y + s * 0.14, 0.08], [c * 0.198, y + s * 0.198, 0.2], 0.009, C.gilt);
    if (i % 3 === 0) pin(mesh, c * 0.326, y + s * 0.326, 0.406, 0.023);
  }
  face(mesh, 0, y, [[0.127, 0.093], [0.213, 0.136], [0.263, 0.121], [0.258, 0.09]], band => band === 1 ? C.gilt : C.bronze);
  face(piece(list, "pearl", "weak"), 0, y, [[0.16, 0.026], [0.198, 0.089], [0.276, 0.118], [0.339, 0.102], [0.387, 0.037]], C.amber, 14);
}

/** Pointed, ridged vanes, a buff web underneath a lighter leading edge. */
function feather(mesh: PaintMesh, side: number, root: Vec3, tip: Vec3, width: number, shade: Look): void {
  const length = Math.hypot(tip[0] - root[0], tip[1] - root[1]);
  const up = (tip[0] - root[0]) / length, back = (root[1] - tip[1]) / length;
  const rows = [[0, 0.32], [0.31, 0.99], [0.69, 0.69], [1, 0]].map(([k, w]) => {
    const x = lerp(root[0], tip[0], k), y = lerp(root[1], tip[1], k) + 0.019 * Math.sin(k * Math.PI), z = lerp(root[2], tip[2], k);
    const row: Vec3[] = [[side * x, y, z + 0.044 * w], [side * (x + back * width * w), y + up * width * w, z],
      [side * x, y, z - 0.038 * w], [side * (x - back * width * w), y - up * width * w, z]];
    return side > 0 ? row.reverse() : row;
  });
  loft(mesh, rows, (_, panel) => panel === (side > 0 ? 2 : 0) ? C.ivory : panel === 3 ? shade : C.bone);
}

function parts(): Part[] {
  const list: Part[] = [];
  tubing(piece(list, "coil"));
  trumpet(list);
  for (let i = 0; i < 3; i++) {
    const mesh = piece(list, `valve${i}`);
    const x = (i - 1) * 0.11;
    mesh.lathe(x, 0.788, -0.24, [[0.018, 0], [0.018, 0.17], [0.046, 0.184], [0.046, 0.206]], C.brass, 8);
    mesh.lathe(x, 0.988, -0.24, [[0.049, 0], [0.046, 0.014], [0, 0.021]], C.ivory, 8);
  }
  for (const side of SIDES) {
    const shoulder = piece(list, `wing${side}`), flights = piece(list, `quills${side}`);
    const joint: Vec3 = [side * 0.814, 0.906, -0.077];
    const base: Vec3 = [side * 0.426, 0.616, -0.073];
    shoulder.bar(base, joint, 0.074, C.velvet, 9);
    shoulder.bar([base[0], 0.668, -0.018], [joint[0], 0.941, -0.018], 0.026, C.gilt, 8);
    for (const [x, y, z] of [base, joint]) {
      face(shoulder, x, y, [[z - 0.061, 0.089], [z + 0.066, 0.095], [z + 0.085, 0.061]], C.brass, 10);
      pin(shoulder, x, y, z + 0.09, 0.044);
    }
    for (let i = 0; i < 4; i++) {
      feather(shoulder, side, [0.439 + i * 0.086, 0.603 + i * 0.07, -0.06], [0.662 + i * 0.076, 0.387 + i * 0.048, -0.12], 0.107, C.velvet);
    }
    const tips: Vec3[] = [[1.5, 1.2, -0.159], [1.458, 0.99, -0.196], [1.409, 0.79, -0.244],
      [1.345, 0.599, -0.271], [1.258, 0.437, -0.314], [1.139, 0.314, -0.324], [1.007, 0.23, -0.34]];
    tips.forEach((tip, i) => {
      feather(flights, side, [0.796, 0.916 - i * 0.035, -0.075], tip, 0.112, i % 2 ? C.steel : C.bone);
      feather(flights, side, [0.786, 0.914 - i * 0.029, -0.028], [0.78 + (tip[0] - 0.78) * 0.57, lerp(0.914, tip[1], 0.6), -0.061 - 0.012 * i], 0.087, C.bone);
    });
    flights.wire([joint, [side * 1.083, 1.087, -0.09], [side * 1.367, 1.166, -0.142]], 0.026, C.brass, 8);
    for (let i = 0; i < 3; i++) feather(flights, side, [0.769, 0.878 - i * 0.037, -0.021], [1.024 - i * 0.058, 0.898 - i * 0.128, 0], 0.075, C.fold);
  }
  return list;
}

export const loose = /^(wing|quills|valve)/;
export const creature: Creature = {
  name: "horn", height: tune.tall, shadow: 0.58, bones, parts, rim: 0.27,
  acts: acts(tune, "fly", 0.48, "peal"),
  pose(rig, act, t, { time, speed, seed }) {
    const phase = time * TURN / (act === "idle" ? 0.8 : 0.48) + seed;
    let beat = Math.sin(phase) * 0.43 - 0.19, flex = Math.sin(phase - 1.04) * 0.35 - 0.24;
    let pitch = 0, roll = 0, bell = 1, lift = 0.047 * Math.cos(phase), thrust = 0;
    let press = 0;
    if (act === "fly") {
      roll = -0.075 * speed.left;
      pitch = 0.046 * speed.ahead;
    } else if (act === "rise") {
      const raise = smooth(0.09, 0.6, t);
      beat = lerp(0.35, beat, raise);
      flex = lerp(-1.74, flex, raise);
      pitch = -0.47 * (1 - raise);
      bell = 0.73 + 0.27 * raise;
    } else if (act === "windup") {
      const gather = smooth(0, 0.53, t), aim = smooth(0.5, 0.82, t);
      beat = lerp(beat, 0.65, gather);
      flex = lerp(flex, -0.41, gather);
      pitch = -0.38 * (gather - aim);
      lift *= 1 - gather;
      bell = 1 + 0.24 * gather + 0.015 * Math.sin(t * 55);
      thrust = -0.105 * (gather - aim);
      press = gather;
    } else if (act === "peal") {
      const kick = smooth(0, 0.12, t), ease = smooth(0.14, tune.lunge, t);
      beat = 0.65 - 1.52 * kick + 0.48 * ease;
      flex = -0.41 - 0.48 * smooth(0.04, 0.17, t) + 0.57 * ease;
      pitch = -0.45 * kick + 0.66 * ease;
      bell = 1.24 - 0.35 * kick + 0.11 * ease;
      thrust = -0.25 * (kick - ease);
      press = 1 - kick;
    } else if (act === "rest" || act === "flinch" || act === "stagger") {
      const end = act === "rest" ? tune.rest : act === "flinch" ? tune.flinch : tune.stagger;
      const sink = 1 - smooth(end * 0.4, end, t);
      pitch = (act === "rest" ? 0.21 : -0.27 * Math.cos(t * 10)) * sink;
      roll = (act === "stagger" ? 0.53 : 0.08) * Math.sin(13 * t) * sink;
      beat = lerp(beat, -0.39 + 0.16 * Math.sin(phase), sink);
      flex -= 0.17 * sink;
    } else if (act === "death") {
      const fall = smooth(0, 0.72, t);
      roll = 2.86 * fall;
      beat -= fall;
      flex -= 0.75 * fall;
      lift -= 0.38 * fall;
      pitch = 0.42 * fall;
    }
    rig.move("coil", 0, lift, thrust).turn("coil", pitch, 0, roll);
    rig.size("bell", bell, bell, 1).size("pearl", 1 / bell, 1 / bell, 1);
    for (const side of SIDES) {
      rig.turn(`wing${side}`, 0, side * (0.12 + 0.42 * press), side * beat);
      rig.turn(`quills${side}`, 0, side * (0.13 - 0.2 * beat), side * flex);
    }
    for (let i = 0; i < 3; i++) {
      const down = smooth(i * 0.18, i * 0.18 + 0.28, press);
      rig.move(`valve${i}`, 0, -0.105 * down, 0);
    }
  },
  glow: (act, t) => light(act, t, tune, "peal", 0.03),
};

export const effects: Effects = ({ sound, burst, quick }) => ({
  show({ w }) {
    for (const foe of w.foes) {
      if (foe.who !== "horn" || foe.mood !== "windup") continue;
      const y = foe.y + FAN.up;
      const length = 0.2 + 1.04 * smooth(0, tune.windup, foe.t);
      const x = foe.x + FAN.front * Math.sin(foe.heading), z = foe.z + FAN.front * Math.cos(foe.heading);
      for (let i = -2; i <= 2; i++) {
        const a = foe.heading + i * FAN.spread;
        quick.beam([x, y, z], [x + length * Math.sin(a), y, z + length * Math.cos(a)], 0.022, C.ember.color, 1.3);
      }
    }
  },
  happen(event) {
    if (event.kind === "bolt" && event.bolt === FAN.kind && event.what === "broken") {
      burst([event.x, event.y, event.z], 9, C.ember.color, 2, 0.034);
      sound("mirror-bounce", event, 0.53, 0.84);
      return true;
    }
    if (event.kind === "windup" && event.who === "horn") sound("phone-ring", event, 0.66, 0.71);
    if (event.kind === "lunge" && event.who === "horn") {
      sound("phone-blast", event, 0.86, 0.73);
      return true;
    }
  },
});
