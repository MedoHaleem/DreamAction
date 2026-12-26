import { harp, SHEAR } from "../../../src/levels/foes/harp";
import { ahead } from "../../../src/levels/world";
import type { PaintMesh, Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Bone, type Creature, lerp, loft, type Part, ring, smooth } from "../../arena/creatures/rig";
import type { Effects } from "../things";
import { acts, C, face, jewel, light, piece, pin, SIDES, TURN } from "./opera-chamber";

const { tune } = harp;
const PIVOT = 0.855;
const STRIDE = 1.62;
const strings = [
  { x: -0.28, low: 1.323, high: 1.942 }, { x: -0.13, low: 1.095, high: 1.918 },
  { x: 0.02, low: 0.944, high: 1.845 }, { x: 0.17, low: 0.982, high: 1.781 },
  { x: 0.32, low: 1.076, high: 1.789 },
];
const bones: Bone[] = [
  { name: "axle", at: [0, PIVOT, 0] },
  { name: "harp", parent: "axle", at: [0, PIVOT, 0] },
];
for (const side of SIDES) bones.push({ name: `blade${side}`, parent: "axle", at: [0, PIVOT, side * 0.042] });
strings.forEach(({ x, high, low }, i) => bones.push({ name: `string${i}`, parent: "harp", at: [x, (high + low) / 2, 0] }));

/** A curved, carved neck. The ribs lie across the sweep, so each bevel follows even the tight curl. */
function scroll(mesh: PaintMesh): void {
  const path = [
    [-0.555, 1.941, 0.089], [-0.427, 1.995, 0.093], [-0.272, 1.977, 0.08], [-0.13, 1.937, 0.083],
    [0.019, 1.859, 0.089], [0.173, 1.771, 0.093], [0.312, 1.783, 0.092], [0.426, 1.867, 0.086],
    [0.476, 1.989, 0.075], [0.474, 2.062, 0.067], [0.526, 2.122, 0.058], [0.591, 2.145, 0.055],
    [0.654, 2.105, 0.046], [0.657, 2.041, 0.04], [0.613, 2.009, 0.035], [0.569, 2.029, 0.028], [0.568, 2.07, 0.019],
  ];
  const rows = path.map(([x, y, r], i) => {
    const before = path[Math.max(0, i - 1)], after = path[Math.min(i + 1, path.length - 1)];
    const theta = Math.atan2(after[1] - before[1], after[0] - before[0]);
    return Array.from({ length: 10 }, (_, j): Vec3 => {
      const a = j * TURN / 10;
      return [x - Math.sin(theta) * r * Math.cos(a), y + Math.cos(theta) * r * Math.cos(a), 1.21 * r * Math.sin(a)];
    });
  });
  loft(mesh, rows, (band, edge) => edge === 0 || edge === 9 ? C.gilt : edge === 4 || edge === 5 ? C.bronze : band < 8 ? C.wood : C.brass);
  for (const side of SIDES) {
    mesh.wire(path.map(([x, y, r]) => [x, y, side * r * 1.16] as Vec3), 0.011, C.brass, 6);
  }
  face(mesh, 0.582, 2.065, [[-0.031, 0.031], [0.035, 0.031]], C.gilt, 10);
}

function frame(mesh: PaintMesh): void {
  // Soundboard and dark inset panels on its two faces.
  const hull = [
    [0, 0.806, 0.115, 0.132], [-0.046, 0.948, 0.163, 0.136], [-0.146, 1.153, 0.162, 0.133],
    [-0.322, 1.481, 0.136, 0.112], [-0.476, 1.778, 0.117, 0.101], [-0.541, 1.96, 0.111, 0.092],
  ];
  loft(mesh, hull.map(([x, y, w, d]) => ring([x, y, 0], w, d, 10)), (_, i) => {
    if (i === 2 || i === 7) return C.brass;
    if (i === 4 || i === 5 || i === 0 || i === 9) return C.velvet;
    return C.wood;
  });
  for (const side of SIDES) {
    for (const edge of SIDES) mesh.wire(hull.map(([x, y, w, d]) => [x + w * 0.59 * edge, y, d * 0.81 * side] as Vec3), 0.012, C.gilt, 6);
    for (let i = 0; i < 5; i++) {
      const y = 1.116 + i * 0.154, x = -0.124 - i * 0.082;
      const z = (0.128 - i * 0.008) * side;
      face(mesh, x, y, [[z - 0.017, 0.05], [z + 0.017, 0.05]], C.brass, 8);
      face(mesh, x, y, [[z - 0.021, 0.034], [z + 0.021, 0.034]], C.black, 8);
    }
  }
  mesh.lathe(-0.536, 1.89, 0, [[0.112, 0], [0.127, 0.037], [0.12, 0.109], [0.093, 0.153], [0, 0.16]], C.brass, 12);
  pin(mesh, -0.529, 1.968, 0.131, 0.055);
  // Heel, fluted pillar and a pair of ornate capitals.
  loft(mesh, [ring([0.025, 0.835, 0], 0.102, 0.124, 10), ring([0.214, 0.932, 0], 0.131, 0.115, 10),
    ring([0.397, 1.065, 0], 0.11, 0.1, 10), ring([0.412, 1.15, 0], 0.083, 0.084, 10)], (_, i) => i === 2 || i === 7 ? C.brass : C.wood);
  mesh.bar([0.402, 1.063, 0], [0.509, 1.912, 0], 0.072, C.wood, 12);
  for (let i = 0; i < 6; i++) {
    const a = i * TURN / 6;
    const x = 0.065 * Math.sin(a), z = 0.065 * Math.cos(a);
    mesh.bar([0.416 + x, 1.168, z], [0.491 + x, 1.77, z], 0.016, i % 3 ? C.brass : C.ivory, 6);
  }
  for (const [x, y] of [[0.419, 1.176], [0.491, 1.769]]) {
    mesh.lathe(x, y, 0, [[0.06, -0.074], [0.101, -0.054], [0.103, -0.035], [0.077, -0.016], [0.084, 0.032], [0.097, 0.049], [0.064, 0.08]], C.brass, 12);
    pin(mesh, x, y, 0.093, 0.029);
  }
  scroll(mesh);
}

/** A double bevel. The inner edge is the hot one; a darker fuller carries the light down the blade. */
function blade(mesh: PaintMesh, hot: PaintMesh, side: number): void {
  const z = side * 0.042;
  const rows = [
    [0.46, 0, 0.001, 0.001], [0.382, 0.192, 0.05, 0.021], [0.26, 0.376, 0.084, 0.03],
    [0.123, 0.64, 0.094, 0.032], [0.013, 0.824, 0.072, 0.033], [-0.041, 0.926, 0.063, 0.03],
  ];
  loft(mesh, rows.map(([x, y, width, d]) => {
    const row: Vec3[] = [[side * (x + 0.23 * width), y, z + d], [side * (x + width), y, z],
      [side * (x + 0.23 * width), y, z - d], [side * (x - width), y, z]];
    return side > 0 ? row : row.reverse();
  }), (_, edge) => (side > 0 ? edge >= 2 : edge === 0 || edge === 3) ? C.ivory : C.steel);
  hot.wire(rows.slice(0, 5).map(([x, y, w]) => [side * (x - w), y, z] as Vec3), 0.012, C.ember, 6);
  mesh.wire(rows.slice(1).map(([x, y, w, d]) => [side * (x + 0.23 * w), y, z + d] as Vec3), 0.009, C.shadow);
  for (const [x, y] of [[0.12, 0.648], [0.177, 0.541]]) pin(mesh, side * x, y, z + 0.033, 0.023);
}

function parts(): Part[] {
  const list: Part[] = [];
  const body = piece(list, "harp");
  frame(body);
  strings.forEach(({ x, low, high }, i) => {
    const bone = `string${i}`;
    const mesh = piece(list, "harp", "plain", ([, y]) => ({ bone, share: Math.sin(Math.PI * (y - low) / (high - low)) }));
    const rows = Array.from({ length: 7 }, (_, index) => ring([x, lerp(low, high, index / 6), 0.036], 0.012, 0.012, 6));
    loft(mesh, rows, (_, index) => index < 2 || index === 5 ? C.ivory : C.gilt);
    for (const y of [low, high]) {
      face(body, x, y, [[-0.116, 0.023], [0.11, 0.025]], C.bronze, 8);
      pin(body, x, y, 0.126, 0.031);
    }
  });
  const axle = piece(list, "axle");
  face(axle, 0, PIVOT, [[-0.19, 0.104], [-0.142, 0.168], [-0.075, 0.146], [0.075, 0.146], [0.108, 0.178], [0.144, 0.161]],
    band => [C.brass, C.bronze, C.shadow, C.gilt, C.velvet, C.bronze][band], 16);
  jewel(list, axle, "axle", PIVOT, 0.157, 0.118);
  for (const side of SIDES) {
    const name = `blade${side}`;
    blade(piece(list, name), piece(list, name, "threat"), side);
  }
  return list;
}

export const loose = /^string/;
export const creature: Creature = {
  name: "harp", height: tune.tall, shadow: 0.61, bones, parts, rim: 0.31,
  acts: acts(tune, "stride", STRIDE / tune.speed, "shear"),
  pose(rig, act, t, { way, seed, time }) {
    const cycle = way / STRIDE + seed * 0.47;
    let height = PIVOT, pitch = 0, yaw = 0, open = 0, sweep = 0, fold = 0;
    let lean = 0.037 * Math.sin(time * 3.4 + seed), tremolo = 0.004;
    if (act === "stride") {
      pitch = 0.12;
      height -= 0.113 + 0.024 * Math.cos(cycle * TURN * 2);
      lean = 0.085 * Math.sin(cycle * TURN);
    } else if (act === "windup") {
      const draw = smooth(0, 0.64, t);
      open = 0.452 * draw;
      height = PIVOT * Math.cos(open) - 0.46 * Math.sin(open);
      pitch = -0.28 * draw;
      yaw = 0.32 * draw;
      tremolo += 0.035 * draw;
    } else if (act === "shear") {
      const spring = smooth(0, 0.18, t), close = smooth(SHEAR.shuts - 0.134, SHEAR.shuts + 0.018, t);
      const brake = smooth(SHEAR.shuts + 0.03, tune.lunge, t);
      open = 0.452 * (1 - spring);
      sweep = 1.48 * spring - 0.65 * brake;
      fold = 0.27 * spring - 1.03 * close;
      height = 0.568 + 0.325 * spring - 0.215 * close + 0.045 * brake + 0.064 * Math.sin(spring * Math.PI);
      pitch = -0.28 + 0.64 * spring - 0.14 * brake;
      yaw = 0.32 - 0.58 * close;
      tremolo = 0.034 * (1 - brake);
    } else if (act === "rest") {
      const free = smooth(0.08, 0.64, t);
      const stand = smooth(0.52, 1.21, t);
      sweep = 0.83 * (1 - free);
      fold = -0.76 * (1 - free);
      open = 0.27 * free * (1 - stand);
      height = lerp(0.723, PIVOT * Math.cos(open) - 0.46 * Math.sin(open), free) + 0.05 * Math.sin(free * Math.PI);
      pitch = (0.22 + 0.1 * free) * (1 - stand);
      yaw = -0.26 * (1 - free);
      tremolo = 0.03 * (1 - stand);
    } else if (act === "rise" || act === "death") {
      const foldUp = act === "rise" ? 1 - smooth(0.06, 0.74, t) : smooth(0, 0.57, t);
      open = 0.83 * foldUp;
      height = PIVOT * Math.cos(open) - 0.46 * Math.sin(open);
      pitch = (act === "rise" ? 0.93 : -1.36) * foldUp;
      lean += 0.24 * foldUp;
      tremolo += 0.047 * foldUp;
    } else if (act === "flinch" || act === "stagger") {
      const stagger = act === "stagger";
      const kick = smooth(0, 0.09, t) * (1 - smooth(0.09, stagger ? tune.stagger : tune.flinch, t));
      open = (stagger ? 0.3 : 0.084) * kick;
      height = PIVOT * Math.cos(open) - 0.46 * Math.sin(open);
      pitch = -0.33 * kick;
      lean = 0.31 * kick * Math.sin(t * 12);
      tremolo = 0.047 * kick;
    }
    rig.move("axle", 0, height - PIVOT, 0).turn("harp", pitch, yaw, lean);
    for (const side of SIDES) {
      const name = `blade${side}`;
      if (act === "stride") {
        const phase = cycle + 0.25 * side;
        const k = phase - Math.floor(phase);
        const step = k > 0.5 ? Math.sin((k - 0.5) * TURN) : 0;
        const z = STRIDE * (k <= 0.5 ? 0.25 - k : -0.25 + 0.5 * smooth(0.5, 1, k));
        const down = height - 0.19 * step;
        const spread = Math.acos(Math.hypot(down, z) / Math.hypot(PIVOT, 0.46)) - Math.atan2(0.46, PIVOT);
        // Turn out first, then pitch in world space to place each point on its exact footprint.
        rig.turn(name, 0, 0, side * spread);
        const q = rig.turns[rig.at(name)]!;
        const a = -0.5 * Math.atan2(z, down), s = Math.sin(a), c = Math.cos(a);
        q.set(s * q.w, -s * q.z, c * q.z, c * q.w);
      } else rig.turn(name, -sweep, side * fold, side * open);
    }
    for (let i = 0; i < strings.length; i++) {
      const vibration = Math.sin(time * (35 + 3 * i) + i * 1.8);
      rig.move(`string${i}`, tremolo * vibration, 0, tremolo * 0.47 * vibration);
    }
  },
  glow: (act, t) => light(act, t, tune, "shear", SHEAR.shuts),
};

export const effects: Effects = ({ quick, burst, sound }) => ({
  show({ w }) {
    for (const foe of w.foes) {
      if (foe.who !== "harp" || foe.mood !== "windup") continue;
      const progress = smooth(0, tune.windup, foe.t);
      for (const side of SIDES) {
        const x = side * SHEAR.halfWidth;
        const start = ahead(foe, 0.32, x, 0.05);
        const end = ahead(foe, tune.lungeSpeed * SHEAR.shuts + tune.reach, x, 0.05);
        const notch = ahead(foe, tune.lungeSpeed * SHEAR.shuts + tune.reach - 0.42, x * 0.35, 0.05);
        quick.beam([start.x, start.y, start.z], [end.x, end.y, end.z], 0.027 + 0.032 * progress, C.ember.color, 0.85 + progress);
        quick.beam([end.x, end.y, end.z], [notch.x, notch.y, notch.z], 0.049, C.ember.color, 1.2);
      }
    }
  },
  happen(event) {
    if (event.kind === "windup" && event.who === "harp") sound("boss-strings", event, 0.82, 1.25);
    if (event.kind === "attack" && event.who === "harp" && event.blow) {
      sound("clock-scythe", event, 0.91, 1.36);
      burst([event.x, event.y, event.z], 9, C.ember.color, 2, 0.036);
      return true;
    }
  },
});
