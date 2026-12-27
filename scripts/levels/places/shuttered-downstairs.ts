import { BASKETS, COCKS, COPPER, MANGLE, WASH, WASH_LINES, WINDOW } from "../../../src/levels/places/shuttered-laundry";
import { BOARD, HANDLES, NUMBERED, RACKS, SLAMS } from "../../../src/levels/places/shuttered-letting";
import { Y } from "../../../src/levels/places/shuttered-plan";
import type { Look, Vec3 } from "../../../src/ui/campaign/town/mesh";
import { chair, COAT, hat, openDoor, picture, portal, roomDoor, sags } from "./shuttered-doors";
import { drape, EMBER, face, fine, frameAt, knob, mixTone, ROOM, scale, sconce, type Site, Skin, throwLight, TONE, vary } from "./shuttered-kit";
import { folded, portrait, runner, waxCandles } from "./shuttered-rooms";

/** Night 1, on the floor of the Wallpaper Gallery: where the house does its washing, and the rooms which it lets. */

const { PI, sin, cos } = Math;
const [N, E, S, W] = [0, PI / 2, PI, -PI / 2];
const y = Y.paper;
const at = (site: Site, x: number, z: number, turn: number, power = 1, radius = 10): void => sconce(site, x, y + 2.05, z, turn, { power, radius });

/** Linen as it falls: a heap with folds, not a ball. */
function heap(site: Site, x: number, z: number, r: number, high: number): void {
  const { mesh, next } = site;
  const n = 9;
  const ring = [[1, 0.02], [0.86, 0.3], [0.52, 0.78], [0.12, 1]] as const;
  const rough = Array.from({ length: n }, () => 0.8 + next() * 0.4);
  const p = (i: number, k: number): Vec3 => {
    const a = (i / n) * PI * 2 + k * 0.25;
    return [x + sin(a) * r * ring[k]![0] * rough[i % n]!, y + high * ring[k]![1] * (0.86 + 0.14 * rough[(i + k) % n]!), z + cos(a) * r * ring[k]![0] * rough[i % n]!];
  };
  const id = mesh.freshId();
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) face(mesh, [p(i, k), p(i + 1, k), p(i + 1, k + 1), p(i, k + 1)], [sin((i / n) * PI * 2), 0.8, cos((i / n) * PI * 2)], { color: vary(next, i % 3 ? TONE.linen : TONE.linenDark, 0.12), id });
  mesh.standsAt(x, z, r * 0.8, r * 0.8, 0.4, 0.5);
}

function basket(site: Site, x: number, z: number, turn: number, coal: boolean): void {
  const { mesh, next } = site;
  const f = frameAt(mesh, x, y, z, turn);
  const cane = fine(TONE.woodLit, { id: mesh.freshId() });
  for (let r = 0; r < 5; r++) f.box(0, r * 0.145, 0, 1.36 + r * 0.05, 0.13, 0.8 + r * 0.045, { ...cane, color: scale(cane.color, r % 2 ? 0.86 : 1.06) }, { bevel: 0.03, skip: r < 4 ? "1" : "" });
  for (const s of [-1, 1]) mesh.wire([[0.62, 0], [0.7, 0.14], [0.62, 0.24], [0.5, 0.2]].map(([d, h]) => f.at(s * (d! + 0.14), 0.6 + h!, 0)), 0.022, cane, 4);
  for (let i = 0; i < 9; i++) {
    const [dx, dz] = [(next() - 0.5) * 1.1, (next() - 0.5) * 0.55];
    if (coal) mesh.turnedBox(...f.at(dx, 0.7, dz), 0.26, 0.2, 0.24, next() * 3, { color: scale(TONE.soot, 1 + next()), skin: Skin.stone });
    else f.box(dx, 0.7, dz, 0.5, 0.12 + next() * 0.13, 0.36, fine(vary(next, TONE.linen, 0.14)), { bevel: 0.05, tilt: (next() - 0.5) * 0.4 });
  }
  mesh.standsAt(x, z, 0.75, 0.48, 0.4, 0.5, turn);
}

function washing(site: Site): void {
  const { mesh, next } = site;
  portal(site, 33, y, 35.75, N);
  at(site, 30.05, 31, E, 0.7, 7);
  at(site, 35.95, 22.5, W, 1.0, 9);
  // Drying hall: dark between the sheets, bright behind them.
  for (const [x, z, turn, power, radius] of [[18.05, 5, E, 0.75, 9], [43.95, 9.5, W, 0.8, 9], [43.95, 1, W, 1.1, 11], [24, -4.95, N, 1.15, 12], [22, 18.95, S, 0.75, 9]] as const) at(site, x, z, turn, power, radius);
  for (const [x, z, turn, power, radius] of [[17.95, 7, W, 0.95, 10], [13, 3.05, N, 0.95, 10], [-12.95, 11, E, 1.25, 13], [-4, 3.05, N, 0.8, 8], [-12.95, 17.6, E, 0.6, 7]] as const) at(site, x, z, turn, power, radius);
  for (const [x, z, turn, power, radius] of [[-13.95, -5, E, 0.9, 10], [2, 2.95, S, 0.8, 9], [13.95, -5, W, 0.95, 10], [-13.95, -23, E, 0.9, 10], [4, -27.95, N, 0.9, 10], [13.95, -17, W, 1.2, 12]] as const) at(site, x, z, turn, power * 1.25, radius + 1);
  for (const [x, z] of [[-9, -9], [5, -7], [7.5, -20], [-9.5, -23]] as const) throwLight(site, [x, y + 3, z], "#ffc58a", 0.6, 9, 5);

  // The chute: a mouth of iron in the ceiling, and what has missed the basket.
  for (const s of [-1, 1]) {
    mesh.box(33 + s * 2.1, y + 3.5, 27.5, 0.12, 1.1, 13.4, fine(TONE.iron), "");
    mesh.box(33 + s * 2.02, y + 3.44, 27.5, 0.24, 0.08, 13.5, fine(TONE.ironLit), "");
  }
  for (let z = 21; z < 35; z += 2.2) mesh.box(33, y + 4.2, z, 4.2, 0.1, 0.12, fine(TONE.ironLit), "");
  for (const [x, z, r, high] of [[30.7, 34, 0.75, 0.5], [35.3, 31.6, 0.8, 0.62], [30.6, 25.4, 0.7, 0.45], [35.3, 26, 0.75, 0.7], [30.8, 20.6, 0.85, 0.55]] as const) heap(site, x, z, r, high);

  // The lines, on posts with cross arms, and pegs on them.
  for (const [a, b] of WASH_LINES) {
    mesh.wire(sags([a.x, a.y, a.z], [b.x, b.y, b.z], 0.06), 0.014, fine(TONE.linenDark), 3);
    if (a.z !== b.z) continue;
    for (let i = 0; i < 12; i++) mesh.box(a.x + 0.7 + next() * (b.x - a.x - 1.4), a.y - 0.09, a.z, 0.02, 0.12, 0.03, fine(TONE.woodLit), "");
  }
  for (const x of [WASH.x0, WASH.x1]) for (const z of WASH.rows) {
    mesh.bar([x, y, z], [x, WASH.rope + 0.12, z], 0.045, fine(TONE.wood), 6);
    mesh.box(x, WASH.rope - 0.05, z, 0.07, 0.07, 0.7, fine(TONE.wood), "");
    mesh.box(x, y, z, 0.4, 0.08, 0.4, fine(TONE.wood));
  }
  for (const [x, z, turn] of BASKETS.map((b) => [b.x, b.z, b.turn ?? 0] as const)) basket(site, x, z, turn, z < -20 || (x > 10 && x < 12));
  // Wet floor, sinks along the wall, washboards.
  for (let i = 0; i < 26; i++) mesh.lathe(25 + next() * 14, y + 0.005, 1 + next() * 14, [[0.15 + next() * 0.5, 0], [0, 0.002]], { color: scale(TONE.damp, 0.62) }, 9);
  for (const z of [-2.2, 8, 11, 17.2]) {
    const f = frameAt(mesh, 43.95, y, z, W);
    f.box(0, 0.5, 0.42, 1.9, 0.42, 0.8, { color: vary(next, TONE.lime, 0.08), skin: Skin.stone }, { bevel: 0.04 });
    f.box(0, 0.86, 0.42, 1.6, 0.07, 0.56, { color: scale(TONE.damp, 0.5) });
    for (const s of [-1, 1]) f.box(s * 0.7, 0, 0.42, 0.24, 0.5, 0.6, { color: TONE.brick, skin: Skin.brick });
    mesh.wire([[0.03, 1.7], [0.2, 1.72], [0.3, 1.5]].map(([d, h]) => f.at(0, h!, d!)), 0.03, fine(TONE.brass), 5);
    f.box(0.6, 0.9, 0.66, 0.34, 0.6, 0.05, fine(TONE.woodLit), { tilt: 0.12 });
  }
  // A print of a hand on the last wall, at the height of a child.
  const wet = frameAt(mesh, 18.05, y, 8.4, E);
  for (let i = 0; i < 5; i++) wet.bar([-0.05 + i * 0.03, 0.95, 0.01], [-0.12 + i * 0.06, 1.1 + (i % 4 ? 0.04 : 0), 0.01], 0.012, { color: scale(TONE.soot, 1.2) }, 4);

  mangle(site);
  copper(site);
}

function mangle(site: Site): void {
  const { mesh, next } = site;
  const { x0, x1, rollers, back, high, end } = MANGLE;
  const iron = fine(TONE.ironLit, { id: mesh.freshId() });
  // Two cheeks of cast iron, a beam over them and springs that press the upper roller down.
  for (const [x, s] of [[x0, -1], [x1, 1]] as const) {
    mesh.box(x - s * 0.16, y, (rollers + back) / 2, 0.32, high + 0.25, rollers - back + 0.3, iron, "");
    mesh.box(x - s * 0.16, y, (rollers + back) / 2, 0.44, 0.3, rollers - back + 0.7, fine(TONE.iron), "");
    for (const [h, r] of [[0.55, 0.5], [1.62, 0.44]] as const) for (let i = 0; i < 12; i++) {
      const a = (i / 12) * PI * 2;
      mesh.box(x - s * 0.36, y + h + cos(a) * r - 0.06, (rollers + back) / 2 + sin(a) * r, 0.1, 0.13, 0.13, fine(TONE.brass), "");
    }
    for (let i = 0; i < 6; i++) mesh.lathe(x - s * 0.16, y + high + 0.28 + i * 0.09, (rollers + back) / 2, [[0.14, 0], [0.2, 0.035], [0.14, 0.07]], fine(TONE.iron), 8);
  }
  mesh.box((x0 + x1) / 2, y + high + 0.82, (rollers + back) / 2, x1 - x0 + 0.5, 0.26, 0.6, iron, "");
  mesh.box((x0 + x1) / 2, y + high - 0.02, back + 0.1, x1 - x0 - 0.7, 0.5, 0.1, fine(TONE.wood), "");
  for (let i = 0; i < 3; i++) knob(mesh, [x0 + 2 + i * 3, y + high + 0.97, rollers - 0.42], 0.1, fine(TONE.brass));
  // The lip of brass in front of which the carpet goes in, worn bright.
  mesh.box((x0 + x1) / 2, y, rollers + 0.05, x1 - x0 - 0.6, 0.05, 0.14, fine(scale(TONE.brass, 1.2)), "");
  // The carpet lies on the floor as far as the shaft; what moves on it is drawn by what moves.
  const red = mixTone(TONE.plum, EMBER, 0.12);
  face(mesh, [[x0 + 0.3, y + 0.012, rollers], [x1 - 0.3, y + 0.012, rollers], [x1 - 0.3, y + 0.012, end], [x0 + 0.3, y + 0.012, end]], [0, 1, 0], { color: red, id: 151 });
  for (const x of [x0 + 0.5, x1 - 0.5]) face(mesh, [[x - 0.09, y + 0.016, rollers], [x + 0.09, y + 0.016, rollers], [x + 0.09, y + 0.016, end], [x - 0.09, y + 0.016, end]], [0, 1, 0], { color: scale(TONE.linenDark, 0.9), id: 152 });
  // The window on the shaft: a sill of stone.
  mesh.box((WINDOW.x0 + WINDOW.x1) / 2, y, 19.87, WINDOW.x1 - WINDOW.x0, 1.05, 0.26, { color: scale(TONE.bone, 0.8), skin: Skin.stone }, "");
  mesh.box((WINDOW.x0 + WINDOW.x1) / 2, y + 1.0, 19.85, WINDOW.x1 - WINDOW.x0, 0.09, 0.42, { color: TONE.bone, skin: Skin.stone }, "");
  // Flat things: what has already been through it hangs on the wall. One of them was a coat.
  const f = frameAt(mesh, -12.95, y, 0, E);
  for (const [z, w, h] of [[-6.4, 1.3, 1.9], [-8.4, 1.2, 1.7], [-13.6, 1.4, 1.9]] as const) {
    f.bar([z - w / 2 - 0.1, 2.52, 0.06], [z + w / 2 + 0.1, 2.52, 0.06], 0.02, fine(TONE.ironLit), 4);
    f.box(z, 2.5 - h, 0.05, w, h, 0.015, fine(vary(next, TONE.linen, 0.08)));
  }
  const flat = fine(mixTone(TONE.mourning, TONE.slate, 0.3));
  f.box(-15.6, 0.95, 0.05, 0.62, 1.3, 0.012, flat);
  for (const s of [-1, 1]) f.box(-15.6 + s * 0.36, 1.5, 0.05, 0.19, 0.8, 0.012, flat, { tilt: s * 0.35 });
  for (const [x, z] of [[-6, 18.4], [11.5, 18.4], [14.6, 4.2]] as const) heap(site, x, z, 0.9, 0.6);
  for (const [x, z] of [[-11.6, 5], [16.8, 15]] as const) {
    const t = frameAt(mesh, x, y, z, x < 0 ? E : W);
    t.box(0, 0.76, 0, 1.9, 0.07, 0.9, fine(TONE.woodLit), { bevel: 0.015 });
    for (const a of [-0.8, 0.8]) for (const b of [-0.35, 0.35]) t.box(a, 0, b, 0.08, 0.76, 0.08, fine(TONE.wood));
    folded(site, t, -0.45, 0.83, 0, 0.7, 0.6, 8);
    folded(site, t, 0.45, 0.83, 0, 0.65, 0.55, 5);
  }
}

function copper(site: Site): void {
  const { mesh, next } = site;
  const { x, z, r } = COPPER;
  const skin = fine(mixTone(TONE.brass, TONE.patch, 0.5), { id: mesh.freshId() });
  // A ring of brick, a kettle of copper in riveted plates, a lid that never quite shuts.
  for (let k = 0; k < 3; k++) mesh.lathe(x, y + k * 0.3, z, [[r, 0], [r, 0.29], [r - 0.06, 0.3]], { color: vary(next, TONE.brick, 0.1), skin: Skin.brick, id: 80 + k }, 26);
  mesh.lathe(x, y + 0.9, z, [[r - 0.04, 0], [r - 0.12, 0.08], [r - 0.06, 0.6], [r - 0.12, 1.5], [r - 0.3, 2.1], [r - 0.28, 2.2], [r - 0.42, 2.28]], skin, 26);
  mesh.lathe(x, y + 3.14, z, [[r - 0.34, 0], [r - 0.5, 0.16], [r * 0.5, 0.56], [0.6, 0.78], [0.55, ROOM - 3.2], [0, ROOM - 3.2]], { ...skin, color: scale(skin.color, 0.78) }, 20);
  for (const h of [1.05, 1.85, 2.6]) for (let i = 0; i < 26; i++) {
    const a = (i / 26) * PI * 2;
    knob(mesh, [x + sin(a) * (r - 0.09), y + h, z + cos(a) * (r - 0.09)], 0.035, fine(TONE.brass), 5);
  }
  // Fire doors between the cocks: they are what is so hot upstairs.
  for (const a of [PI / 4, (3 * PI) / 4, -PI / 4, (-3 * PI) / 4]) {
    const f = frameAt(mesh, x + sin(a) * (r - 0.04), y, z + cos(a) * (r - 0.04), a);
    f.box(0, 0.12, 0.05, 1.15, 0.78, 0.16, fine(TONE.iron), { bevel: 0.03 });
    for (let i = 0; i < 4; i++) f.box(0, 0.24 + i * 0.15, 0.14, 0.86, 0.05, 0.03, fine(EMBER, { glow: 1.1 }));
    throwLight(site, f.at(0, 0.7, 1.3), "#ff6a3a", 1.0, 7, 3);
    for (let i = 0; i < 6; i++) mesh.turnedBox(...f.at((next() - 0.5) * 1.6, 0, 0.6 + next() * 0.5), 0.2, 0.14, 0.17, next() * 3, { color: scale(TONE.soot, 1.4), skin: Skin.stone });
  }
  // Four pipes run out to the cocks and up into the ceiling.
  for (const { at: place, heading } of COCKS) {
    const f = frameAt(mesh, place.x, y, place.z, heading);
    f.box(0, 1.18, -0.24, 0.62, 0.74, 0.16, fine(TONE.iron), { bevel: 0.03 });
    f.bar([0, 1.95, -0.2], [0, ROOM, -0.2], 0.11, fine(TONE.ironLit), 8);
    f.bar([0, 1.12, -0.2], [0, 0.5, 0.05], 0.1, fine(TONE.ironLit), 8);
    mesh.lathe(...f.at(0, 0.36, 0.08), [[0.1, 0], [0.17, 0.02], [0.13, 0.2], [0.09, 0.24]], fine(TONE.brass), 9);
  }
  for (const [ax, az, bx, bz, h] of [[-13.8, -1, 13.8, -1, 3.9], [-13.8, -27, 13.8, -27, 3.9], [-13, -28, -13, 3, 3.6], [12.8, -28, 12.8, 3, 3.6]] as const) {
    mesh.bar([ax, y + h, az], [bx, y + h, bz], 0.13, fine(TONE.ironLit), 7);
    for (let i = 1; i < 6; i++) mesh.box(ax + ((bx - ax) * i) / 6, y + h - 0.17, az + ((bz - az) * i) / 6, 0.34, 0.34, 0.34, fine(TONE.iron), "");
  }
  // What the big one feeds: narrow boilers along the walls, each with a dial, and pipes from the crown to all of them.
  for (const [bx, bz, tall] of [[-13, -9.5, 2.6], [-13, -13, 3.1], [13, -9, 2.9], [13, -12.4, 2.5], [-9, -27, 2.8], [8.6, 1.9, 2.7], [-1.2, 1.9, 3.0]] as const) {
    const a = Math.atan2(x - bx, z - bz);
    mesh.lathe(bx, y, bz, [[0.62, 0], [0.62, 0.16], [0.55, 0.2], [0.55, tall - 0.4], [0.4, tall - 0.12], [0.12, tall], [0.12, ROOM], [0, ROOM]], { ...skin, color: vary(next, skin.color, 0.2) }, 14);
    for (const h of [0.7, tall - 0.6]) mesh.lathe(bx, y + h, bz, [[0.55, 0], [0.6, 0.04], [0.55, 0.09]], fine(TONE.iron), 14);
    const dial = frameAt(mesh, bx + sin(a) * 0.55, y, bz + cos(a) * 0.55, a);
    dial.box(0, 1.45, 0.03, 0.3, 0.3, 0.07, fine(TONE.brass), { bevel: 0.05 });
    dial.box(0, 1.5, 0.075, 0.2, 0.2, 0.012, fine(TONE.bone, { glow: 0.35 }));
    dial.box(0.03, 1.585, 0.085, 0.09, 0.018, 0.008, fine(EMBER, { glow: 1 }), { tilt: next() * 2 });
    dial.box(0, 0.3, 0.04, 0.42, 0.34, 0.08, fine(TONE.iron), { bevel: 0.02 });
    dial.box(0, 0.36, 0.085, 0.28, 0.05, 0.02, fine(EMBER, { glow: 1.2 }));
    mesh.bar([bx, y + tall - 0.3, bz], [x + sin(a + PI) * 1.6, y + 3.95, z + cos(a + PI) * 1.6], 0.1, fine(TONE.ironLit), 7);
    mesh.standsAt(bx, bz, 0.5, 0.5, 0.4, 0.5);
  }
  // Racks of poles under the ceiling, with things on them that are not all linen.
  for (const [rx, rz] of [[-8, 0.2], [2.4, -6.2], [8.4, -15.5], [2, -25]] as const) {
    for (const s of [-1, 0, 1]) mesh.bar([rx - 1.5, y + 3.05, rz + s * 0.4], [rx + 1.5, y + 3.05, rz + s * 0.4], 0.022, fine(TONE.woodLit), 4);
    for (const s of [-1, 1]) mesh.bar([rx + s * 1.2, y + 3.05, rz], [rx + s * 1.2, y + ROOM, rz], 0.014, fine(TONE.iron), 3);
    for (let i = 0; i < 4; i++) drape(mesh, frameAt(mesh, rx - 1.1 + i * 0.72, y, rz + ((i % 3) - 1) * 0.4, 0), -0.28, 0.28, 3.05, 2.35 - next() * 0.3, { color: vary(next, i % 3 ? TONE.linen : TONE.linenDark, 0.1), id: mesh.freshId() }, { folds: 2, deep: 0.04, next, rows: 1 });
  }
  // Coal by the wall, and shovels.
  for (let i = 0; i < 60; i++) {
    const k = next() ** 0.6;
    mesh.turnedBox(12.7 - next() * 2.4 * k, y + (1 - k) * 0.75 * next(), -1.2 + (next() - 0.5) * 3.6 * k, 0.22 + next() * 0.2, 0.2, 0.24, next() * 3, { color: scale(TONE.soot, 1.1 + next() * 0.9), skin: Skin.stone });
  }
  for (const [dx, tilt] of [[0, 0.14], [0.5, -0.1]] as const) {
    const f = frameAt(mesh, 13.9, y, -4 - dx, W);
    f.box(0, 0.4, 0.12, 0.035, 1.2, 0.035, fine(TONE.woodLit), { tilt });
    f.box(0, 0, 0.12, 0.28, 0.42, 0.05, fine(TONE.ironLit), { tilt, bevel: 0.02 });
  }
}

function toLet(site: Site): void {
  const { mesh, next } = site;
  // Hats.
  for (const [x, z, turn, power, radius] of [[17, -9.05, S, 0.85, 9], [35.95, -26, W, 0.8, 9], [30, -29.95, N, 0.9, 10], [35.95, -11, W, 1.2, 11], [14.05, -12, E, 0.7, 8]] as const) at(site, x, z, turn, power * 1.25, radius + 1);
  runner(mesh, [14.4, y, -22], [30, y, -22], 1.7);
  runner(mesh, [30, y, -21.2], [30, y, -14.2], 1.7);
  for (const [x, z] of [[20, -20.5], [29, -20.5]] as const) throwLight(site, [x, y + 2.8, z], "#ffd9a6", 0.6, 10, 4);
  RACKS.forEach((rack, r) => {
    const f = frameAt(mesh, rack.x, y, rack.z, 0);
    for (const s of [-1, 0, 1]) f.box(s * (rack.hw - 0.04), 0, 0, 0.07, 2.4, rack.hd * 2, fine(TONE.wood));
    for (let k = 0; k < 4; k++) {
      f.box(0, 0.12 + k * 0.62, 0, rack.hw * 2, 0.04, rack.hd * 2, fine(TONE.woodLit));
      for (let i = 0; i < 6; i++) {
        const x = -rack.hw + 0.38 + i * ((rack.hw * 2 - 0.76) / 5);
        const count = 2 + Math.floor(next() * 2);
        folded(site, f, x, 0.16 + k * 0.62, 0, 0.5, 0.5, count);
        // One pile has none yet.
        if (r === 3 && k === 2 && i === 2) {
          throwLight(site, f.at(x, 1.7, 0.9), "#ffd9a6", 0.5, 3, 2);
          continue;
        }
        hat(site, ...f.at(x, 0.17 + k * 0.62 + count * 0.075, 0), r * 7 + k * 3 + i);
      }
    }
    mesh.standsAt(rack.x, rack.z, rack.hw, rack.hd, 0.4, 0.5);
  });
  const wall = frameAt(mesh, 0, y, -29.95, N);
  for (let k = 0; k < 4; k++) {
    wall.box(25, 0.3 + k * 0.62, 0.17, 13.6, 0.04, 0.34, fine(TONE.woodLit));
    for (let i = 0; i < 17; i++) if (next() < 0.86) hat(site, 18.7 + i * 0.78, y + 0.34 + k * 0.62, -29.78, i * 3 + k);
  }
  for (let i = 0; i < 10; i++) wall.box(18.3 + i * 1.49, 0, 0.17, 0.05, 2.5, 0.34, fine(TONE.wood));

  // The board of bells: its brass is in what moves.
  const board = frameAt(mesh, BOARD.x, y, BOARD.z, S);
  board.box(0, 1.1, 0.04, 3.7, 1.35, 0.08, fine(TONE.wood), { bevel: 0.02 });
  board.box(0, 2.42, 0.07, 3.9, 0.14, 0.14, fine(TONE.woodLit), { bevel: 0.02 });
  NUMBERED.forEach((_, i) => {
    board.box(-1.5 + (i % 5) * 0.75, i < 5 ? 1.82 : 1.2, 0.09, 0.24, 0.09, 0.02, fine(TONE.bone));
    board.bar([-1.5 + (i % 5) * 0.75, 2.4, 0.1], [-1.5 + (i % 5) * 0.75, i < 5 ? 2.3 : 1.68, 0.1], 0.008, fine(TONE.brass), 3);
  });
  at(site, 38.4, -12.55, S, 0.9, 8);
  at(site, 45.4, -17.45, N, 0.9, 9);

  // The corridor of numbered doors.
  NUMBERED.forEach(({ x, z, heading }, i) => roomDoor(site, x + sin(heading) * 0.02, y, z, heading, { number: i + 1, ajar: i === 7 }));
  for (const z of [-6.7, -2.2, 2.3, 6.8, 11.6]) {
    portrait(site, frameAt(mesh, 47.02, y, z, E), 0, 1.86, 0.92);
    if (z < 11) portrait(site, frameAt(mesh, 52.98, y, z + 1.4, W), 0, 1.86, 0.92);
  }
  for (const [x, z, turn, power, radius] of [[50, -18.95, N, 0.7, 7], [47.05, -11.2, E, 0.6, 7], [52.95, -5.6, W, 0.65, 7], [52.95, 3.4, W, 0.65, 7], [47.05, 13, E, 0.8, 8]] as const) at(site, x, z, turn, power, radius);
  runner(mesh, [36.4, y, -15], [50, y, -15], 1.7);
  runner(mesh, [50, y, -15.8], [50, y, 14], 1.8);
  // A pair of shoes before each door, to be cleaned by the morning. They are all the same shoes.
  NUMBERED.forEach(({ x, z, heading }) => {
    const f = frameAt(mesh, x, y, z, heading);
    for (const s of [-1, 1]) {
      f.box(0.62 + s * 0.06, 0, 0.3, 0.09, 0.05, 0.28, fine(TONE.soot), { bevel: 0.015 });
      f.box(0.62 + s * 0.06, 0.04, 0.22, 0.08, 0.09, 0.11, fine(scale(TONE.soot, 1.5)), { bevel: 0.02 });
    }
  });

  // The landing with its doors, a table in the middle, a lamp on a chain.
  for (const { x, z, heading } of SLAMS) openDoor(site, x + sin(heading) * 0.01, y, z + cos(heading) * 0.01, heading);
  for (const [x, z, turn, power, radius] of [[61.95, 20, W, 1.0, 10], [61.95, 25.2, W, 1.0, 10], [45.55, 20.5, E, 0.95, 10], [45.55, 29.3, E, 0.9, 9], [55, 14.05, N, 0.95, 10], [54.6, 30.95, S, 1.1, 11]] as const) at(site, x, z, turn, power, radius);
  throwLight(site, [54, y + 3.0, 22], "#ffd9a6", 1.0, 11, 5);
  mesh.bar([54, y + 3.3, 22], [54, y + ROOM, 22], 0.03, fine(TONE.brass), 5);
  mesh.lathe(54, y + 2.86, 22, [[0, 0], [0.5, 0.06], [0.54, 0.12], [0.1, 0.22], [0.06, 0.46]], fine(TONE.brass), 12);
  for (let i = 0; i < 8; i++) {
    const [cx, cz] = [54 + sin((i / 8) * PI * 2) * 0.48, 22 + cos((i / 8) * PI * 2) * 0.48];
    mesh.lathe(cx, y + 2.97, cz, [[0.03, 0], [0.025, 0.2], [0, 0.2]], fine(TONE.bone), 5);
    mesh.lathe(cx, y + 3.17, cz, [[0, 0], [0.025, 0.04], [0, 0.13]], fine(TONE.flame, { glow: 2.2 }), 5);
  }
  site.halos.push({ at: [54, y + 3.2, 22], size: 0.8, color: TONE.flame });
  face(mesh, [[48.4, y + 0.01, 16.4], [59.6, y + 0.01, 16.4], [59.6, y + 0.01, 28.6], [48.4, y + 0.01, 28.6]], [0, 1, 0], { color: mixTone(TONE.plum, TONE.slate, 0.25), id: 151 });
  face(mesh, [[49, y + 0.014, 17], [59, y + 0.014, 17], [59, y + 0.014, 28], [49, y + 0.014, 28]], [0, 1, 0], { color: mixTone(TONE.plum, TONE.ink, 0.35), id: 152 });
  for (const [x, z, turn] of [[45.55, 24.5, E], [61.95, 15.4, W], [61.95, 30, W]] as const) portrait(site, frameAt(mesh, x, y, z, turn), 0, 1.9, 1.05);
  for (const [x, z, turn] of [[60.8, 30, 2.6], [46.6, 15, 0.7]] as const) chair(site, frameAt(mesh, x, y, z, turn));

  // The corridor in which the handles turn.
  HANDLES.forEach(({ x, z, heading }, i) => roomDoor(site, x + sin(heading) * 0.02, y, z, heading, { number: i + 4, handle: false }));
  for (const [x, z, turn, power, radius] of [[47.05, 32.1, E, 0.7, 7], [52.95, 37.6, W, 0.6, 7], [50, 49.95, S, 1.2, 11], [47.05, 40.3, E, 0.5, 6]] as const) at(site, x, z, turn, power, radius);
  runner(mesh, [50, y, 31], [50, y, 47.2], 1.8);
  runner(mesh, [50.9, y, 46], [42.6, y, 46], 1.8);
  portal(site, 42.25, y, 46, E);
  chair(site, frameAt(mesh, 51.9, y, 48.9, -2.4));
  waxCandles(site, 47.8, y, 49.2, 4, 0.2);

  // Six pictures of the Optician's Parlour, all still wet. In each there is one figure less.
  [-41.6, -38.6, -36, -24.6, -22, -17.6].forEach((x, i) => {
    const f = frameAt(mesh, x, y, 75.94, S);
    picture(site, f, 0, 1.75, 1.35, 0.95, mixTone(TONE.inkLit, TONE.slate, 0.4), (put) => {
      put(-1, -1, 1, -0.3, scale(TONE.boardDark, 0.9));
      for (const s of [-1, 1]) put(s * 0.66 - 0.05, 0.25, s * 0.66 + 0.05, 0.42, TONE.flame, 0, 1.1);
      put(-0.32, -0.42, 0.32, -0.2, TONE.woodLit);
      for (let k = 0; k < 5 - i; k++) {
        const at = [-0.72, 0.5, -0.4, 0.78, 0.16][k]!;
        put(at - 0.06, -0.7 + (k % 2) * 0.12, at + 0.07, 0.02, scale(TONE.soot, 1.3 + (k % 3) * 0.4));
        put(at - 0.035, 0.02, at + 0.045, 0.16, scale(TONE.bone, 0.75));
      }
      // He is in all of them.
      put(-0.07, -0.85, 0.08, -0.2, COAT);
      put(-0.045, -0.2, 0.05, -0.02, TONE.wood);
    });
    for (let k = 0; k < 7; k++) {
      const [dx, long] = [-0.58 + k * 0.19 + next() * 0.06, 0.12 + next() * 0.5];
      f.box(dx, 1.2 - long, 0.012, 0.018, long, 0.01, { color: scale([COAT, TONE.boardDark, TONE.soot][k % 3]!, 1), id: 14 });
    }
    waxCandles(site, x, y, 75.4, 2, 0.12);
  });

  // On the last table of the workroom, his size.
  const cloth = frameAt(mesh, 34, y + 0.88, 67.5, 0);
  coatFlat(site, cloth);

  // From the gate of the stairs a rope goes up through the ceiling.
  mesh.bar([-20, Y.top + ROOM - 0.4, 25.8], [-20, Y.top + ROOM + 0.1, 25.8], 0.05, fine(TONE.linenDark), 6);
  for (let i = 0; i < 9; i++) mesh.box(-20 + sin(i * 2.2) * 0.42, Y.top + ROOM - 0.07 - next() * 0.12, 25.4 + cos(i * 2.2) * 0.3, 0.36, 0.06, 0.12, { color: vary(next, TONE.boardDark, 0.2), skin: Skin.wood }, "");
  face(mesh, [[-20.45, ROOM - 0.02, 25.05], [-19.55, ROOM - 0.02, 25.05], [-19.55, ROOM - 0.02, 25.75], [-20.45, ROOM - 0.02, 25.75]], [0, -1, 0], { color: scale(TONE.soot, 0.4) });
  mesh.bar([-41, Y.top + 1.95, 5.2], [-41, Y.top + 1.95, 18.2], 0.028, fine(TONE.brass), 6);
  for (const z of [5.3, 9.6, 13.9, 18.1]) mesh.bar([-41, Y.top + 1.95, z], [-41.95, Y.top + 2.15, z], 0.022, fine(TONE.brass), 5);
}

/** A blue coat laid out to be sewn. Both sleeves are shut at the ends. */
function coatFlat(site: Site, f: ReturnType<typeof frameAt>): void {
  const blue: Look = fine(COAT, { id: site.mesh.freshId() });
  f.box(0, 0, 0.02, 0.62, 0.05, 1.05, blue, { bevel: 0.02 });
  f.box(0, 0.05, 0.02, 0.015, 0.012, 1.0, fine(TONE.linen));
  for (const s of [-1, 1]) {
    f.box(s * 0.46, 0, -0.18, 0.34, 0.05, 0.2, blue, { bevel: 0.02 });
    f.box(s * 0.78, 0, -0.06, 0.34, 0.05, 0.19, { ...blue, color: scale(COAT, 0.9) }, { bevel: 0.02 });
    // White thread, in and out.
    for (let i = 0; i < 5; i++) f.box(s * 0.94, 0.05, -0.13 + i * 0.035, 0.05, 0.008, 0.012, fine(TONE.flame));
    f.box(s * 0.15, 0.05, -0.47, 0.2, 0.025, 0.13, { ...blue, color: scale(COAT, 1.2) });
  }
  for (let i = 0; i < 4; i++) knob(site.mesh, f.at(0.05, 0.062, -0.24 + i * 0.17), 0.018, fine(TONE.brass), 5);
  throwLight(site, f.at(0, 1.6, 0), "#ffd9a6", 0.6, 4, 3);
}

export function downstairs(site: Site): void {
  washing(site);
  toLet(site);
}
