import { BUNKS, COFFINS, CRANE, FIRST, LEANS, MAIL } from "../../../src/levels/places/train-line";
import { LONG_STROKES, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Brush, deco, type Flat, INK, look, shine } from "./train-brush";
import { CHAR } from "./train-ablaze";
import { CAR, SIDES } from "./train-cars";
import { COLD } from "./train-dark";

/** What comes, swings, slides and falls beside his own train: each piece around the point by which it is moved. */

export const AMBER = shine("#ffb02e", 2.6);
const CLOTH = [look("#5a3a6a", 0, { map: LONG_STROKES }), look("#442b56", 0, { map: LONG_STROKES })] as const;

/** Half a curtain, hung from its rail at the frame's origin and drawn towards +x; the picture pushes it together. */
export function halfDrape(b: Brush): void {
  const [n, w, h] = [9, BUNKS.half, BUNKS.high - 0.1];
  const at = (i: number, y: number): Vec3 => [(i * w) / n, y, (i % 2 ? 0.07 : 0) + 0.03 * Math.sin(i * 1.7 + y * 2)];
  for (let i = 0; i < n; i++) for (const [y0, y1] of [[-h, -h * 0.5], [-h * 0.5, 0]] as const) b.sheet(at(i, y0), at(i + 1, y0), at(i + 1, y1), at(i, y1), CLOTH[i % 2]!);
  for (let i = 0; i < n; i++) b.sheet([(i * w) / n, -h + 0.02, 0.085], [((i + 1) * w) / n, -h + 0.02, 0.085], [((i + 1) * w) / n, -h + 0.12, 0.085], [(i * w) / n, -h + 0.12, 0.085], COLD.silver);
  for (let i = 0; i <= n; i += 2) b.lathe((i * w) / n, 0, 0.03, [[0.05, -0.02], [0.05, 0.03]], COLD.silver, 8);
}
/** A stirrup on the cord. */
export const cordHandle = (lit: boolean) => (b: Brush): void => {
  const one = lit ? AMBER : look("#6b5f58");
  b.bar([0, 0.68, 0], [0, 0.2, 0], 0.016, INK.curtainLight, 4);
  b.wire([[0, 0.2, 0], [-0.13, 0.02, 0], [-0.15, -0.12, 0], [0.15, -0.12, 0], [0.13, 0.02, 0], [0, 0.2, 0]], 0.04, one, 6);
  b.lathe(0, 0.16, 0, [[0, 0], [0.06, 0.04], [0, 0.1]], INK.brass, 8);
};
/** The hook of the line: a beam that reaches in from its mast, with a claw as wide as the doors. It points along +x. */
export function mailClaw(b: Brush): void {
  b.slab(-3.5, -0.09, 0, 7, 0.18, 0.2, 0.04, INK.iron, INK.ironLight);
  b.slab(-3.2, 0.5, 0, 6.2, 0.1, 0.12, 0.03, INK.iron, INK.ironLight);
  for (let i = 0; i < 9; i++) b.bar([-6 + i * 0.7, 0, 0], [-5.65 + i * 0.7, 0.5, 0], 0.03, INK.ironLight, 4);
  const { half } = MAIL.hook;
  for (const s of SIDES) {
    b.wire([[0, 0, 0], [0.12, 0, s * half * 0.5], [0.1, -0.05, s * half * 0.92], [0.45, -0.1, s * half], [0.62, -0.05, s * half * 0.8]], 0.075, INK.steel, 6);
    b.lathe(0.62, -0.05, s * half * 0.8, [[0, -0.09], [0.09, 0], [0, 0.09]], shine("#ff4a22", 1.7), 7);
  }
  b.slab(0, -0.35, 0, 0.24, 0.9, 0.5, 0.05, INK.iron, INK.steel);
  b.lathe(-0.1, 0.62, 0, [[0.12, 0], [0.15, 0.12], [0.06, 0.24], [0, 0.26]], shine("#ff4a22", 2), 10);
}
/** A coffin on its bier: cloth to the floor, silver handles, a wreath and a candle on the lid. As high as the rules have it. */
export function coffin(b: Brush): void {
  const { hw, hd, high } = COFFINS;
  b.slab(0, 0.05, 0, hw * 2, 0.6, hd * 2, 0.03, COLD.black, COLD.silverDeep);
  for (const s of SIDES) {
    const f = b.in({ turn: s > 0 ? 0 : Math.PI }).in({ y: 0.36, z: hd + 0.006 });
    f.band(Array.from({ length: 13 }, (_, i): Flat => [-hw + 0.05 + (i * (hw * 2 - 0.1)) / 12, 0.2 - 0.17 * Math.abs(Math.sin(i * 0.785))]), 0.07, COLD.silver, 0.004);
    for (const x of [-0.75, 0.75]) b.lathe(x, 0.05, s * hd * 0.6, [[0.07, -0.05], [0.07, 0.02]], COLD.silver, 8);
  }
  // The box: narrower towards the feet, with a lid in two slopes.
  const y = 0.68;
  const side = (x: number, z: number, up: number): Vec3 => [x, y + up, z];
  const [head, wide, feet] = [0.26, 0.38, 0.2];
  const ring = (up: number, k: number): Vec3[] => [side(-0.95, -head * k, up), side(-0.45, -wide * k, up), side(0.95, -feet * k, up), side(0.95, feet * k, up), side(-0.45, wide * k, up), side(-0.95, head * k, up)];
  const [low, rim, top] = [ring(0, 0.94), ring(0.42, 1), ring(0.6, 0.55)];
  for (let i = 0; i < 6; i++) {
    const j = (i + 1) % 6;
    b.sheet(low[j]!, low[i]!, rim[i]!, rim[j]!, i % 2 ? COLD.woodDeep : COLD.wood);
    b.sheet(rim[j]!, rim[i]!, top[i]!, top[j]!, COLD.rim);
    b.bar(rim[i]!, rim[j]!, 0.022, COLD.silver, 5);
  }
  for (let i = 1; i < 5; i++) b.sheet(top[0]!, top[i]!, top[i + 1]!, top[0]!, COLD.wood);
  for (const s of SIDES) for (const x of [-0.5, 0.1, 0.65]) b.wire([[x - 0.12, y + 0.24, s * 0.35], [x - 0.1, y + 0.16, s * 0.42], [x + 0.1, y + 0.16, s * 0.42], [x + 0.12, y + 0.24, s * 0.35]], 0.018, COLD.silver, 5);
  for (let i = 0; i < 12; i++) b.in({ x: 0.35 + Math.cos(i * 0.524) * 0.2, y: y + 0.6, z: Math.sin(i * 0.524) * 0.2, turn: i }).slab(0, 0, 0, 0.13, 0.09, 0.12, 0.03, i % 3 ? look("#4c6d74") : COLD.letter);
  b.lathe(-0.45, y + 0.6, 0, [[0.09, 0], [0.1, 0.02], [0.03, 0.04], [0.03, high - y - 0.82]], COLD.wax, 8);
  b.lathe(-0.45, high - 0.2, 0, [[0.01, 0], [0.035, 0.06], [0, 0.18]], COLD.flame, 7);
}
/** A pair of wheels on their axle, hanging by a sling from an amber pin (which is a thing of its own). */
export function wheelset(b: Brush): void {
  for (const s of SIDES) {
    const f = b.in({ x: s * 0.78, y: 0.78, roll: Math.PI / 2 });
    f.lathe(0, -0.07, 0, [[0.62, 0], [0.8, 0], [0.8, 0.05], [0.74, 0.07], [0.74, 0.15], [0.62, 0.15]], CHAR.steelLight, 26);
    f.lathe(0, -0.06, 0, [[0.62, 0.14], [0.6, 0.06], [0.2, 0.05], [0.2, 0]], CHAR.steel, 26);
    f.lathe(0, -0.1, 0, [[0.2, 0], [0.2, 0.2], [0, 0.22]], CHAR.steelLight, 14);
    for (let i = 0; i < 8; i++) b.in({ x: s * 0.78, y: 0.78, nod: i * 0.785 }).box(0, 0.18, 0, 0.1, 0.46, 0.09, CHAR.steelLight);
  }
  b.bar([-0.95, 0.78, 0], [0.95, 0.78, 0], 0.09, CHAR.steel, 8);
  for (const s of SIDES) b.wire([[s * 0.45, 0.78, 0], [s * 0.4, 1.1, 0], [0, 1.66, 0]], 0.035, INK.steel, 5);
}
export function pinRing(b: Brush): void {
  b.in({ nod: Math.PI / 2 }).lathe(0, -0.05, 0, [[0.12, 0], [0.2, 0], [0.2, 0.1], [0.12, 0.1]], AMBER, 14);
  b.bar([-0.32, 0, 0], [0.32, 0, 0], 0.06, AMBER, 8);
}
/** One link of chain, for chains of any length. */
export function link(b: Brush): void {
  for (let i = 0; i < 2; i++) b.in({ y: -0.13 * i, turn: i ? Math.PI / 2 : 0 }).wire(Array.from({ length: 9 }, (_, k): Vec3 => [Math.cos((k / 8) * Math.PI * 2) * 0.06, Math.sin((k / 8) * Math.PI * 2) * 0.1, 0]), 0.026, INK.steel, 5);
}
/** A cask lying on its side along the train; the picture rolls it. */
export function cask(b: Brush): void {
  const f = b.in({ nod: Math.PI / 2 });
  const { hd } = LEANS;
  f.lathe(0, -hd, 0, [[0.34, 0], [0.42, hd * 0.5], [0.45, hd], [0.42, hd * 1.5], [0.34, hd * 2]], INK.wood, 18);
  for (const y of [-hd, hd - 0.02]) f.lathe(0, y, 0, [[0.33, 0], [0, 0.01]], INK.woodLight, 18);
  for (const y of [-hd + 0.12, -0.3, 0.24, hd - 0.18]) f.lathe(0, y, 0, [[Math.abs(y) < 0.4 ? 0.445 : 0.385, 0], [Math.abs(y) < 0.4 ? 0.462 : 0.4, 0.01], [Math.abs(y) < 0.4 ? 0.462 : 0.4, 0.06]], INK.iron, 18);
  f.box(0.42, -0.06, 0, 0.08, 0.12, 0.12, INK.brass);
}

// ---------- The crane ----------

/** The jib along +z, from where it hinges at the edge of the turntable: the origin is there, so that the picture may lift it. */
export function jib(b: Brush): void {
  const { from, to, half, drop } = CRANE.jib;
  const long = Math.hypot(to - from, drop);
  const slope = Math.atan2(drop, to - from);
  const f = b.in({ nod: slope });
  // Boards to run on, with pale ends; two beams of lattice as its sides, below the feet and a rail above.
  const n = Math.round(long / 0.42);
  for (let i = 0; i < n; i++) f.box(0, -0.07, ((i + 0.5) * long) / n, half * 2 - 0.12, 0.07, long / n - 0.05, i % 2 ? INK.planks : INK.wood);
  for (const s of SIDES) {
    f.box(s * half, -0.12, long / 2, 0.12, 0.16, long, CHAR.brass);
    f.box(s * half, -0.75, long / 2, 0.1, 0.1, long, CHAR.steel);
    for (let i = 0; i < 10; i++) f.bar([s * half, i % 2 ? -0.7 : -0.1, (i * long) / 10], [s * half, i % 2 ? -0.1 : -0.7, ((i + 1) * long) / 10], 0.04, CHAR.steelLight, 4);
    // Whoever goes over it has one rail of rope, and it hangs low.
    for (let i = 0; i <= 4; i++) f.bar([s * (half + 0.06), 0, 0.15 + (i * (long - 0.3)) / 4], [s * (half + 0.06), 0.62, 0.15 + (i * (long - 0.3)) / 4], 0.03, CHAR.steel, 5);
    f.bar([s * (half + 0.06), 0.6, 0.15], [s * (half + 0.06), 0.6, long - 0.15], 0.024, INK.brass, 5);
    f.bar([s * half, -0.7, 0], [s * half, -0.7, long], 0.03, CHAR.steel, 4);
  }
  f.in({ y: -0.35, z: long + 0.05, roll: Math.PI / 2 }).lathe(0, -0.12, 0, [[0.2, 0], [0.34, 0], [0.26, 0.06], [0.26, 0.18], [0.34, 0.24], [0.2, 0.24]], CHAR.steelLight, 16);
  for (let i = 0; i < 4; i++) f.box(0, 0.004, long - 0.2 - i * 0.18, half * 2 - 0.2, 0.012, 0.07, i % 2 ? look("#a3834e") : INK.ironDeep, "b");
}
/** How high above the turntable the ropes of the jib are fastened. */
export const MAST_TOP = 3.9;
/** What stands on the turntable and goes round with it. */
export function craneMast(b: Brush): void {
  // Four legs that meet over his head, and a lamp on top.
  const top = MAST_TOP;
  for (const s of SIDES) for (const e of SIDES) b.bar([s * 1.5, 0, -0.9 + e * 0.95], [s * 0.25, top, -0.8 + e * 0.15], 0.06, CHAR.steel, 6);
  for (const s of SIDES) b.bar([s * 0.92, 1.9, -1.35], [s * 0.92, 1.9, -0.35], 0.035, CHAR.steelLight, 5);
  b.slab(0, top - 0.1, -0.8, 0.8, 0.35, 0.7, 0.05, CHAR.steel, CHAR.steelLight);
  b.lathe(0, top + 0.25, -0.8, [[0.14, 0], [0.18, 0.2], [0.08, 0.36], [0, 0.4]], shine("#ff9a4a", 2), 10);
  for (const s of SIDES) b.bar([s * 0.3, top, -0.9], [s * 0.9, 3.3, -CRANE.weight.r], 0.04, CHAR.steel, 5);
}
/** What balances it: slabs of iron in a frame, held from above; its lower edge at the frame's origin. */
export function weight(b: Brush): void {
  const { hw, hd } = CRANE.weight;
  for (let i = 0; i < 4; i++) b.slab(0, 0.1 + i * 0.27, 0, hw * 2 - 0.1 * (i % 2), 0.25, hd * 1.5, 0.05, i % 2 ? CHAR.rust : CHAR.steel, CHAR.steelLight);
  for (const s of SIDES) {
    b.slab(s * hw * 0.55, 0, 0, 0.2, 1.5, hd * 1.56, 0.03, CHAR.steel, CHAR.brass);
    b.bar([s * hw * 0.55, 1.45, 0], [s * 0.5, 3.4, 0.1], 0.05, CHAR.steel, 5);
  }
  for (const turn of [0, Math.PI]) {
    const f = b.in({ turn }).in({ y: 0.62, z: hd * 0.78 + 0.02 });
    for (let i = 0; i < 7; i++) f.in({ x: -1.35 + i * 0.45, roll: 0.6 }).box(0, -0.4, 0, 0.13, 0.8, 0.012, i % 2 ? shine("#ff4a22", 0.9) : INK.ironDeep, "n");
  }
}
/** A valve's wheel, amber as long as it is shut. */
export const valveWheel = (lit: boolean) => (b: Brush): void => {
  const one = lit ? AMBER : CHAR.steelLight;
  b.wire(Array.from({ length: 15 }, (_, i): Vec3 => [Math.cos((i / 14) * Math.PI * 2) * 0.3, 0, Math.sin((i / 14) * Math.PI * 2) * 0.3]), 0.05, one, 6);
  for (let i = 0; i < 3; i++) b.bar([Math.cos(i * 1.047) * 0.3, 0, Math.sin(i * 1.047) * 0.3], [-Math.cos(i * 1.047) * 0.3, 0, -Math.sin(i * 1.047) * 0.3], 0.03, one, 5);
  b.lathe(0, -0.16, 0, [[0.07, 0], [0.07, 0.14], [0.1, 0.16], [0, 0.24]], INK.brass, 8);
};

// ---------- First class ----------

/** The piece of roof that comes down as a ramp, from its hinge at the origin back along -z, with treads on its upper side. */
export function flap(b: Brush): void {
  const { z: [z0, z1], half } = FIRST.ramp;
  const long = Math.hypot(z1 - z0, CAR.roof);
  const w = half - 0.03;
  for (let i = 0; i < 6; i++) b.box(-w + ((i + 0.5) * w * 2) / 6, -0.07, -long / 2, (w * 2) / 6 - 0.015, 0.07, long, i % 2 ? INK.roof : INK.roofLight);
  const f = b.in({ y: 0.004, z: -long / 2, nod: -Math.PI / 2 });
  f.band([[-w + 0.1, -long / 2 + 0.1], [w - 0.1, -long / 2 + 0.1], [w - 0.1, long / 2 - 0.1], [-w + 0.1, long / 2 - 0.1]], 0.06, INK.gilt, 0.01, true);
  for (let i = 0; i < 17; i++) b.box(0, 0, -0.25 - i * 0.375, w * 2 - 0.5, 0.045, 0.07, INK.brass, "b");
  // Underneath the painted ceiling of the room.
  b.quad([-w, -0.08, -long], [w, -0.08, -long], [w, -0.08, 0], [-w, -0.08, 0], INK.cream);
  const g = b.in({ y: -0.084, z: -long / 2, nod: Math.PI / 2 });
  for (const v of [-1.7, 1.7]) deco(g.in({ y: v }), w * 1.8, 2.6, INK.gilt, 1, 0.05);
}
/** What holds it once it is down: a rail on either side. In the train's own metres. */
export function banisters(b: Brush): void {
  const { z: [z0, z1], half } = FIRST.ramp;
  for (const s of SIDES) {
    const x = s * (half + 0.1);
    const at = (z: number): number => ((z - z0) / (z1 - z0)) * CAR.roof;
    b.bar([x, at(97.2) + 0.95, 97.2], [x, at(z1) + 0.55, z1 - 0.7], 0.035, INK.brass, 6);
    for (let i = 0; i < 7; i++) {
      const z = 97.2 + i * 0.62;
      if (z < z1 - 0.6) b.bar([x, 0, z], [x, at(z) + 0.95, z], 0.028, INK.brass, 5);
    }
    b.tri(...((s > 0 ? [[x - 0.06, 0, z0], [x - 0.06, 0, z1], [x - 0.06, CAR.roof - 0.1, z1]] : [[x + 0.06, 0, z1], [x + 0.06, 0, z0], [x + 0.06, CAR.roof - 0.1, z1]]) as [Vec3, Vec3, Vec3]), INK.wood);
    b.tri(...((s > 0 ? [[x - 0.05, 0, z1], [x - 0.05, 0, z0], [x - 0.05, CAR.roof - 0.1, z1]] : [[x + 0.05, 0, z0], [x + 0.05, 0, z1], [x + 0.05, CAR.roof - 0.1, z1]]) as [Vec3, Vec3, Vec3]), INK.wood);
  }
}

// ---------- Fire and smoke, bridges and masts ----------

/** A small fire, a metre high: thin tongues that lean this way and that, dark at their tips and bright at the foot. */
export function tongue(b: Brush): void {
  const [deep, hot, white] = [shine("#e8401c", 1.25), shine("#ff7a2c", 1.6), shine("#ffc873", 2.2)];
  for (let i = 0; i < 9; i++) {
    const [turn, far] = [i * 2.4, i < 3 ? 0.03 : 0.1 + 0.07 * ((i * 0.38) % 1)];
    const f = b.in({ x: Math.cos(turn) * far, z: Math.sin(turn) * far, turn: i * 1.1 });
    const [tall, w, bend] = [(i < 3 ? 1 : 0.42 + 0.4 * ((i * 0.618) % 1)) - 0.12 * (i % 2), 0.085 + 0.025 * (i % 3), 0.1 * Math.sin(i * 2.1)];
    const at = (k: number, s: number): Vec3 => [bend * k * k + 0.05 * Math.sin(k * 6 + i) * k + s * w * (0.35 + 1.5 * k) * (1 - k) ** 1.15 * 1.6, tall * k, 0];
    for (let k = 0; k < 7; k++) f.sheet(at(k / 7, -1), at(k / 7, 1), at((k + 1) / 7, 1), at((k + 1) / 7, -1), k < 2 ? white : k < 5 ? hot : deep);
  }
}
/** A ball of smoke with a red underside. */
export function puff(b: Brush): void {
  const [dark, light] = [look("#2c2540", 2), look("#4a3f5e", 2)];
  for (const [x, y, z, r, one] of [[0, 0, 0, 1, dark], [0.7, 0.25, 0.3, 0.7, light], [-0.65, 0.1, -0.35, 0.75, dark], [0.1, 0.6, -0.2, 0.72, light], [-0.2, -0.1, 0.75, 0.6, dark]] as const) b.lathe(x, y, z, Array.from({ length: 6 }, (_, i): Flat => [Math.sin((i / 5) * Math.PI) * r, -Math.cos((i / 5) * Math.PI) * r]), one, 9);
  b.lathe(0, -0.92, 0, [[0.05, 0], [0.55, 0.1], [0.8, 0.36]], shine("#8a3022", 0.35), 9);
}
/** A footbridge over the other line, so low that nobody passes under it upright. `low` is the height of its belly. */
export function footbridge(b: Brush, low: number): void {
  const [x0, x1] = [-17.6, -6.9];
  const [xc, w] = [(x0 + x1) / 2, x1 - x0];
  b.slab(xc, low, 0, w, 0.5, 2.2, 0.08, INK.stone, INK.stoneLight);
  b.box(xc, low + 0.5, 0, w, 0.12, 2.5, INK.stoneLight);
  for (const z of [-1.1, 1.1]) {
    for (let i = 0; i <= 14; i++) b.bar([x0 + 0.2 + (i * (w - 0.4)) / 14, low + 0.6, z], [x0 + 0.2 + (i * (w - 0.4)) / 14, low + 1.6, z], 0.045, INK.iron, 4);
    b.bar([x0, low + 1.6, z], [x1, low + 1.6, z], 0.06, INK.iron, 5);
    // Teeth along the edge that comes first, and lamps that say it in time.
    for (let i = 0; i < 18; i++) b.lathe(x0 + 0.5 + i * 0.57, low - 0.24, z, [[0, 0], [0.09, 0.26]], INK.steel, 5);
    for (let i = 0; i < 6; i++) b.lathe(x0 + 1.3 + i * 1.65, low + 0.14, z * 1.03, [[0, 0], [0.16, 0.1], [0, 0.22]], shine("#ff4a22", 2.2), 8);
  }
  for (const x of [x0, x1]) b.slab(x, -8, 0, 0.8, low + 8, 1.6, 0.08, INK.stoneDeep, INK.stone);
}
/** What stands on the masts between the trains: a cage with a lamp in it. */
export const mastLamp = (gold: boolean) => (b: Brush): void => {
  b.lathe(0, -0.32, 0, [[0.2, 0], [0.27, 0.1], [0.27, 0.5], [0.16, 0.62]], gold ? shine("#ffd75e", 2.6) : shine("#ff4a22", 2.1), 10);
  b.lathe(0, 0.3, 0, [[0.34, 0], [0.2, 0.16], [0.05, 0.24], [0, 0.4]], INK.iron, 10);
  for (let i = 0; i < 6; i++) b.bar([Math.cos(i * 1.047) * 0.29, -0.3, Math.sin(i * 1.047) * 0.29], [Math.cos(i * 1.047) * 0.29, 0.3, Math.sin(i * 1.047) * 0.29], 0.022, INK.iron, 4);
};
/** The wall behind the platform of a station that does not stop: arches, benches, and a name nobody could read at that speed. */
export function stationBay(b: Brush): void {
  const long = 12;
  b.box(-6.9, -0.35, 0, 4.2, 0.35, long, INK.stoneLight, "b");
  b.box(-6.9, -2.2, 0, 3.6, 1.85, long, INK.stoneDeep, "tb");
  b.box(-9.3, 0, 0, 0.5, 4.6, long, INK.paperLight, "b");
  for (let i = 0; i < 3; i++) {
    const f = b.in({ x: -9.04, z: -4 + i * 4, turn: Math.PI / 2 });
    f.box(0, 0.7, 0, 2, 2.3, 0.04, i === 1 ? INK.window : INK.windowDim, "n");
    for (const u of [-1.05, 0, 1.05]) f.box(u, 0.6, 0.03, 0.12, 2.5, 0.08, INK.edge, "n");
    f.box(0, 3, 0.03, 2.4, 0.16, 0.1, INK.edge, "n");
    f.slab(1.95, 0, 0.08, 0.36, 4.4, 0.24, 0.04, INK.stone, INK.stoneLight);
  }
  b.slab(-7.2, 4.2, 0, 4.8, 0.2, long, 0.05, INK.body, INK.edge);
  for (const z of [-4, 4]) {
    b.lathe(-5.4, 0, z, [[0.16, 0], [0.1, 0.3], [0.09, 3.8], [0.2, 4.2]], INK.iron, 9);
    b.lathe(-5.4, 3.1, z, [[0.06, 0], [0.18, 0.1], [0.12, 0.34], [0, 0.36]], INK.lamp, 9);
  }
  const g = b.in({ x: -8.95, y: 3.5, turn: Math.PI / 2 });
  g.slab(0, 0, 0, 3.4, 0.56, 0.08, 0.03, INK.bodyDeep, INK.gilt);
  deco(g.in({ y: 0.28, z: 0.045 }), 3, 0.36, INK.linen, 2, 0.035);
}
/** The post at the edge from which he leaps to the other train. */
export function leapPost(b: Brush): void {
  b.lathe(0, 0, 0, [[0.09, 0], [0.04, 0.1], [0.035, 1.05], [0.07, 1.1], [0, 1.16]], INK.brass, 8);
}
