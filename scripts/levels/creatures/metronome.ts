import { metronome, SNAP } from "../../../src/levels/foes/metronome";
import type { PaintMesh, Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Bone, type Creature, loft, type Part, ring, smooth } from "../../arena/creatures/rig";
import type { Effects } from "../things";
import { acts, C, face, jewel, light, piece, pin, SIDES, TURN } from "./opera-chamber";

const { tune } = metronome;
const STRIDE = 0.98;
const legs = SIDES.map(side => ({
  side, upper: `crank${side}`, lower: `rod${side}`, shoe: `shoe${side}`,
  hip: [side * 0.245, 0.31, 0] as Vec3,
  knee: [side * 0.275, 0.19, -0.165] as Vec3,
  ankle: [side * 0.235, 0.09, 0] as Vec3,
}));
const bones: Bone[] = [
  { name: "tray", at: [0, 0.34, 0] },
  { name: "case", parent: "tray", at: [0, 0.46, -0.185] },
  { name: "needle", parent: "case", at: [0, 0.66, 0.365] },
  { name: "key", parent: "case", at: [0, 0.85, -0.36] },
];
for (const leg of legs) bones.push(
  { name: leg.upper, parent: "tray", at: leg.hip },
  { name: leg.lower, parent: leg.upper, at: leg.knee },
  { name: leg.shoe, parent: leg.lower, at: leg.ankle },
);

/** Half widths and back/front edges. The clipped corners carry the case's gilt rails. */
function panel(y: number, w: number, back: number, front: number, cut = 0.045): Vec3[] {
  return [[-w + cut, y, front], [w - cut, y, front], [w, y, front - cut], [w, y, back + cut],
    [w - cut, y, back], [-w + cut, y, back], [-w, y, back + cut], [-w, y, front - cut]];
}

function mouth(parts: Part[], upper: boolean): void {
  const name = upper ? "case" : "tray";
  const mesh = piece(parts, name);
  const lip = piece(parts, name, "threat");
  const y = upper ? 0.55 : 0.38;
  const d = upper ? -1 : 1;
  const start = upper ? 0.55 : 0.27;
  loft(mesh, [panel(start, 0.37, -0.27, 0.36), panel(start + 0.023, 0.4, -0.29, 0.39),
    panel(start + 0.078, 0.4, -0.29, 0.39), panel(start + 0.099, 0.365, -0.26, 0.35)],
  (band, side) => band === 1 ? side % 2 ? C.bronze : C.wood : band === 2 ? C.gilt : C.brass);
  loft(mesh, [panel(y - 0.019, 0.37, -0.25, 0.365), panel(y + 0.019, 0.37, -0.25, 0.365)], C.velvet);
  lip.bar([-0.345, y - d * 0.032, 0.391], [0.345, y - d * 0.032, 0.391], 0.012, C.ember);
  // Alternate the two rows so that the longest teeth pass each other rather than meeting point to point.
  for (let i = upper ? -4 : -3.5; i <= 4; i++) {
    const x = i * 0.078;
    const long = Math.abs(i) === (upper ? 3 : 3.5);
    const z = 0.339 - x * x * 0.49;
    const h = long ? 0.164 : 0.107 + 0.012 * Math.cos(i * 3);
    const rows = [ring([x, y - d * 0.018, z], 0.039, 0.04, 6), ring([x, y + d * 0.043, z + 0.009], 0.032, 0.032, 6),
      ring([x * 0.97, y + d * h, z - 0.015], 0.003, 0.003, 6)];
    loft(mesh, upper ? rows.reverse() : rows, band => band === (upper ? 0 : 1) ? C.ivory : C.bone);
  }
  for (const side of SIDES) {
    if (upper) {
      pin(mesh, side * 0.312, 0.607, 0.396, 0.021);
      mesh.bar([side * 0.35, 0.597, -0.185], [side * 0.374, 0.46, -0.185], 0.055, C.brass, 8);
    } else {
      mesh.bar([0, 0.46, -0.185], [side * 0.401, 0.46, -0.185], 0.094, C.bronze, 10);
      mesh.bar([side * 0.39, 0.46, -0.185], [side * 0.431, 0.46, -0.185], 0.079, C.gilt, 10);
      mesh.lathe(side * 0.425, 0.46, -0.185, [[0, -0.035], [0.01, 0], [0, 0.035]], C.bronze, 8);
    }
  }
}

function cabinet(mesh: PaintMesh): void {
  loft(mesh, [panel(0.62, 0.382, -0.287, 0.318), panel(1.418, 0.095, -0.094, 0.1, 0.023)],
    (_, side) => side % 2 ? C.brass : side === 0 ? C.wood : C.shadow);
  loft(mesh, [panel(1.412, 0.105, -0.104, 0.11, 0.018), panel(1.439, 0.114, -0.11, 0.118, 0.02),
    panel(1.465, 0.092, -0.095, 0.099, 0.02), panel(1.5, 0.068, -0.074, 0.076, 0.015)],
  band => band === 0 ? C.bronze : band === 1 ? C.gilt : C.wood);
  const front = (y: number) => 0.324 - (y - 0.62) * 0.273;
  mesh.quad([-0.29, 0.65, front(0.65)], [0.29, 0.65, front(0.65)], [0.057, 1.4, front(1.4)], [-0.057, 1.4, front(1.4)], C.black);
  for (const side of SIDES) {
    mesh.bar([side * 0.293, 0.645, 0.32], [side * 0.06, 1.4, 0.109], 0.013, C.gilt);
    mesh.bar([side * 0.31, 0.622, -0.29], [side * 0.07, 1.422, -0.094], 0.014, C.brass);
    for (let i = 0; i < 17; i++) {
      const y = 0.711 + i * 0.04, z = front(y) + 0.004;
      const x = 0.26 - (y - 0.711) * 0.307;
      mesh.bar([x * side, y, z], [x * side * (i % 4 ? 0.81 : 0.46), y, z], i % 4 ? 0.005 : 0.009, i % 4 ? C.bone : C.ivory);
    }
    for (let i = -2; i <= 2; i++) {
      const z = 0.059 * i, y = 1.033 - 0.066 * Math.abs(i);
      const end: Vec3 = [side * (0.383 - (y - 0.62) * 0.36), y, z];
      mesh.bar([side * 0.351, 0.709, z], end, 0.02, C.black, 6);
      mesh.bar([side * 0.354, 0.709, z + 0.02], [end[0], y, z + 0.02], 0.007, C.brass);
    }
  }
  mesh.bar([0, 0.85, -0.19], [0, 0.85, -0.37], 0.048, C.bronze, 10);
  face(mesh, 0, 0.66, [[0.293, 0.067], [0.364, 0.068], [0.374, 0.056]], C.bronze);
}

function parts(): Part[] {
  const list: Part[] = [];
  mouth(list, false);
  mouth(list, true);
  const throat = piece(list, "tray", "plain", ([, y]) => ({ bone: "case", share: smooth(0.35, 0.58, y) }));
  loft(throat, [panel(0.345, 0.305, -0.28, 0.12), panel(0.467, 0.291, -0.26, 0.02), panel(0.585, 0.316, -0.28, 0.136)],
    (_, side) => side === 0 ? C.black : C.velvet);
  cabinet(piece(list, "case"));
  const key = piece(list, "key");
  for (const side of SIDES) face(key, side * 0.09, 0.85, [[-0.39, 0.057], [-0.4, 0.086], [-0.37, 0.096], [-0.335, 0.078], [-0.35, 0.057], [-0.39, 0.057]],
    band => band === 1 ? C.gilt : C.brass, 10, "none");
  const needle = piece(list, "needle");
  needle.box(0, 0.647, 0.365, 0.034, 0.755, 0.03, C.gilt, "");
  needle.box(0, 1.319, 0.368, 0.055, 0.087, 0.036, C.ivory, "");
  pin(needle, 0, 0.66, 0.388, 0.055);
  jewel(list, needle, "needle", 0.94, 0.382, 0.104);
  for (const { hip, knee, ankle, upper, lower, shoe, side } of legs) {
    const crank = piece(list, upper), rod = piece(list, lower), sole = piece(list, shoe);
    crank.bar(hip, knee, 0.062, C.bronze, 8);
    rod.bar(knee, ankle, 0.05, C.brass, 8);
    for (const [x, y, z] of [knee, ankle]) {
      const mesh = y === knee[1] ? rod : sole;
      mesh.bar([x - 0.057, y, z], [x + 0.057, y, z], 0.063, C.gilt, 8);
      mesh.lathe(x + side * 0.049, y, z, [[0, -0.045], [0.038, 0], [0, 0.045]], C.bronze, 8);
    }
    const x = ankle[0];
    loft(sole, [ring([x, 0, 0.035], 0.121, 0.222, 10), ring([x, 0.035, 0.035], 0.129, 0.226, 10),
      ring([x, 0.076, 0.04], 0.127, 0.216, 10), ring([x, 0.117, 0.005], 0.085, 0.135, 10)],
    band => band === 0 ? C.shadow : band === 1 ? C.brass : C.wood);
    for (const toe of [-1, 0, 1]) sole.bar([x + toe * 0.064, 0.085, 0.11], [x + toe * 0.071, 0.061, 0.245 - Math.abs(toe) * 0.025], 0.023, C.ivory);
  }
  return list;
}

export const loose = /^key/;
export const creature: Creature = {
  name: "metronome", height: tune.tall, shadow: 0.52, bones, parts, rim: 0.25,
  acts: acts(tune, "skitter", STRIDE / tune.speed, "snap"),
  pose(rig, act, t, { time, seed, way, speed }) {
    const run = act === "skitter";
    const cycle = way / STRIDE + seed * 0.31;
    const tick = time * (run ? 15 : 8) + seed;
    const beat = Math.sin(tick);
    let open = 0.027 + 0.034 * beat * beat, lift = 0, pitch = 0, slide = 0, air = 0;
    let swing = 0.34 * beat;
    if (run) {
      lift = -0.035 + 0.021 * Math.cos(cycle * TURN * 2);
      pitch = 0.106;
      open += 0.13 * Math.abs(beat);
    } else if (act === "windup") {
      const gather = smooth(0, 0.47, t);
      open += 0.62 * gather;
      swing = swing * (1 - gather) + 0.025 * Math.sin(68 * t) * gather;
      slide = -0.072 * gather;
      lift = -0.085 * gather;
      pitch = -0.064 * gather;
    } else if (act === "snap") {
      const close = smooth(SNAP - 0.115, SNAP, t);
      air = Math.sin(Math.PI * Math.min(t / 0.32, 1));
      open = 0.68 * (1 - close);
      pitch = -0.064 + 0.225 * close;
      slide = -0.072 + 0.22 * smooth(0, SNAP, t) - 0.12 * smooth(SNAP, tune.lunge, t);
      lift = -0.085 + 0.34 * air;
      swing = -0.31 * Math.sin(close * Math.PI);
    } else if (act === "rest") {
      const heavy = 1 - smooth(0.13, 0.77, t);
      lift = -0.085 * heavy;
      pitch = 0.161 * heavy;
      open = 0.14 * Math.abs(Math.sin(t * 13)) * heavy;
      swing *= 1 - heavy;
    } else if (act === "rise") {
      const up = smooth(0.06, 0.55, t);
      lift = -0.145 * (1 - up);
      open = 0.5 * Math.sin(up * Math.PI);
      swing *= up;
    } else if (act === "death") {
      const drop = smooth(0, 0.61, t);
      lift = -0.115 * drop;
      open = 1.28 * drop;
      swing = 1.65 * drop;
    } else if (act === "flinch" || act === "stagger") {
      const fall = smooth(0, 0.11, t) * (1 - smooth(0.11, act === "flinch" ? tune.flinch : tune.stagger, t));
      pitch = -0.28 * fall;
      swing = 0.53 * fall * Math.sin(19 * t);
      open += 0.26 * fall;
    }
    rig.move("tray", 0, lift, slide).turn("tray", pitch).turn("case", -open).turn("needle", 0, 0, swing);
    rig.turn("key", 0, 0, 0.24 * Math.floor(tick / Math.PI) + 0.24 * smooth(0, 0.16, (tick / Math.PI) % 1));
    for (const { upper, lower, shoe, side, ankle } of legs) {
      const phase = cycle + side * 0.25;
      const k = phase - Math.floor(phase);
      const stride = run ? STRIDE * (k < 0.5 ? 0.25 - k : -0.25 + 0.5 * smooth(0.5, 1, k)) : 0;
      const step = run && k > 0.5 ? Math.sin((k - 0.5) * TURN) : 0;
      const across = Math.max(-0.5, Math.min(0.5, speed.left / tune.speed));
      const target: Vec3 = [ankle[0] + stride * across, 0.09 + 0.1 * step + air * 0.32, stride - 0.064 * air];
      rig.reach(upper, lower, ankle, target, [side * 0.36, 0.26, -0.68]);
      // Cancel all three parent turns, keeping the broad soles flat at contact.
      const turn = rig.turns[rig.at(shoe)]!;
      turn.copy(rig.turns[rig.at("tray")]!).multiply(rig.turns[rig.at(upper)]!).multiply(rig.turns[rig.at(lower)]!).invert();
    }
  },
  glow: (act, t) => light(act, t, tune, "snap", SNAP),
};

export const effects: Effects = ({ sound, burst }) => ({
  show({ w, dream, dt }) {
    for (const foe of w.foes) {
      if (foe.who !== "metronome" || foe.mood !== "chase") continue;
      const click = dream * 15 + foe.id;
      if (Math.floor(click / Math.PI) !== Math.floor((click - dt * 15) / Math.PI)) sound("clock-tick", foe, 0.25, 1.32);
    }
  },
  happen(event) {
    if (event.kind === "windup" && event.who === "metronome") sound("teeth-chatter", event, 0.82, 0.82);
    if (event.kind === "attack" && event.who === "metronome" && event.blow) {
      sound("teeth-bite", event, 1.1, 0.88);
      burst([event.x, event.y, event.z], 7, C.ember.color, 1.5, 0.035);
      return true;
    }
  },
});
