import { ATTIC, BEAMS, DOLLS, DRUM, TRUNKS, TUBS } from "../../../src/levels/places/shuttered-attic";
import { LANDING, WALLED_UP } from "../../../src/levels/places/shuttered-corridor";
import { Y } from "../../../src/levels/places/shuttered-plan";
import type { Look, Vec3 } from "../../../src/ui/campaign/town/mesh";
import { chair, coat, painted, portal, roomDoor, tally } from "./shuttered-doors";
import { drape, EMBER, face, fine, frameAt, GOLD, mixTone, rail, ROOM, scale, sconce, type Site, Skin, throwLight, TONE, vary } from "./shuttered-kit";
import { folded, letters, portrait, runner, waxCandles } from "./shuttered-rooms";
import { chain } from "./stairwell-kit";

/** Night 1, above the cloister: the corridor that is always the same, and what the house keeps under its roof. */

const { PI, sin, cos, abs } = Math;
const [N, E, S, W] = [0, PI / 2, PI, -PI / 2];
const at = (site: Site, x: number, y: number, z: number, turn: number, power = 1, radius = 10): void => sconce(site, x, y + 2.05, z, turn, { power, radius });

// ---------- The Same Corridor ----------

/** Metres along a corridor at which its doors stand: the same in each. */
const SEVEN = [1.6, 3.7, 5.8, 7.9, 10, 12.1, 14.2];

/** The pattern of the paper, along a wall that climbs 2 m: one sees faces in it, and there are none. */
function paper({ mesh }: Site, x: number, y: number, z: number, turn: number, long: number): void {
  const along = turn === N || turn === S;
  const way = (along ? x < -60 : z < 30) ? 1 : -1;
  const f = frameAt(mesh, x, y, z, turn);
  // To the right of whoever looks at the wall, or to the left.
  const [rx, , rz] = f.way(1, 0, 0);
  const side = Math.sign(along ? rx * way : rz * way);
  const [ink, pale]: Look[] = [{ color: mixTone(TONE.inkLit, TONE.slate, 0.55), id: 92 }, { color: TONE.bone, id: 93 }];
  for (let i = 0; i < long / 0.62 - 1; i++) for (let row = 0; row < 3; row++) {
    const d = 0.5 + i * 0.62 + (row % 2) * 0.31;
    const [cx, cy] = [side * d, 1.36 + row * 0.46 + (d / long) * 2];
    const q = (dx: number, dy: number): Vec3 => [cx + dx, cy + dy, 0.009];
    f.sheet([q(0, -0.17), q(0.085, 0), q(0, 0.15), q(-0.085, 0)], [0, 0, 1], ink!);
    for (const s of [-1, 1]) f.sheet([q(s * 0.1, 0.02), q(s * 0.17, 0.08), q(s * 0.14, 0.17), q(s * 0.07, 0.12)], [0, 0, 1], ink!);
    if ((i + row) % 3 === 0) for (const s of [-1, 1]) f.sheet([[cx + s * 0.03 - 0.013, cy + 0.02, 0.012], [cx + s * 0.03 + 0.013, cy + 0.02, 0.012], [cx + s * 0.03 + 0.013, cy + 0.045, 0.012], [cx + s * 0.03 - 0.013, cy + 0.045, 0.012]], [0, 0, 1], pale!);
  }
}

function corridor(site: Site): void {
  const { mesh, next } = site;
  const { second, third, fourth, last } = LANDING;
  portal(site, -42.25, Y.top, 22, E);
  portal(site, -46, fourth, 39, N);
  // One weak lamp where it begins, and a strong one where it ends: that is where one goes.
  at(site, -45.5, 0, 23.95, S, 0.7, 7);
  at(site, -69.95, second, 22, E, 1.25, 12);
  at(site, -68, third, 51.95, S, 1.3, 13);
  at(site, -75.95, third, 47.6, E, 0.75, 8);
  at(site, -62.05, third, 50.3, W, 0.8, 8);
  at(site, -57, 5, 46.95, S, 0.55, 6);
  at(site, -40.05, fourth, 45, W, 1.25, 12);
  at(site, -50.4, fourth, 50.95, S, 0.7, 8);
  at(site, -47.95, 7, 32, E, 0.5, 6);
  at(site, -47.95, last, 23.6, E, 1.1, 10);

  // Seven doors, twice, and six pictures between them. Then open by a hand. Then none.
  SEVEN.forEach((d, i) => {
    const [x, z] = [-49 - d - 0.6, 24 + d - 0.2];
    const up = (k: number): number => k * 2;
    roomDoor(site, x, up((-49 - x) / 17), i % 2 ? 23.98 : 20.02, i % 2 ? S : N, { number: i + 1 });
    roomDoor(site, i % 2 ? -66.02 : -69.98, second + up((z - 24) / 15), z, i % 2 ? W : E, { number: i + 1 });
    if (i === 6) return;
    portrait(site, frameAt(mesh, x - 0.3, up((-49 - x + 0.3) / 17), i % 2 ? 20.02 : 23.98, i % 2 ? N : S), 0, 1.86, 0.92);
    portrait(site, frameAt(mesh, i % 2 ? -69.98 : -66.02, second + up((z - 23.7) / 15), z + 0.3, i % 2 ? E : W), 0, 1.86, 0.92);
  });
  [1.6, 3.9, 6.2, 8.5].forEach((d, i) => roomDoor(site, -62 + d, third + d / 5, i % 2 ? 43.02 : 46.98, i % 2 ? N : S, { number: i + 1, ajar: true }));
  // The landing with eight doors: seven in the walls.
  for (const [x, z, turn] of [[-74.4, 51.98, S], [-66.0, 51.98, S], [-63.4, 51.98, S], [-75.98, 42, E], [-75.98, 45.4, E], [-75.98, 49.8, E], [-72.6, 39.02, N]] as const) roomDoor(site, x, third, z, turn, { number: 3 });
  for (const [x, z, turn] of [[-61.98 - 0.04, 41.2, W], [-75.98, 43.7, E]] as const) portrait(site, frameAt(mesh, x, third, z, turn), 0, 1.95, 1.15);
  for (const [x, up, z, turn, long] of [[-49, 0, 20.02, N, 17], [-49, 0, 23.98, S, 17], [-69.98, second, 24, E, 15], [-66.02, second, 24, W, 15], [-62, third, 43.02, N, 10], [-62, third, 46.98, S, 10], [-47.98, fourth, 39, E, 14], [-44.02, fourth, 39, W, 14]] as const) paper(site, x, up, z, turn, long);
  runner(mesh, [-42.6, 0, 22], [-49, 0, 22], 1.7);
  runner(mesh, [-49, 0, 22], [-66, second, 22], 1.7);
  runner(mesh, [-68, second, 24], [-68, third, 39], 1.7);
  runner(mesh, [-68, third, 39], [-68, third, 50], 1.7);
  runner(mesh, [-62, third, 45], [-52, fourth, 45], 1.7);
  runner(mesh, [-46, fourth, 39], [-46, last, 25], 1.7);

  // A cupboard has been pushed aside, and behind it is a way in.
  const cup = frameAt(mesh, -65.1, third, 39.36, N);
  cup.box(0, 0, 0, 1.5, 2.5, 0.6, fine(TONE.wood), { bevel: 0.03 });
  for (const s of [-1, 1]) cup.box(s * 0.36, 0.18, 0.31, 0.64, 2.12, 0.04, fine(scale(TONE.wood, 1.35)), { bevel: 0.02 });
  cup.box(0, 2.5, 0, 1.62, 0.12, 0.7, fine(TONE.woodLit), { bevel: 0.03 });
  for (let i = 0; i < 3; i++) mesh.box(-63.4 + i * 0.35, third + 0.004, 39.5 + i * 0.12, 1.1, 0.006, 0.03, { color: scale(TONE.boardDark, 0.6) });

  // The room without a door. Somebody has counted here.
  const { x0, x1, z0 } = WALLED_UP;
  waxCandles(site, -56.4, third, 28.6, 5, 0.3);
  waxCandles(site, -62.6, third, 35.6, 3, 0.2);
  throwLight(site, [-56.6, third + 1.1, 29.6], "#ffc078", 0.85, 9, 4);
  throwLight(site, [-61.8, third + 1.1, 34.8], "#ffc078", 0.6, 6, 4);
  tally(frameAt(mesh, 0, third, z0 + 0.01, N), -63.2, 2.3, 27, next);
  tally(frameAt(mesh, 0, third, z0 + 0.01, N), -59.4, 2.3, 27, next);
  tally(frameAt(mesh, 0, third, z0 + 0.01, N), -55.4, 2.15, 16, next);
  tally(frameAt(mesh, x0 + 0.01, third, 0, E), -34.4, 2.2, 18, next);
  tally(frameAt(mesh, x1 - 0.01, third, 0, W), 28.2, 2.3, 22, next);
  chair(site, frameAt(mesh, x1 - 1.0, third, z0 + 1.0, 2.36));
  chair(site, frameAt(mesh, -58.2, third, 32.6, 0.4));
  letters(site, -54.5, third, 33.4, 40, 1.4);
  const bed = frameAt(mesh, x0 + 1.4, third, 29.2, E);
  bed.box(0, 0.3, 0, 0.95, 0.22, 2.0, fine(TONE.linenDark), { bevel: 0.03 });
  bed.box(0.1, 0.52, 0.2, 0.86, 0.06, 1.4, fine(TONE.linen), { tilt: 0.05 });
  for (const z of [-1.02, 1.02]) for (const s of [-1, 1]) bed.bar([s * 0.46, 0, z], [s * 0.46, z < 0 ? 1.1 : 0.8, z], 0.025, fine(TONE.ironLit), 5);
  bed.bar([-0.46, 1.08, -1.02], [0.46, 1.08, -1.02], 0.025, fine(TONE.ironLit), 5);

  // The fourth landing: a table where the telephone stood, and people who listen.
  const desk = frameAt(mesh, -40.6, fourth, 49.6, W);
  desk.box(0, 0.74, 0, 1.3, 0.06, 0.6, fine(TONE.woodLit), { bevel: 0.015 });
  for (const s of [-1, 1]) for (const d of [-1, 1]) desk.bar([s * 0.55, 0, d * 0.22], [s * 0.5, 0.74, d * 0.2], 0.03, fine(TONE.wood), 5);
  letters(site, -40.6, fourth + 0.8, 49.4, 7, 0.24);
  chair(site, frameAt(mesh, -41.2, fourth, 47.9, 0.6));
  const north = frameAt(mesh, 0, fourth, 50.96, S);
  for (const [x, size] of [[42.4, 1.05], [45.0, 1.3], [47.6, 1.05]] as const) portrait(site, north, x, 1.95, size);
  const south = frameAt(mesh, 0, fourth, 39.04, N);
  for (const x of [-50.2, -42.2]) portrait(site, south, x, 1.9, 1.05);
  roomDoor(site, -51.98, fourth, 41.2, E, { ajar: true, number: 5 });
  roomDoor(site, -51.98, fourth, 49.2, E, { ajar: true, number: 6 });

  // No door at all, and one picture at the end.
  painted(site, frameAt(mesh, -46, last, 19.03, N), 0, 1.98, 2.2, true);
  throwLight(site, [-46, last + 2.6, 20.6], "#ffd9a6", 0.8, 6, 4);
}

// ---------- Under the roof ----------

/** Something under a sheet, with shoulders; one hopes that it is a chair. */
function shrouded(site: Site, x: number, z: number, high: number, wide: number): void {
  const { mesh, next } = site;
  const n = 12;
  const id = mesh.freshId();
  const to = next() * PI * 2;
  // Head, neck, shoulders, and from there the cloth hangs almost straight.
  const cut = [[0.03, 1], [0.13, 0.955], [0.145, 0.885], [0.1, 0.83], [wide * 0.62, 0.755], [wide * 0.72, 0.55], [wide * 0.84, 0.25], [wide, 0.01]] as const;
  const p = (i: number, k: number): Vec3 => {
    const a = (i / n) * PI * 2;
    const [r, up] = cut[k]!;
    const flat = k > 3 ? 1 - 0.32 * abs(cos(a)) : 1;
    const fold = k > 4 ? 1 + (i % 2 ? 0.09 : -0.09) * (k - 4) * 0.6 : 1;
    const [dx, dz] = [sin(a) * r * fold, cos(a) * r * flat * fold + (k < 4 ? 0.05 : 0)];
    return [x + dx * cos(to) + dz * sin(to), ATTIC + high * up, z - dx * sin(to) + dz * cos(to)];
  };
  for (let i = 0; i < n; i++) for (let k = 0; k < cut.length - 1; k++) {
    const mid = ((i + 0.5) / n) * PI * 2 + to;
    face(mesh, [p(i, k + 1), p(i + 1, k + 1), p(i + 1, k), p(i, k)], [sin(mid), k === 3 ? 1.2 : 0.3, cos(mid)], { color: scale(TONE.linenDark, (k > 3 && i % 2 ? 0.92 : 1.15) * (1 - k * 0.025)), id });
  }
  mesh.standsAt(x, z, wide * 0.8, wide * 0.8, 0.4, 0.5);
}

function trunk(site: Site, x: number, z: number, hw: number, hd: number, high: number, turn: number, open: boolean): void {
  const { mesh, next } = site;
  const f = frameAt(mesh, x, ATTIC, z, turn);
  const wood = fine(vary(next, TONE.wood, 0.2), { id: mesh.freshId() });
  f.box(0, 0, 0, hw * 2, high * 0.68, hd * 2, wood, { bevel: 0.03 });
  if (open) {
    const deep = hw > hd;
    f.box(deep ? 0 : -hw, high * 0.66, deep ? -hd : 0, deep ? hw * 2 : 0.1, high * 0.7, deep ? 0.1 : hd * 2, wood, { bevel: 0.03 });
    folded(site, f, 0, high * 0.66, 0, hw * 1.5, hd * 1.4, 3);
  } else f.box(0, high * 0.7, 0, hw * 2 + 0.03, high * 0.3, hd * 2 + 0.03, { ...wood, color: scale(wood.color, 1.2) }, { bevel: 0.07 });
  for (const s of [-1, 1]) f.box(s * hw * 0.62, 0.01, 0, 0.07, high * (open ? 0.68 : 1) + 0.012, hd * 2 + 0.05, fine(TONE.iron));
  mesh.standsAt(x, z, hw, hd, 0.4, 0.5, turn);
}

function loft(site: Site): void {
  const { mesh, next } = site;
  const y = ATTIC;
  for (const [x, z, turn, power, radius] of [
    [-43.95, 8, E, 0.95, 10], [-34.25, 24, W, 0.8, 8], [-33.75, 20.5, E, 0.8, 8], [-27.5, 3.05, N, 0.95, 10], [-25.25, 13, W, 0.75, 8], [-20.5, 25.95, S, 1.15, 11], [-18.05, 5, W, 0.7, 8],
    [-13, 17.95, S, 0.9, 9], [11.5, 3.05, N, 1.25, 13], [31.95, 14.6, W, 0.8, 9], [24, 17.95, S, 0.8, 9], [16.05, -3, E, 0.8, 9], [31.95, -5, W, 0.9, 9],
    [31.95, -17, W, 0.8, 9], [14, -8.05, S, 0.9, 10], [2, -25.95, N, 0.7, 9], [-6.95, -23, E, 0.95, 10],
  ] as const) at(site, x, y, z, turn, power * 1.25, radius + 1);
  for (const [x, z, power] of [[-39, 15, 0.6], [-29, 14, 0.55], [-13.5, 11, 0.6], [25, 6, 0.7], [15, -17, 0.55]] as const) throwLight(site, [x, y + 2.6, z], "#ffd9a6", power, 10, 4);
  portal(site, -44, y, 22, E, 1.14);
  // Bones of the roof: a tie across, and struts from the walls up into the dark.
  const beam: Look = { color: scale(TONE.boardDark, 0.95), skin: Skin.wood, id: 44 };
  const truss = (x0: number, x1: number, z0: number, z1: number, alongX: boolean): void => {
    const [a, b] = alongX ? [x0, x1] : [z0, z1];
    const f = alongX ? frameAt(mesh, 0, y, z0, 0) : frameAt(mesh, x0, y, 0, W);
    f.box((a + b) / 2, 3.35, 0, b - a, 0.24, 0.2, beam);
    for (const [from, s] of [[a, 1], [b, -1]] as const) f.bar([from + s * 0.05, 2.0, 0], [from + s * 1.35, 3.4, 0], 0.09, beam, 4);
    for (const s of [0.28, 0.72]) f.bar([a + (b - a) * s, 3.5, 0], [a + (b - a) * (s < 0.5 ? s - 0.12 : s + 0.12), ROOM - 0.1, 0], 0.07, beam, 4);
  };
  for (const z of [6, 11, 17]) truss(-44, -34.2, z, z, true);
  for (const z of [5.5, 10.5, 16, 21.5]) truss(-33.8, -25.2, z, z, true);
  for (const x of [-15, -10.6, 8.6, 13]) truss(x, x, 3, 18, false);
  for (const z of [15, 9.5, 1, -5]) truss(16, 32, z, z, true);
  for (const x of [28, 17, 9, 0]) truss(x, x, -26, -8, false);

  // Tubs under the leaks: `shuttered-night-1-moves` lets it drip.
  for (const { x, z } of TUBS) {
    mesh.lathe(x, y, z, [[0.36, 0], [0.42, 0.34], [0.45, 0.36], [0.4, 0.34], [0.39, 0.28], [0, 0.28]], fine(TONE.ironLit), 11);
    for (let i = 0; i < 5; i++) mesh.lathe(x + sin(i * 2.4) * (0.6 + next() * 0.5), y + 0.004, z + cos(i * 2.4) * (0.6 + next() * 0.5), [[0.1 + next() * 0.25, 0], [0, 0.002]], { color: scale(TONE.damp, 0.55) }, 8);
  }
  TRUNKS.forEach((one, i) => trunk(site, one.x, one.z, one.hw, one.hd, one.high - one.low, one.turn ?? 0, i % 2 === 0));
  for (const [x, z, high, wide] of [[-42.6, 18.8, 1.7, 0.6], [-35.4, 4.4, 1.35, 0.7], [-32.6, 24.8, 1.95, 0.55], [-26.4, 24.6, 1.2, 0.8], [-31.8, 4.2, 1.8, 0.5], [-24.0, 4.2, 1.5, 0.6], [-19.2, 9.0, 1.85, 0.5], [30.8, 16.6, 1.6, 0.7], [17.2, 6.4, 1.8, 0.5], [30.6, -22.6, 1.4, 0.8]] as const) shrouded(site, x, z, high, wide);
  // Chairs upon chairs, picture frames without pictures, a cage, beds taken apart.
  for (const [x, z, turn] of [[-41.8, 25, 0.4], [-40.9, 25.2, 2.8], [-23.2, 6.4, 1.2], [12.6, 16.8, 3.3], [29.6, 16.9, 2.2]] as const) {
    chair(site, frameAt(mesh, x, y, z, turn));
    chair(site, frameAt(mesh, x + 0.05, y + 0.47, z, turn + PI * 0.93));
  }
  for (const [x, z, turn] of [[-43.8, 12, E], [-25.35, 9, W], [-18.2, 23, W], [31.8, 2, W]] as const) {
    const f = frameAt(mesh, x, y, z, turn);
    for (let i = 0; i < 3; i++) {
      const [w, h] = [1.1 - i * 0.2, 1.5 - i * 0.25];
      for (const s of [-1, 1]) f.box(s * (w / 2), 0.02, 0.1 + i * 0.07, 0.09, h, 0.05, fine(vary(next, TONE.woodLit, 0.2)));
      for (const up of [0.02, h - 0.06]) f.box(0, up, 0.1 + i * 0.07, w, 0.09, 0.05, fine(vary(next, TONE.woodLit, 0.2)));
    }
  }
  for (const [x, z] of [[-30.3, 13.2], [28.6, 9.2]] as const) {
    mesh.bar([x, y + 2.5, z], [x, y + ROOM, z], 0.012, fine(TONE.iron), 3);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * PI * 2;
      mesh.wire([[0.24, 1.75], [0.25, 2.15], [0.15, 2.42], [0, 2.52]].map(([r, h]) => [x + sin(a) * r!, y + h!, z + cos(a) * r!] as Vec3), 0.007, fine(TONE.brass), 3);
    }
    mesh.lathe(x, y + 1.72, z, [[0.25, 0], [0.25, 0.05], [0, 0.05]], fine(TONE.brass), 9);
  }
  for (const [x, z, w] of [[-37, 25.85, 1.7], [-22, 25.85, 1.5], [-29.4, 3.1, 1.9]] as const) {
    const f = frameAt(mesh, x, y, z, z > 20 ? S : N);
    for (const s of [-1, 1]) f.bar([s * (w / 2), 0, 0.3], [s * (w / 2), 1.5, 0.05], 0.03, fine(TONE.ironLit), 5);
    for (const up of [0.3, 1.0, 1.5]) f.bar([-w / 2, up, 0.3 - up / 6], [w / 2, up, 0.3 - up / 6], 0.02, fine(TONE.ironLit), 4);
    for (let i = 1; i < 6; i++) f.bar([-w / 2 + (i * w) / 6, 0.3, 0.25], [-w / 2 + (i * w) / 6, 1.5, 0.05], 0.012, fine(TONE.ironLit), 3);
  }
  // Chimneys come up through the floor and go out through the roof.
  for (const [x, z] of [[-43.2, 22.6 - 6], [-18.9, 20.2], [31.2, 6.4], [-6.2, -9]] as const) {
    for (let r = 0; r < 6; r++) mesh.box(x, y + r * 0.77, z, 1.3 - (r % 2) * 0.03, 0.772, 1.1 - (r % 2) * 0.03, { color: vary(next, mixTone(TONE.patch, TONE.ink, r * 0.12), 0.08), skin: Skin.brick, id: 80 + (r % 3) }, "");
    mesh.standsAt(x, z, 0.65, 0.55, 0.5, 0.5);
  }

  over(site);

  // The drum, with three grooves for three ropes, and the hole through which the weight goes.
  portal(site, 22, y, -8, N);
  const iron = fine(TONE.ironLit, { id: mesh.freshId() });
  mesh.lathe(DRUM.x, y, DRUM.z, [[DRUM.r, 0], [DRUM.r, 0.2], [DRUM.r - 0.2, 0.25], [DRUM.r - 0.22, 1.6], [DRUM.r, 1.66], [DRUM.r, 1.9], [DRUM.r - 0.35, 1.9], [DRUM.r - 0.4, 1.5], [0, 1.5]], iron, 16);
  for (const h of [0.45, 0.85, 1.25]) for (let i = 0; i < 4; i++) mesh.lathe(DRUM.x, y + h + i * 0.06, DRUM.z, [[DRUM.r - 0.2, 0], [DRUM.r - 0.14, 0.03], [DRUM.r - 0.2, 0.06]], fine(scale(TONE.linenDark, 0.9)), 14);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * PI * 2;
    mesh.box(DRUM.x + sin(a) * (DRUM.r - 0.05), y + 1.7, DRUM.z + cos(a) * (DRUM.r - 0.05), 0.1, 0.14, 0.1, fine(TONE.brass), "b");
  }

  nursery(site);

  // The back stair, down through the thickness of the house.
  portal(site, -28, Y.top, 1.75, N);
  at(site, -12, 6.8, -16.05, S, 0.9, 9);
  at(site, -20, 5, -16.05, S, 0.85, 9);
  at(site, -30.95, 4, -18, E, 1.0, 10);
  at(site, -26.05, 2.6, -8, W, 0.85, 8);
  at(site, -26.05, 0.7, -2, W, 1.0, 10);
  runner(mesh, [-7, y, -18], [-24, 4, -18], 1.5, mixTone(TONE.slate, TONE.plum, 0.4));
  runner(mesh, [-28, 4, -14], [-28, 0, 1.4], 1.5, mixTone(TONE.slate, TONE.plum, 0.4));
  rail(mesh, [-7, y, -19.85], [-24, 4, -19.85], { high: 0.95 });
  for (const [x, up, z] of [[-10, 7.3, -19.96], [-15, 6.1, -19.96], [-20, 4.95, -19.96]] as const) portrait(site, frameAt(mesh, x, up, z, N), 0, 1.85, 0.9);
}

/** Where the floor over the Rotunda has gone: edges, stumps of joists, and what is left of the walls. */
function over(site: Site): void {
  const { mesh, next } = site;
  const { west, from, to, east, z0, z1 } = BEAMS;
  const [y, under] = [ATTIC, ROOM + 0.02];
  const dark: Look = { color: mixTone(TONE.brickDark, TONE.ink, 0.35), skin: Skin.brick };
  // A little longer than the hole, behind the panels beside it, which end where they like.
  const [w0, w1] = [west - 1.3, east + 1.3];
  for (const [z, n] of [[2.99, 1], [18.01, -1]] as const) {
    face(mesh, [[w0, under, z], [w1, under, z], [w1, y + 2.6, z], [w0, y + 2.6, z]], [0, 0, n], dark);
    face(mesh, [[w0, y + 2.6, z], [w1, y + 2.6, z], [w1, y + ROOM, z], [w0, y + ROOM, z]], [0, 0, n], { color: TONE.ink, skin: Skin.wood });
  }
  face(mesh, [[west, y + ROOM, 3], [east, y + ROOM, 3], [east, y + ROOM, 18], [west, y + ROOM, 18]], [0, -1, 0], { color: TONE.ink, skin: Skin.wood, id: 23 });
  for (let x = west + 1.6; x < east; x += 2) mesh.box(x, y + ROOM - 0.24, 10.5, 0.18, 0.22, 15, { color: scale(TONE.inkLit, 0.85), id: 44 }, "");
  const wood = (): Look => ({ color: vary(next, TONE.boardDark, 0.2), skin: Skin.wood, id: 160 });
  for (const [x, s] of [[west, 1], [east, -1]] as const) {
    face(mesh, [[x, under, 3], [x, under, 18], [x, y, 18], [x, y, 3]], [s, 0, 0], { color: mixTone(TONE.boardDark, TONE.ink, 0.5), skin: Skin.wood });
    // Broken boards and joists stand out over the edge, none as long as the next.
    for (let z = 3.6; z < 17.8; z += 1.25) mesh.box(x + s * (0.2 + next() * 0.35), y - 0.36, z, 0.8 + next() * 0.6, 0.24, 0.17, wood(), "");
    for (let z = 3.3; z < 17.8; z += 0.55) if (Math.abs(z - 11) > 0.9) mesh.box(x + s * (0.05 + next() * 0.22), y - 0.075, z, 0.3 + next() * 0.5, 0.06, 0.42, wood(), "");
  }
  // What he runs over: two joists as thick as a man, with planks nailed across.
  for (const z of [z0 + 0.35, z1 - 0.35]) mesh.box((from + to) / 2, y - 0.48, z, to - from + 0.7, 0.42, 0.3, { color: scale(TONE.boardDark, 1.1), skin: Skin.wood }, "");
  for (const [z, s] of [[z0, -1], [z1, 1]] as const) face(mesh, [[from, y - 0.09, z], [to, y - 0.09, z], [to, y, z], [from, y, z]], [0, 0, s], wood());
  for (const [x, s] of [[from, -1], [to, 1]] as const) face(mesh, [[x, y - 0.09, z0], [x, y - 0.09, z1], [x, y, z1], [x, y, z0]], [s, 0, 0], wood());
  for (const x of [from + 0.2, to - 0.2]) for (const z of [z0 + 0.35, z1 - 0.35]) chain(mesh, [x, y - 0.1, z], [x + (x < 0 ? -0.6 : 0.6), y + ROOM - 0.2, z], 0.12, fine(TONE.ironLit));
  // A paler edge, so that one sees where it ends.
  for (const x of [west - 0.05, from + 0.05, to - 0.05, east + 0.05]) {
    const [a, b] = Math.abs(x) < 6 && x > west ? (x < east ? [z0, z1] : [9.4, 12.6]) : [9.4, 12.6];
    face(mesh, [[x - 0.05, y + 0.008, a], [x + 0.05, y + 0.008, a], [x + 0.05, y + 0.008, b], [x - 0.05, y + 0.008, b]], [0, 1, 0], { color: TONE.bone });
  }
}

/** The nanny's attic: a house in the house, and chairs around it for those who watch. */
function nursery(site: Site): void {
  const { mesh, next } = site;
  const y = ATTIC;
  const f = frameAt(mesh, DOLLS.x, y, DOLLS.z, S);
  const [hw, hd] = [1.5, 0.75];
  const wall = fine(TONE.bone, { id: mesh.freshId() });
  f.box(0, 0, 0, hw * 2, 0.34, hd * 2, fine(TONE.wood), { bevel: 0.02 });
  f.box(0, 0.34, -hd + 0.03, hw * 2, 1.76, 0.05, { ...wall, color: scale(TONE.inkLit, 1.2) });
  for (const s of [-1, 1]) f.box(s * (hw - 0.03), 0.34, 0, 0.06, 1.76, hd * 2, wall);
  // Five floors, as in the big one, and a shaft through all of them.
  for (let k = 0; k <= 5; k++) for (const s of [-1, 1]) f.box(s * 0.95, 0.34 + k * 0.35, 0, 1.06, 0.03, hd * 2 - 0.04, fine(TONE.woodLit));
  for (const s of [-1, 1]) for (let k = 0; k < 5; k++) {
    f.box(s * 0.43, 0.37 + k * 0.35, 0, 0.025, 0.32, hd * 2 - 0.06, fine(scale(TONE.slate, 0.9)));
    // A chair, a table, a door: all of it as long as a finger.
    f.box(s * (0.75 + next() * 0.3), 0.37 + k * 0.35, 0.2, 0.12, 0.1, 0.1, fine(TONE.wood));
    f.box(s * (1.2 + next() * 0.12), 0.37 + k * 0.35, -0.35, 0.1, 0.24, 0.03, fine(TONE.bone));
    if (k !== 2) f.box(s * 1.05, 0.62 + k * 0.35, -0.5, 0.05, 0.05, 0.05, fine(TONE.flame, { glow: 0.9 }));
  }
  // The roof, with one gold window; and at the bottom a red one, and a bed with nobody in it.
  for (const s of [-1, 1]) f.box(s * 0.78, 2.32, 0, 1.78, 0.06, hd * 2 + 0.2, fine(TONE.mourning), { tilt: -s * 0.36 });
  f.box(0, 2.14, 0.3, 0.34, 0.24, 0.04, fine(GOLD, { glow: 2.2 }));
  f.box(0, 0.36, 0.18, 0.34, 0.09, 0.52, fine(TONE.linen, { glow: 0.2 }), { bevel: 0.01 });
  f.box(0, 0.45, -0.02, 0.24, 0.05, 0.1, fine(TONE.linenDark));
  f.box(0, 0.42, -0.66, 0.5, 0.3, 0.03, fine(EMBER, { glow: 1.7 }));
  throwLight(site, f.at(0, 2.3, 1.1), "#ffc558", 1.1, 7, 4);
  throwLight(site, f.at(0, 0.6, 1.1), "#ff6a3a", 0.55, 4, 2);
  site.halos.push({ at: f.at(0, 2.26, 0.45), size: 0.5, color: GOLD });
  mesh.standsAt(DOLLS.x, DOLLS.z, hw, hd, 0.5, 0.6);
  // Five small chairs before it, and on one of them a coat of somebody small.
  for (let i = 0; i < 5; i++) {
    const a = -1.0 + i * 0.5;
    const [x, z] = [DOLLS.x + sin(a) * 3.1, DOLLS.z - 0.4 - cos(a) * 2.7];
    chair(site, frameAt(mesh, x, y, z, Math.atan2(DOLLS.x - x, DOLLS.z - z)));
    if (i === 3) coat(site, frameAt(mesh, x, y + 1.24, z - 0.05, Math.atan2(DOLLS.x - x, DOLLS.z - z)), scale(TONE.plum, 1.4), 0.7);
  }
  // A horse on rockers, blocks, cots pushed together, and the cradle by the wall.
  const horse = frameAt(mesh, 19.5, y, -23.2, 0.7);
  for (const s of [-1, 1]) {
    mesh.wire([[-0.75, 0.2], [-0.4, 0.06], [0, 0.02], [0.4, 0.06], [0.75, 0.2]].map(([z, h]) => horse.at(s * 0.2, h!, z!)), 0.03, fine(TONE.woodLit), 4);
    for (const z of [-0.35, 0.35]) horse.bar([s * 0.19, 0.08, z * 1.25], [s * 0.13, 0.72, z], 0.045, fine(TONE.bone), 5);
  }
  horse.box(0, 0.68, 0, 0.32, 0.36, 0.95, fine(TONE.bone), { bevel: 0.08 });
  horse.bar([0, 0.92, 0.4], [0, 1.35, 0.66], 0.12, fine(TONE.bone), 6);
  horse.bar([0, 1.36, 0.6], [0, 1.2, 0.96], 0.09, fine(TONE.bone), 6);
  for (let i = 0; i < 5; i++) horse.box(0, 0.98 + i * 0.09, 0.32 + i * 0.05, 0.05, 0.13, 0.12, fine(TONE.mourning));
  for (let i = 0; i < 14; i++) mesh.turnedBox(15.4 + next() * 2.4, y, -11.6 + next() * 1.8, 0.17, 0.17, 0.17, next() * 3, fine(vary(next, i % 3 ? TONE.bone : TONE.plum, 0.25)));
  for (const [x, z, turn] of [[26, -24.8, 0], [28.2, -24.8, 0], [30.6, -12, W], [-5.6, -13.6, E]] as const) {
    const c = frameAt(mesh, x, y, z, turn);
    c.box(0, 0.36, 0, 0.8, 0.16, 1.5, fine(TONE.linenDark), { bevel: 0.02 });
    for (const s of [-1, 1]) for (let i = 0; i <= 8; i++) c.bar([s * 0.42, i % 8 ? 0.3 : 0, -0.78 + i * 0.195], [s * 0.42, 0.95, -0.78 + i * 0.195], i % 8 ? 0.012 : 0.03, fine(TONE.ironLit), 3);
    for (const s of [-1, 1]) c.bar([s * 0.42, 0.95, -0.78], [s * 0.42, 0.95, 0.78], 0.022, fine(TONE.ironLit), 4);
    mesh.standsAt(x, z, 0.45, 0.8, 0.4, 0.5, turn);
  }
  runner(mesh, [22, y, -8.6], [22, y, -18], 1.6);
  runner(mesh, [22, y, -18], [-6.8, y, -18], 1.6);
  for (const [x, z, turn] of [[31.95, -20.5, W], [6, -25.95, N], [12, -25.95, N], [26, -25.95, N]] as const) portrait(site, frameAt(mesh, x, y, z, turn), 0, 1.7, 0.8);
  // Small clothes on a line across the corner.
  mesh.bar([-6.8, y + 2.2, -21.5], [2, y + 2.2, -25.8], 0.01, fine(TONE.linenDark), 3);
  for (let i = 0; i < 6; i++) {
    const k = (i + 0.7) / 6.6;
    drape(mesh, frameAt(mesh, -6.8 + 8.8 * k, y, -21.5 - 4.3 * k, 0.45), -0.24, 0.24, 2.2, 1.55 - next() * 0.3, { color: vary(next, TONE.linenDark, 0.15), id: mesh.freshId() }, { folds: 2, deep: 0.03, next, rows: 1 });
  }
}

export function upstairs(site: Site): void {
  corridor(site);
  loft(site);
}
