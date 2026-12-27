import * as THREE from "three";
import { FOUNDRY as ROOM, FURNACE, GUTTERS, HOURS, MOULDS, PARTS } from "../../../src/levels/places/stairwell-behind-plan";
import { S } from "../../../src/levels/places/stairwell-way";
import { FINE_STROKES, hex, type Look, type PaintMesh, type Rgb, scale, Skin, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { candles, chain, disc, face, type Frame, frameAt, hoop, mixTone, planeOf, type Site, solid, TONE, throwLight, WARM } from "./stairwell-kit";
import { around, beam, boards, bracket, flags, heap, type Maker, type Moving, onChain, sideOf, upright, wall } from "./stairwell-mason";
import { trail } from "./stairwell-ways";

/** The foundry in which hands and hours are cast: a furnace with a mouth of fire, four gutters, moulds, and the hall through which the hours ride. */

const SOOT = mixTone(TONE.warm, TONE.dark, 0.42);
const FIRE = hex("#ff7a22");
const BRASS = hex("#ffb23c");
const { x, z, hw, hd, y, high } = ROOM;
const TOP = y + high;
/** The trough along the north wall out of which the gutters are filled. */
const TROUGH = { y: y + 2.1, z: z + hd - 0.75, from: 45.2, to: 56.4 } as const;

/** One sign of a Roman hour, as wide as its strokes need, cast as a body `deep` m thick. */
const WIDE: Readonly<Record<string, number>> = { I: 0.34, V: 0.86, X: 0.86 };
function signs(f: Framed, text: string, y0: number, tall: number, across: number, z0: number, deep: number, look: Look): void {
  const natural = [...text].reduce((sum, sign) => sum + WIDE[sign]!, 0);
  const k = Math.min(1, across / natural);
  let u = (-natural * k) / 2;
  const stroke = (a: number, b: number, w: number): void => {
    const four = (px: number, py: number): Vec3[] => [f.at(px - w / 2, py, z0 - deep / 2), f.at(px + w / 2, py, z0 - deep / 2), f.at(px + w / 2, py, z0 + deep / 2), f.at(px - w / 2, py, z0 + deep / 2)];
    solidOf(f.mesh, four(a, y0), four(b, y0 + tall), look);
  };
  for (const sign of text) {
    const [wide, mid] = [WIDE[sign]! * k, u + (WIDE[sign]! * k) / 2];
    if (sign === "I") stroke(mid, mid, 0.2 * k + 0.02);
    else if (sign === "V") {
      stroke(mid, mid - wide * 0.36, 0.2 * k);
      stroke(mid, mid + wide * 0.36, 0.12 * k);
    } else {
      stroke(mid + wide * 0.36, mid - wide * 0.36, 0.2 * k);
      stroke(mid - wide * 0.36, mid + wide * 0.36, 0.12 * k);
    }
    u += wide;
  }
}
const solidOf = (mesh: PaintMesh, low: readonly Vec3[], top: readonly Vec3[], look: Look): void => solid(mesh, [low[0]!, low[1]!, low[2]!, low[3]!], [top[0]!, top[1]!, top[2]!, top[3]!], look);
type Framed = Frame & { mesh: PaintMesh };
const framed = (mesh: PaintMesh, ...at: [number, number, number, number]): Framed => ({ ...frameAt(mesh, ...at), mesh });

export function foundry(site: Site): void {
  const { mesh, next } = site;
  const door = { hw: 1.7, high: 2.05, arch: 0.9, y: 0, kind: "way", through: 0.7 } as const;
  const slot = { at: HOURS.z, hw: 0.52, high: 2.85, arch: 0.35, y: 0, kind: "way", through: 1.3 } as const;
  const window = { hw: 0.55, high: 1.7, arch: 0.9, y: 4.3, kind: "window" } as const;
  around(site, ROOM, [
    { ...door, side: "e", at: 14 }, { ...door, side: "s", at: 50 }, { ...slot, side: "e" }, { ...slot, side: "w" },
    { ...window, side: "s", at: 45 }, { ...window, side: "s", at: 55 }, { ...window, side: "w", at: -0.4 }, { ...window, side: "w", at: 6.4 },
  ], { tone: SOOT, course: 0.52, long: [0.7, 1.5], much: 0.8 }, scale(TONE.stone, 0.66));
  for (const s of [-1, 1]) face(mesh, [[x + s * (hw + 1.3), y, 2.2], [x + s * (hw + 1.3), y, 3.6], [x + s * (hw + 1.3), y + 3.4, 3.6], [x + s * (hw + 1.3), y + 3.4, 2.2]], [-s, 0, 0], { color: scale(TONE.dark, 0.25), glow: 0.05 });
  // The wall between the hearth and the hall, with its one wide arch.
  const [mid, half] = [(PARTS.from + PARTS.to) / 2, (PARTS.to - PARTS.from) / 2];
  for (const s of [1, -1] as const) {
    const plane = upright([x, y, PARTS.z + s * 0.25], s > 0 ? 0 : Math.PI);
    wall(site, plane, -hw, hw, high, [{ x: (mid - x) * s, y: 0, hw: half - 0.1, high: 1.75, arch: 1.25, kind: "way", through: s > 0 ? 0.5 : 0.02 }], { tone: SOOT, course: 0.52, long: [0.7, 1.5], much: 0.8 });
  }
  flags(site, x - hw, x + hw, z - hd, z + hd, y, { tone: mixTone(TONE.step, TONE.warm, 0.5), free: (px, pz) => GUTTERS.some((one) => Math.abs(px - one.x) < one.hw && Math.abs(pz - one.z) < one.hd) });
  // Iron plates over the flags where brass runs: a bed, a kerb, and a grating at its end.
  const iron: Look = { color: scale(TONE.iron, 0.95), map: FINE_STROKES };
  for (const { x: gx, z: gz, hw: gw, hd: gd } of GUTTERS) {
    const f = frameAt(mesh, gx, y, gz, 0);
    f.sheet([[-gw, 0.02, -gd], [gw, 0.02, -gd], [gw, 0.02, gd], [-gw, 0.02, gd]], [0, 1, 0], { color: hex("#1c1118"), map: FINE_STROKES });
    for (const s of [-1, 1]) for (let k = 0; k < 6; k++) f.box(s * (gw + 0.08), -0.02, -gd + ((k + 0.5) * gd) / 3, 0.17, 0.07, gd / 3 - 0.02, { ...iron, color: scale(TONE.ironLit, 0.75 + next() * 0.35) }, { bevel: 0.02 });
    for (let k = -2; k <= 2; k++) f.box(k * 0.2, 0, -gd - 0.22, 0.07, 0.05, 0.5, iron);
    // Old brass has set in it.
    for (let k = 0; k < 5; k++) {
      const [px, pz] = [(next() - 0.5) * gw, (next() * 2 - 1) * gd * 0.9];
      disc(mesh, planeOf(f.at(px, 0.03, pz), [1, 0, 0], [0, 0, -1]), 0, 0.12 + next() * 0.2, 0, { color: scale(TONE.brassDark, 0.8) }, 7);
    }
  }
  // The trough that feeds them, on iron legs, with a lip over each.
  const t = frameAt(mesh, 0, TROUGH.y, TROUGH.z, 0);
  const long = TROUGH.to - TROUGH.from;
  t.box((TROUGH.from + TROUGH.to) / 2, -0.32, 0, long, 0.12, 0.9, iron, { bevel: 0.03 });
  for (const s of [-1, 1]) t.box((TROUGH.from + TROUGH.to) / 2, -0.3, s * 0.42, long, 0.42, 0.1, { ...iron, color: TONE.ironLit }, { bevel: 0.03 });
  t.sheet([[TROUGH.from, 0, -0.36], [TROUGH.to, 0, -0.36], [TROUGH.to, 0, 0.36], [TROUGH.from, 0, 0.36]], [0, 1, 0], { color: BRASS, glow: 1.5 });
  for (let px = TROUGH.from + 0.3; px <= TROUGH.to; px += (long - 0.6) / 4) t.box(px, -2.1, 0.2, 0.14, 1.8, 0.14, iron);
  for (const { x: gx } of GUTTERS) {
    t.box(gx, -0.22, -0.66, 0.5, 0.1, 0.5, iron, { bevel: 0.02 });
    for (const s of [-1, 1]) t.box(gx + s * 0.24, -0.2, -0.66, 0.08, 0.28, 0.5, iron);
  }
  furnace(site);
  for (const [i, one] of MOULDS.entries()) mould(site, one.x, one.z, ["VI", "IX", "XII"][i]!);
  hall(site);
  // Overhead: girders, a crane with a hook, and hands that are done.
  for (const pz of [22, 18, 13.6, 10.2, 6, 0]) beam(mesh, [x - hw, TOP - 0.1, pz], [x + hw, TOP - 0.1, pz], 0.34, 0.46, { color: scale(TONE.woodDark, 1 + next() * 0.3), skin: Skin.wood });
  boards(site, x - hw, x + hw, z - hd, z + hd, TOP, "z", { down: true, tone: TONE.woodDark, wide: 0.6 });
  beam(mesh, [47.5, TOP - 0.7, z + hd], [47.5, TOP - 0.7, PARTS.z], 0.3, 0.4, iron, 0.03);
  chain(mesh, [47.5, TOP - 1.1, 15.4], [47.5, y + 4.5, 15.4], 0.16, { color: TONE.ironLit });
  const west = sideOf(ROOM, "e");
  for (const [at, up, tall] of [[19.4, 0.4, 3.4], [20.5, 0.4, 2.8], [21.4, 0.4, 3.9]] as const) hand(framed(mesh, x - hw + 0.18, y + up, at, Math.PI / 2), tall, TONE.brass);
  for (const [at, r] of [[10.6, 0.75], [11, 0.5]] as const) hoop(mesh, planeOf([x - hw + 0.1, y + 1.9 + r, at], [0, 0, -1], [0, 1, 0]), r - 0.14, r, 0, 0.12, { color: TONE.brassDark, map: FINE_STROKES }, 18, { bevel: 0.03 });
  for (const [hx, hz, r, h] of [[43, 22.2, 1.1, 0.8], [57.1, 9.6, 0.9, 0.6], [42.8, -2.2, 1, 0.5], [57.3, 22.2, 0.9, 0.9]] as const) heap(site, [hx, y, hz], r, h, scale(TONE.dark, 0.9));
  trail(mesh, S.foundry - 5, S.numerals, null);
  trail(mesh, S.numerals, S.glasses, null);
  // Light: the furnace, a lantern where the way goes on, and the gate.
  bracket(site, west.plane, west.at(11.6), 2.7, 0.7, 7);
  const south = sideOf(ROOM, "s");
  bracket(site, south.plane, south.at(47.4), 2.8, 1.15, 9.5);
  bracket(site, south.plane, south.at(52.6), 2.8, 1.15, 9.5);
  bracket(site, upright([x, y, PARTS.z + 0.25], 0), -0.4, 2.8, 1, 8.5);
  bracket(site, upright([x, y, PARTS.z - 0.25], Math.PI), 0.6, 2.8, 0.9, 8.5);
  onChain(site, [45.4, y + 4.4, 0.4], TOP - 0.4, 0.55, 0.7, 8);
  candles(site, [57.3, y, 7.4], 4, 0.6, 6.5);
  throwLight(site, [FURNACE.x - 1.6, y + 1.6, FURNACE.z], "#ff8a40", 2.4, 14, 8);
  throwLight(site, [50.5, y + 2.3, TROUGH.z - 0.6], "#ffa850", 1.3, 11, 6);
  throwLight(site, [46.6, y + 2.6, 20.4], WARM, 0.8, 9, 6);
}
/** The furnace: courses of fire brick between iron bands, a mouth with bars, a flue, and the leather bellows that nobody works any more. */
function furnace(site: Site): void {
  const { mesh, next } = site;
  const { x: fx, z: fz, hw: fw, hd: fd, high: tall } = FURNACE;
  const f = frameAt(mesh, fx, y, fz, -Math.PI / 2);
  // In its own metres it looks along +z, and is wide along x.
  const brick = (): Look => ({ color: scale(mixTone(hex("#8a4a34"), TONE.dark, next() * 0.35), 0.85 + next() * 0.4), skin: Skin.stone });
  const mouth = 0.95;
  for (let row = 0; row < 8; row++) {
    const [low, h, inset] = [row * 0.425, 0.41, row > 5 ? (row - 5) * 0.16 : 0];
    for (let u = -fd + inset; u < fd - inset - 0.05;) {
      let to = Math.min(fd - inset, u + 0.55 + next() * 0.3);
      if (fd - inset - to < 0.25) to = fd - inset;
      const inMouth = low < 1.75 && low > 0.3;
      for (const [p, q] of inMouth ? [[u, Math.min(to, -mouth)], [Math.max(u, mouth), to]] as const : [[u, to] as const]) if (q - p > 0.05) f.box((p + q) / 2, low, 0, q - p - 0.015, h, fw * 2 - inset, brick(), { bevel: 0.03, skip: "0" });
      u = to;
    }
  }
  // Fire, in three sheets behind one another, and bars before it.
  f.sheet([[-mouth, 0.4, fw - 0.5], [mouth, 0.4, fw - 0.5], [mouth, 1.75, fw - 0.5], [-mouth, 1.75, fw - 0.5]], [0, 0, 1], { color: hex("#ff5a18"), glow: 2.2 });
  for (let i = 0; i < 9; i++) {
    const u = -0.85 + i * 0.21;
    const up = 0.6 + ((i * 7) % 5) * 0.13;
    f.sheet([[u - 0.16, 0.42, fw - 0.4], [u + 0.16, 0.42, fw - 0.4], [u + 0.03, 0.42 + up, fw - 0.4], [u - 0.03, 0.42 + up, fw - 0.4]], [0, 0, 1], { color: hex("#ffd070"), glow: 2.7, id: mesh.freshId() });
  }
  const iron: Look = { color: TONE.iron, map: FINE_STROKES };
  for (let u = -0.75; u <= 0.76; u += 0.3) f.bar([u, 0.4, fw + 0.03], [u, 1.78, fw + 0.03], 0.035, iron, 5);
  f.box(0, 1.76, fw - 0.02, 2.3, 0.24, 0.2, { ...iron, color: TONE.ironLit }, { bevel: 0.04 });
  f.box(0, 0.24, fw + 0.1, 2.5, 0.16, 0.5, { ...iron, color: TONE.ironLit }, { bevel: 0.04 });
  for (const h of [0.2, 2.2, 3]) f.box(0, h, 0, fd * 2 + 0.06, 0.1, fw * 2 + 0.07, iron, { skip: "01" });
  mesh.lathe(fx + 0.15, y + tall - 0.1, fz, [[1.05, 0], [0.62, 0.9], [0.48, 1.6], [0.48, high - tall]], { color: scale(TONE.rust, 0.8), map: 202 }, 14);
  for (const h of [1.7, 3.2]) mesh.lathe(fx + 0.15, y + tall + h, fz, [[0.48, 0], [0.56, 0.05], [0.56, 0.16], [0.48, 0.2]], iron, 14);
  site.halos.push({ at: [fx - 1.1, y + 1.2, fz], size: 1.5, color: FIRE });
  // From its side a spout runs into the trough.
  mesh.bar([fx - 0.2, y + 2.5, fz + fd - 0.1], [TROUGH.to - 0.2, TROUGH.y + 0.1, TROUGH.z], 0.2, { color: BRASS, glow: 1.1 }, 7);
  const b = frameAt(mesh, 57, y, 11.5, 0);
  for (let i = 0; i < 6; i++) b.box(0, 0.75 + i * 0.13, 0, 1.15 - (i % 2) * 0.16, 0.12, 1.5 - (i % 2) * 0.16, { color: scale(TONE.red, 0.7 + (i % 2) * 0.35) }, { bevel: 0.03 });
  for (const h of [0.62, 1.52]) b.box(0, h, 0, 1.3, 0.12, 1.7, { color: TONE.wood, skin: Skin.wood }, { bevel: 0.03 });
  for (const s of [-1, 1]) b.box(s * 0.5, 0, s * 0.6, 0.12, 0.62, 0.12, { color: TONE.woodDark, skin: Skin.wood });
}
/** A box of sand as high as his shoulders, with an hour in its lid that still glows. */
function mould({ mesh, next }: Site, mx: number, mz: number, text: string): void {
  const f = framed(mesh, mx, y, mz, 0);
  for (let i = 0; i < 4; i++) f.box(0, i * 0.31, 0, 1.5, 0.3, 1.1, { color: scale(TONE.wood, 0.75 + next() * 0.4), skin: Skin.wood }, { bevel: 0.025, skip: "0" });
  for (const s of [-1, 1]) f.box(s * 0.62, 0, 0, 0.1, 1.28, 1.16, { color: TONE.iron, map: FINE_STROKES }, { bevel: 0.015 });
  f.box(0, 1.22, 0, 1.36, 0.1, 0.96, { color: scale(hex("#8a6a4a"), 0.9), skin: Skin.stone }, { skip: "0" });
  const lie = planeOf(f.at(0, 1.33, 0), [-1, 0, 0], [0, 0, 1]);
  const n = text.length;
  for (const [i, sign] of [...text].entries()) {
    const u = (i - (n - 1) / 2) * 0.34;
    const line = (a: number, b: number, w: number): void => {
      const p = (px: number, py: number): Vec3 => [lie.o[0] + lie.u[0] * px, lie.o[1], lie.o[2] + py];
      face(mesh, [p(a - w, -0.32), p(a + w, -0.32), p(b + w, 0.32), p(b - w, 0.32)], [0, 1, 0], { color: BRASS, glow: 1.6 });
    };
    if (sign === "I") line(u, u, 0.045);
    if (sign === "V") { line(u, u - 0.12, 0.045); line(u, u + 0.12, 0.03); }
    if (sign === "X") { line(u + 0.12, u - 0.12, 0.045); line(u - 0.12, u + 0.12, 0.03); }
  }
}
/** A hand of a clock that leans or hangs on a wall. */
function hand(f: Framed, tall: number, tone: Rgb): void {
  const look: Look = { color: tone, map: FINE_STROKES };
  f.box(0, 0, 0, 0.16, tall * 0.62, 0.08, look, { bevel: 0.02 });
  hoop(f.mesh, planeOf(f.at(0, tall * 0.7, -0.04), f.way(1, 0, 0), [0, 1, 0]), 0.14, 0.3, 0, 0.09, look, 14, { bevel: 0.02 });
  solidOf(f.mesh, [f.at(-0.16, tall * 0.78, -0.04), f.at(0.16, tall * 0.78, -0.04), f.at(0.16, tall * 0.78, 0.04), f.at(-0.16, tall * 0.78, 0.04)], [f.at(-0.02, tall, -0.04), f.at(0.02, tall, -0.04), f.at(0.02, tall, 0.04), f.at(-0.02, tall, 0.04)], look);
}
/** The hall of the hours: the rail on which they ride, a groove in the floor, and those that were cast wrong along its walls. */
function hall(site: Site): void {
  const { mesh, next } = site;
  const iron: Look = { color: scale(TONE.ironLit, 0.85), map: FINE_STROKES };
  const up = y + HOURS.high + 0.75;
  beam(mesh, [x - hw - 1, up + 0.3, HOURS.z], [x + hw + 1, up + 0.3, HOURS.z], 0.34, 0.12, iron, 0.02);
  beam(mesh, [x - hw - 1, up + 0.2, HOURS.z], [x + hw + 1, up + 0.2, HOURS.z], 0.1, 0.3, iron, 0.02);
  for (let px = x - hw + 1.6; px < x + hw; px += 3.2) mesh.bar([px, TOP - 0.3, HOURS.z], [px, up + 0.25, HOURS.z], 0.05, iron, 6);
  const f = frameAt(mesh, x, y, HOURS.z, 0);
  f.sheet([[-hw, 0.02, -0.2], [hw, 0.02, -0.2], [hw, 0.02, 0.2], [-hw, 0.02, 0.2]], [0, 1, 0], { color: hex("#1c1118"), map: FINE_STROKES });
  for (const s of [-1, 1]) for (let k = 0; k < 8; k++) f.box(-hw + 1 + k * 2, -0.02, s * 0.28, 1.97, 0.06, 0.15, { color: scale(TONE.brassDark, 0.8 + next() * 0.4), map: FINE_STROKES }, { bevel: 0.015 });
  for (const [px, pz, turn, text, lean] of [[42.32, 6.2, Math.PI / 2, "IIII", 0.05], [57.68, -1.9, -Math.PI / 2, "VIII", 0.05], [57.66, 5.2, -Math.PI / 2, "XI", 0.05]] as const) {
    void lean;
    plate(framed(mesh, px, y, pz, turn), text, scale(TONE.brassDark, 0.8 + next() * 0.3));
  }
}
/** One hour: brass signs in an iron frame, the same from both sides. */
function plate(f: Framed, text: string, tone: Rgb): void {
  const { hw: w, hd: d, high: h } = HOURS;
  const iron: Look = { color: scale(TONE.iron, 1.15), map: FINE_STROKES };
  for (const s of [-1, 1]) f.box(s * (w - 0.08), 0, 0, 0.16, h, d * 1.5, iron, { bevel: 0.03 });
  for (const v of [0, h - 0.2]) f.box(0, v, 0, w * 2, 0.2, d * 1.7, iron, { bevel: 0.03 });
  f.box(0, 0.2, 0, w * 2 - 0.3, h - 0.4, d * 0.55, { color: hex("#2c2236"), map: FINE_STROKES });
  signs(f, text, 0.3, h - 0.62, w * 2 - 0.42, 0, d * 2, { color: tone, map: FINE_STROKES });
}

export function foundryMoves({ kit, thing }: Maker): Moving {
  const hours = ["I", "III", "V", "VII", "X", "XII"].map((text) => thing(({ mesh }) => {
    const f = framed(mesh, 0, 0, 0, 0);
    plate(f, text, TONE.brassLit);
    for (const s of [-0.5, 0.5]) f.bar([s, HOURS.high, 0], [s * 0.3, HOURS.high + 0.7, 0], 0.045, { color: TONE.ironLit }, 6);
    f.box(0, HOURS.high + 0.62, 0, 0.5, 0.26, 0.26, { color: TONE.brassDark, map: FINE_STROKES }, { bevel: 0.04 });
  }));
  const { quick } = kit;
  const m = new THREE.Matrix4();
  return {
    things: hours, from: S.foundry - 12, to: S.sinks,
    show({ w, clock, mover }, tower) {
      const chain = mover("hours");
      // Only between its two slots is an hour in the hall; a little further on, in the wall, nobody sees it.
      for (const [i, one] of hours.entries()) {
        const px = chain.x + i * HOURS.apart;
        if (px > x - hw - 1.1 && px < x + hw + 1.1) one.put(m.makeTranslation(px, chain.y + 0.03, chain.z));
      }
      const { runs } = tower.works;
      for (const { x: gx, z: gz, hw: gw, hd: gd, pair } of GUTTERS) {
        const zone = w.zones.find((one) => one.kind === "molten" && Math.abs(one.x - gx) < 0.1);
        const since = runs[pair as 0 | 1];
        const pours = (zone && zone.t >= zone.warn) || since < 0.72;
        const flicker = 0.12 * Math.sin(clock * 21 + gx * 3);
        if (pours) {
          for (let k = 0; k < 8; k++) quick.box([gx, y + 0.07 + 0.02 * Math.sin(clock * 9 + k * 1.7 + gx), gz - gd + ((k + 0.5) * gd) / 4], [gw * 2 - 0.06, 0.09, gd / 4 + 0.02], k % 2 ? BRASS : FIRE, 2.1 + flicker);
          quick.box([gx, y + 1, TROUGH.z - 0.86], [0.4, 2, 0.16], BRASS, 2.3 + flicker);
        } else if (zone) {
          // It comes: a tongue from the trough, and the kerbs begin to glow with it.
          const near = zone.t / zone.warn;
          quick.box([gx, y + 1, TROUGH.z - 0.86], [0.1 + 0.22 * near, 2, 0.1], BRASS, 1.2 + near);
          quick.box([gx, y + 0.05, gz + gd - gd * near], [gw * 1.1, 0.05, gd * 2 * near], FIRE, 0.8 + near);
          for (const s of [-1, 1]) quick.box([gx + s * (gw + 0.08), y + 0.07, gz], [0.1, 0.04, gd * 2], hex("#ff4a22"), 0.6 + near * 1.4);
        }
      }
    },
  };
}
