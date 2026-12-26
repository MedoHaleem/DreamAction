import { TALLOW } from "../../../src/levels/foes/tallow";
import type { Foe } from "../../../src/levels/world";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Bone, type Creature, type Part, ring, smooth } from "../../arena/creatures/rig";
import type { Finish } from "./finish";
import { flow } from "./motion";
import { piece } from "./opera-chamber";
import { drawCape } from "./tallow-cape";
import { timing } from "./tallow-effects";
import { frost } from "./tallow-frost";
import { drawHead, drawMouth, drawStream, MOUTH_AT } from "./tallow-head";
import { digit, drawPalm, drawToes, DRIPS, hangs, LIMBS, STREAMS } from "./tallow-limbs";
import { pose } from "./tallow-pose";
import { ANKLE, ARMS, beyond, HEAD_BONE, held, HIGH, HIP, KNEE, nodded, TIP } from "./tallow-rig";
import { bendMantle, bendPelvis, drawFlame, drawInside, drawPelvis, drawRibs, drawSpine } from "./tallow-trunk";
import { drawArmWeb, drawRibWebs } from "./tallow-webs";
import { drip, shade, WAX, waxen, wrap } from "./tallow-wax";
import { actsOf, lightOf, mix, SIDES, TURN } from "./terror-kit";

/** Weeping Tallow: somebody made of candle wax, on hands and knees, who opens his own ribs to pour out what melts in there. */

const bones: Bone[] = [
  { name: "root", at: [0, 0, 0] }, { name: "hips", parent: "root", at: [0, 0.455, -0.14] }, { name: "chest", parent: "hips", at: [0, 0.67, -0.13] },
  { name: "head", parent: "chest", at: HEAD_BONE }, { name: "mouth", parent: "head", at: MOUTH_AT }, { name: "flame", parent: "chest", at: [0, 0.768, 0.056] },
  { name: "pool", parent: "root", at: [0, 0, 0] }, { name: "stream", parent: "root", at: [TIP[0], 0, TIP[2]] },
  { name: "cold-chest", parent: "chest", at: [0, 0.98, -0.01] }, { name: "cold-head", parent: "head", at: nodded([-0.03, 1.2, 0.06]) }, { name: "cold-hips", parent: "hips", at: [0, 0.46, -0.14] },
];
for (const s of SIDES) {
  const { shoulder, elbow, wrist } = ARMS[s]!;
  bones.push({ name: `rib${s}`, parent: "chest", at: [s * 0.02, 0.78, -0.13] });
  bones.push({ name: `arm${s}`, parent: "chest", at: shoulder }, { name: `fore${s}`, parent: `arm${s}`, at: elbow }, { name: `hand${s}`, parent: `fore${s}`, at: wrist }, { name: `fing${s}`, parent: `hand${s}`, at: held(s)(0, -0.14, 0) });
  // The knee stands on the floor by itself, and the thigh reaches for it.
  bones.push({ name: `thigh${s}`, parent: "hips", at: HIP(s) }, { name: `shin${s}`, parent: "root", at: KNEE(s) });
  bones.push({ name: `cold-arm${s}`, parent: `arm${s}`, at: mix(shoulder, elbow, 0.5) }, { name: `cold-fore${s}`, parent: `fore${s}`, at: mix(elbow, wrist, 0.5) }, { name: `cold-thigh${s}`, parent: `thigh${s}`, at: mix(HIP(s), KNEE(s), 0.5) });
}
for (const { name, bone, at } of DRIPS) if (name) bones.push({ name, parent: bone, at });

function parts(): Part[] {
  const list: Part[] = [];
  const bent = (bone: string, bend: NonNullable<Part["bend"]>) => {
    const mesh = piece([], bone);
    list.push({ bone, mesh, bend });
    return mesh;
  };
  drawPelvis(bent("hips", bendPelvis));
  drawSpine(piece(list, "hips"), 0.44, 0.69, () => -0.12);
  drawSpine(piece(list, "chest"), 0.66, 1.0, (y) => -0.125 - 0.02 * Math.sin((y - 0.66) * 9));
  drawInside(piece(list, "chest"));
  drawFlame(piece(list, "flame", "weak"));
  drawCape(bent("chest", bendMantle));
  drawHead(piece(list, "head"));
  drawMouth(piece(list, "mouth"));
  for (const s of SIDES) {
    const { arm, leg } = LIMBS[s]!;
    const { shoulder: a, elbow: b, wrist: c } = ARMS[s]!;
    const [hip, knee, ankle] = [HIP(s), KNEE(s), ANKLE(s)];
    const cage = piece(list, `rib${s}`);
    drawRibs(cage, s);
    drawRibWebs(cage, s);
    // One skin from the shoulder to the wrist, and one from the hip over the knee to the foot: no seam where they bend.
    const sleeve = bent(`arm${s}`, (p) => ({ bone: `fore${s}`, share: beyond(p, a, b, c, 0.09) }));
    arm.draw(sleeve, { rings: 15, from: 0.05 });
    drawPalm(bent(`hand${s}`, (p) => ({ bone: `fore${s}`, share: 1 - beyond(p, b, c, held(s)(0, -0.1, 0), 0.035) })), s);
    const fingers = bent(`fing${s}`, (p) => ({ bone: `hand${s}`, share: 1 - beyond(p, c, held(s)(0, -0.155, 0), held(s)(0, -0.3, 0), 0.03) }));
    for (let i = 0; i < 4; i++) digit(fingers, s, i);
    const thigh = bent(`thigh${s}`, (p) => ({ bone: `shin${s}`, share: beyond(p, hip, knee, ankle, 0.08) }));
    leg.draw(thigh, { rings: 14, from: 0.04, tips: "last" });
    drawToes(piece(list, `shin${s}`), s);
  }
  const skins = [...list];
  for (const s of SIDES) {
    // They stretch between two bones, and no crust of the cold would lie still on them.
    const web = piece([], "chest");
    list.push({ bone: "chest", mesh: web, bend: drawArmWeb(web, s) });
  }
  for (const stream of STREAMS) {
    // The long ones hang free of the candle, and swing.
    const hung = DRIPS.find((one) => one.stream === stream[0]);
    drawStream(hung?.name ? bent("head", hangs(hung)) : piece(list, "head"), stream);
  }
  for (const one of DRIPS) {
    if (one.stream !== undefined) continue;
    const mesh = piece([], one.bone);
    drip(mesh, one.at, one.long, one.r, one.into);
    // Light comes through them: no shade is laid on them.
    list.push({ bone: one.bone, mesh, lit: "sculpt", ...(one.name && { bend: hangs(one) }) });
  }

  const pool = piece(list, "pool");
  /** Round lobes, as wax spreads. `climbs` is how broad and high it still stands about the limb that it ran from. */
  const puddle = (x: number, z: number, w: number, d: number, n: number, seed: number, climbs?: readonly [at: Vec3, r: number, high: number]): void => {
    const row = (k: number, y: number): Vec3[] => Array.from({ length: n }, (_, i): Vec3 => { const a = (i / n) * TURN; const o = k * (n > 8 ? 1 + 0.13 * Math.sin(a * 3 + seed) + 0.05 * Math.sin(a * 4 + seed * 2) : 1); return [x + Math.sin(a) * w * o, y, z + Math.cos(a) * d * o]; });
    const about = ([cx, , cz]: Vec3, r: number, high: number): Vec3[] => Array.from({ length: n }, (_, i): Vec3 => { const a = (i / n) * TURN; return [cx + Math.sin(a) * r, high, cz + Math.cos(a) * r]; });
    wrap(pool, [row(1, 0.001), row(0.93, 0.012), ...(climbs ? [about(climbs[0], climbs[1] * 1.7, 0.022), about(...climbs)] : [])], (p, m, r) => waxen(p, m, r === 0 ? 0.3 : r === 1 ? -0.04 : 0.04), { tips: "last" });
  };
  puddle(-0.265, 0.005, 0.17, 0.15, 14, 1, [KNEE(-1), 0.055, 0.055]);
  puddle(0.345, 0.03, 0.21, 0.19, 16, 4, [KNEE(1), 0.055, 0.055]);
  puddle(-0.53, 0.315, 0.1, 0.09, 12, 2.4);
  for (const [x, z, r] of [[-0.76, 0.2, 0.05], [-0.26, 0.42, 0.055], [0.64, 0.2, 0.05]] as const) puddle(x, z, r, r * 0.7, 8, x * 9);
  const [x, y, z] = TIP;
  wrap(piece(list, "stream"), [[0.012, 0.085], [0.03, 0.04], [0.075, 0.017], [y * 0.7, 0.0085], [y + 0.03, 0.013]].map(([h, r]) => ring([x, h!, z], r!, r!, 5)), (p) => shade(WAX, 0.04 + 0.12 * Math.sin(p[1] * 40) ** 2), { tips: "none" });
  list.push(...frost(skins, bones));
  return list;
}

export { effects } from "./tallow-effects";
export const loose = /^(arm|fore|hand|fing|pool|stream|cold|drip)/;
/** `cold`: he falls as brittle wax, in pieces, and does not melt. */
export const tells = (foe: Foe): { fed: number; cold: boolean } => ({ fed: foe.own?.fed ?? 0, cold: (foe.own?.down ?? null) !== null });
/** Wax has no hard edge anywhere, and is shaded softly: light gets into it. */
export const finish: Finish = { crease: 170, hollow: 0.5, around: 0.22, melt: 1, wear: 0.08, grain: 0.02, ground: 0.1, rim: 0.28 };
export const creature: Creature = {
  name: "tallow", height: HIGH, shadow: 0.6, bones, parts, acts: actsOf(timing), pose,
  glow(act, t) {
    const light = lightOf(timing, act, t);
    // First he melts, and only then does the puddle go, so that his flame stands on it for a moment.
    if (act === "death") return { ...light, cracks: 0, gone: smooth(0.8, 1.3, t), weak: flow([[0, 1], [0.2, 1.7], [0.8, 1.4], [1.15, 0]], t) };
    if (act !== "broken") return { ...light, cracks: 0, weak: Math.max(1.35, light.weak) * (0.94 + 0.06 * Math.sin(t * 23)) };
    // Out it goes: only a last glimmer on the wick, until he takes fire again. Meanwhile the cold creeps over him.
    const cracks = 1.4 * flow([[0.2, 0], [0.6, 1], [TALLOW.brittle - 0.6, 1], [TALLOW.brittle - 0.08, 0]], t);
    return { ...light, cracks, weak: flow([[0, 2.2], [0.05, 2.2], [0.18, 0.05], [TALLOW.brittle - 0.4, 0.05], [TALLOW.brittle, 1]], t) };
  },
  // From the held pose into the cold it is a long way for the arms, and they shall not be torn there.
  blend: (act, before) => (act === "broken" || act === "stagger" ? (before === "windup" || before === "heave" ? 0.24 : 0.14) : act === "heave" || act === "flinch" || act === "death" ? 0.1 : act === "rest" ? 0.2 : act === "windup" ? 0.2 : 0.32),
  burns: [HIGH, 0],
};
