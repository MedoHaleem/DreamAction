import { drum } from "../../../src/levels/foes/drum";
import { type PaintMesh, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Bone, type Creature, loft, type Part, ring, smooth, through } from "../../arena/creatures/rig";
import type { Effects } from "../things";
import { acts, face as medal, piece, SIDES, TURN as TAU } from "./opera-chamber";
import { C, jewel } from "./opera-pit";

const { tune } = drum;
const bones: Bone[] = [{ name: "axle", at: [0, 0.19, 0] }, { name: "shell", parent: "axle", at: [0, 0.39, 0] }];
const depth = (side: number) => -0.465 - 0.065 * side;
for (const s of SIDES) {
  bones.push({ name: `roller${s}`, parent: "axle", at: [s * 0.39, 0.19, 0] });
  bones.push({ name: `mallet${s}`, parent: "shell", at: [-s * 0.38, 0.64, depth(s)] });
}

function roller(mesh: PaintMesh, s: number): void {
  const at = (x: number, r: number, a: number): Vec3 => [x * s, 0.19 + r * Math.cos(a), r * Math.sin(a)];
  const tyre = [[0.22, 0.147], [0.25, 0.19], [0.52, 0.19], [0.56, 0.147]] as const;
  loft(mesh, tyre.map(([x, r]) => Array.from({ length: 16 }, (_, i) => at(x, r, s * i * TAU / 16))), (row, i) => row === 1 ? (i % 2 ? C.plum : C.ink) : C.violet);
  for (let i = 0; i < 8; i++) {
    const a = TAU * i / 8;
    mesh.bar(at(0.56, 0.04, a), at(0.56, 0.143, a), 0.017, C.brass);
    mesh.bar(at(0.25, 0.18, a), at(0.52, 0.18, a), 0.01, C.bronze);
  }
  const hub = [[0.54, 0.077], [0.59, 0.077], [0.614, 0.053]] as const;
  loft(mesh, hub.map(([x, r]) => Array.from({ length: 8 }, (_, i) => at(x, r, s * i * TAU / 8))), (i) => i === 0 ? C.bronze : C.brass);
}

function mallet(mesh: PaintMesh, s: number): void {
  const along = (k: number): Vec3 => [s * (-0.38 + 1.26 * k), 0.64 + 1.02 * k, depth(s)];
  mesh.bar(along(0), along(1), 0.042, C.violet, 9);
  mesh.bar(along(0.03), along(0.27), 0.053, C.wine, 9);
  for (const k of [0.055, 0.23, 0.27, 0.84, 0.88]) mesh.bar(along(k), along(k + 0.025), 0.062, C.brass, 9);
  const [x, y, z] = along(1);
  const head = [[-0.14, 0.047], [-0.095, 0.116], [-0.02, 0.14], [0.02, 0.14], [0.095, 0.116], [0.14, 0.047]] as const;
  loft(mesh, head.map(([h, r]) => ring([x, y + h, z], r, r, 12)), (i, j) => i === 2 ? C.ivory : j % 3 ? C.wine : C.red);
}

const radial = (a: number, r: number, z: number): Vec3 => [r * Math.cos(a), 0.96 + r * Math.sin(a), z];
function parts(): Part[] {
  const list: Part[] = [];
  const axle = piece(list, "axle"), shell = piece(list, "shell"), hot = piece(list, "shell", "threat");
  axle.bar([-0.6, 0.19, 0], [0.6, 0.19, 0], 0.057, C.brass, 10);
  axle.box(0, 0.16, 0, 0.39, 0.29, 0.28, C.bronze, "");
  medal(axle, 0, 0.295, [[0.14, 0.115], [0.17, 0.102], [0.18, 0.07]], C.brass);
  medal(shell, 0, 0.96, [[-0.32, 0.66], [-0.18, 0.67], [0.18, 0.67], [0.32, 0.66]], C.violet, 32);
  medal(shell, 0, 0.96, [[-0.34, 0.63], [-0.33, 0.63]], C.plum, 32);
  medal(shell, 0, 0.96, [[0.32, 0.62], [0.349, 0.61], [0.359, 0.54], [0.37, 0.17]], C.ivory, 32);
  for (const s of SIDES) {
    roller(piece(list, `roller${s}`), s);
    mallet(piece(list, `mallet${s}`), s);
    const pivot = -s * 0.38;
    medal(shell, pivot, 0.64, [[depth(s) - 0.07, 0.065], [depth(s) - 0.04, 0.09], [-0.31, 0.09]], C.brass);
    const hoop = [[0.235, 0.66], [0.25, 0.72], [0.34, 0.72], [0.38, 0.69], [0.38, 0.61], [0.33, 0.6]] as const;
    const profile = hoop.map(([z, r]) => [z * s, r] as const);
    medal(shell, 0, 0.96, s > 0 ? profile : profile.reverse(), C.wine, 32, "none");
    const band = (r: number, z: number, thick: number, mesh: PaintMesh) => {
      const lip: [number, number][] = [[s * (z - 0.009), r], [s * z, r], [s * z, r - thick]];
      medal(mesh, 0, 0.96, s > 0 ? lip : lip.reverse(), mesh === hot ? C.fire : C.brass, 32, "none");
    };
    band(0.699, 0.384, 0.031, shell);
    band(0.634, 0.384, 0.027, shell);
    band(0.658, 0.385, 0.014, hot);
    medal(shell, 0, 0.96, [[s * 0.264 - 0.012, 0.721], [s * 0.264 + 0.012, 0.721]], C.brass, 32, "none");
  }
  for (let i = 0; i < 16; i++) {
    const a = TAU * i / 16;
    const stud = radial(a, 0.687, 0.394);
    medal(shell, stud[0], stud[1], [[0.377, 0.022], [0.399, 0.014]], C.polish, 6);
    const z = i % 2 ? -0.265 : 0.265;
    shell.bar(radial(a, 0.707, z), radial(a + TAU / 16, 0.707, -z), 0.019, C.parchment, 5);
    shell.bar(radial(a, 0.695, z), radial(a, 0.695, z * 0.57), 0.036, C.brass, 7);
    // Alternating long and short compass points are inlaid in the drumhead.
    shell.quad(radial(a, 0.177, 0.373), radial(a - 0.105, 0.243, 0.374), radial(a, i % 2 ? 0.34 : 0.48, 0.373), radial(a + 0.105, 0.243, 0.374), i % 2 ? C.parchment : C.wine);
    shell.quad(radial(a, 0.51, 0.366), radial(a - 0.048, 0.57, 0.362), radial(a, 0.598, 0.362), radial(a + 0.048, 0.57, 0.362), C.bronze);
  }
  jewel(list, "shell", shell, 0.96, 0.376, 0.144, 12);
  return list;
}

export const loose = /^mallet/;
export const creature: Creature = {
  name: "drum", height: 1.8, shadow: 0.8, parts, bones, acts: acts(tune, "roll", 0.41, "charge", 1),
  pose(rig, act, t, { way, time, seed }) {
    const phase = time * 2.6 + seed, roll = way / 0.19;
    const cock = act === "windup" ? through([[0, 0], [0.17, -0.18], [0.58, 1], [0.82, 1], [0.95, -0.56]], t)
      : act === "charge" ? -0.56 : act === "rest" ? through([[0, -0.56], [0.21, 0.26], [0.53, -0.23], [1.72, 0]], t) : 0;
    const recoil = act === "flinch" || act === "stagger" ? Math.sin(Math.PI * smooth(0, act === "flinch" ? tune.flinch : tune.stagger, t)) : 0;
    const collapse = act === "death" ? smooth(0.06, 0.74, t) : 0;
    const sway = act === "charge" || act === "roll" ? Math.sin(roll * 2) * 0.023 : Math.sin(phase) * 0.015;
    if (act === "rise") rig.move("axle", 0, through([[0, -1.81], [0.69, 0.1], [0.88, 0]], t), 0);
    rig.turn("shell", sway - 0.2 * cock - 0.32 * recoil + 1.22 * collapse, 0, sway + 0.075 * recoil);
    for (const s of SIDES) {
      rig.turn(`roller${s}`, roll);
      const flick = act === "idle" ? 0.12 * Math.pow(Math.max(0, Math.sin(phase) * s), 6) : 0;
      rig.turn(`mallet${s}`, 0, 0, s * (0.72 * cock + flick + 0.46 * recoil - 0.82 * collapse + 0.03 * Math.cos(phase + s)));
    }
  },
  glow(act, t) {
    const threat = act === "windup" ? 0.5 + smooth(0, 0.76, t) * (1.2 + 0.3 * Math.sin(t * 21)) : act === "charge" ? 1.8 : 0;
    return { weak: act === "rest" ? 1.8 : 1.13, threat, gone: act === "death" ? smooth(0.1, 1, t) : 0 };
  },
};

export const effects: Effects = ({ sound, burst }) => ({
  show({ w, dream, dt }) {
    for (const foe of w.foes) {
      if (foe.who !== "drum" || foe.mood !== "lunge" || Math.floor(dream * 14) === Math.floor((dream - dt) * 14)) continue;
      for (const s of SIDES) burst([foe.x + 0.39 * s * Math.cos(foe.heading), foe.y + 0.07, foe.z - 0.39 * s * Math.sin(foe.heading)], 2, C.fire.color, 1.8, 0.035);
    }
  },
  happen(e) {
    if ((e.kind !== "windup" && e.kind !== "lunge") || e.who !== "drum") return;
    sound(e.kind === "windup" ? "pursuer-charge" : "pursuer-slam", e, 0.87, 0.77);
    return true;
  },
});
