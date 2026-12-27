import { CURTAIN, DEG, DOCK, round, RUNWAY, SHELL, STAGE, TERRACE, WALK, Y } from "../../../src/levels/places/midnight-plan";
import { around, at, boards, checks, cord, cutout, fine, frameAt, keel, L, light, lit, type Look, orb, placed, rail, type Site, T, tint, type Vec3 } from "./midnight-kit";
import { playBill, spareParts } from "./midnight-bills";
import { dressHouse } from "./midnight-cuckoo";
import { lampStand, waves } from "./midnight-toys";
import { drape, swag } from "./opera-kit";
import { cog, disc, hoop, numerals, planeOf } from "./stairwell-kit";

/** The toy theatre he wakes in, and the walk under the pendulums that begins behind its curtain. */

const { sin, cos, PI } = Math;

/** Where puppets hang in the wings and over the stage: `kind` is their dress, `turn` where they look at first. They are drawn by `midnight-play.ts`. */
interface Hangs {
  x: number;
  y: number;
  z: number;
  turn: number;
  kind: number;
}
/** At his benefit the same thirteen hang in two rows before the back wall, and look on. */
export const AUDIENCE: readonly Hangs[] = Array.from({ length: 13 }, (_, i) => ({ x: i < 7 ? 5 + i * 3 : 6.5 + (i - 7) * 3, y: i < 7 ? 5 : 7, z: i < 7 ? -136.4 : -136.7, turn: 0, kind: i }));
export const HANGING: readonly Hangs[] = [
  ...[38.6, 36, 33.4, 30.8, 28.2].map((x, i) => ({ x, y: 2.75 + (i % 2) * 0.3, z: -134.2 + (i % 2) * 0.35, turn: 0.2 * (i - 2), kind: i })),
  ...[37, 34.2, 31.4, 28.8].map((x, i) => ({ x, y: 2.95 + (i % 2) * 0.35, z: -125.7 - (i % 2) * 0.3, turn: PI + 0.2 * (i - 1), kind: i + 2 })),
  { x: 24.6, y: 5.2, z: -134.6, turn: 0.4, kind: 1 }, { x: 18.4, y: 6, z: -135.4, turn: -0.2, kind: 3 }, { x: 9.6, y: 5.5, z: -135.2, turn: 0.1, kind: 0 }, { x: 3.6, y: 5, z: -127, turn: 1.5, kind: 4 },
];
export const LAMPS_AT: readonly Vec3[] = [[24, 7.42, -120.5], [-7.4, 6.35, -40]];

export function buildTheatre(site: Site): void {
  const { mesh: m, next } = site;
  // The wings: dark boards, a red runner, brick-red flats and shelves of parts.
  boards(site, DOCK, Y.stage, [T.umber, tint(T.amberwood, 0.8), T.umber], { along: "x", each: 0.9 });
  keel(m, DOCK, 0, T.pitch, L.bronze);
  m.box(31.5, 0.004, -129.6, 10, 0.02, 1.9, L.wine);
  for (const s of [-1, 1]) m.box(31.5, 0.01, -129.6 + s * 0.98, 10, 0.02, 0.1, L.brass);
  boards(site, STAGE, Y.stage, [T.honey, T.amberwood, tint(T.honey, 0.86)], { along: "z", each: 1.02 });
  keel(m, STAGE, 0, T.umber, L.gilt, 1.3);
  // Marks of chalk and tape on the boards: a ring in the middle, crosses where somebody is to stand.
  for (let i = 0; i < 32; i++) m.turnedBox(STAGE.x + sin((i * PI) / 16) * 5.4, 0.003, STAGE.z + cos((i * PI) / 16) * 5.4, 1, 0.01, 0.09, (i * PI) / 16, fine(T.cream));
  for (const [x, z] of [[6, -125], [12, -134], [4.6, -132], [9, -122]] as const) for (const a of [0.78, -0.78]) m.turnedBox(x, 0.005, z, 0.7, 0.012, 0.12, a, fine(T.candy));
  // Trapdoors with rings, closed.
  for (const [x, z] of [[20.5, -132.5], [8.4, -124.6]] as const) {
    m.box(x, 0.004, z, 2, 0.02, 2, T.pitch);
    m.box(x, 0.012, z, 1.86, 0.02, 1.86, tint(T.honey, 0.7));
    for (const s of [-1, 1]) m.box(x + s * 0.8, 0.03, z, 0.12, 0.03, 0.5, L.iron);
    m.box(x, 0.03, z + 0.6, 0.4, 0.04, 0.08, L.brass);
  }

  // The shell: canvas on wooden frames, seen from behind as well; the stage side is painted with a night sky.
  for (const [i, wall] of SHELL.entries()) {
    if (wall.tag !== "house") continue;
    const long = wall.hw * 2;
    const stage = i > 4 && i < 8;
    for (const side of [0, PI]) {
      const f = frameAt(m, wall.x + sin((wall.turn ?? 0) + side) * 0.3, 0, wall.z + cos((wall.turn ?? 0) + side) * 0.3, (wall.turn ?? 0) + side);
      const inside = (STAGE.x - wall.x) * sin((wall.turn ?? 0) + side) + (STAGE.z - wall.z) * cos((wall.turn ?? 0) + side) > 0;
      const cloth = i < 3 ? [tint(L.wine, 0.9), tint(L.plum, 0.9)] : inside && stage ? [T.paperNight, tint(T.paperNight, 1.3)] : [tint(L.crimson, 0.8), L.wine];
      const n = Math.max(1, Math.round(long / 2.6));
      const stripes = [{ ...tint(L.wine, 0.95), id: m.freshId() }, { ...tint(L.plum, 1.15), id: m.freshId() }];
      if (inside && i < 3) f.box(0, 1.18, 0.05, long, 0.1, 0.14, L.brass, { bevel: 0.03 });
      for (let k = 0; k < n; k++) {
        const x = -long / 2 + ((k + 0.5) * long) / n;
        f.box(x, 0, -0.14, long / n, wall.high, 0.28, cloth[k % 2]!, { skip: "0" });
        f.box(x - long / n / 2, 0, 0.05, 0.2, wall.high, 0.14, T.umber, { bevel: 0.03 });
        if (inside && i < 3) {
          // Behind the stage it is striped canvas over a dado of boards.
          const each = long / n / 6;
          for (let q = 0; q < 6; q++) f.sheet([[x + (q - 3) * each, 1.2, 0.012], [x + (q - 2) * each, 1.2, 0.012], [x + (q - 2) * each, wall.high - 0.3, 0.012], [x + (q - 3) * each, wall.high - 0.3, 0.012]], [0, 0, 1], stripes[q % 2]!);
          for (let q = 0; q < 4; q++) f.box(x + ((q - 1.5) * long) / n / 4, 0.3, 0.02, long / n / 4 - 0.03, 0.9, 0.05, tint(T.umber, [1, 1.25, 0.86, 1.12][(q + k) % 4]!));
        } else if (!inside || !stage || i === 5) f.bar([x - long / n / 2, 0.8, 0.06], [x + long / n / 2, wall.high * 0.55, 0.06], 0.06, T.umber, 4);
      }
      f.box(0, 0, 0.07, long, 0.36, 0.18, T.pitch, { bevel: 0.04 });
      f.box(0, wall.high - 0.3, 0.08, long, 0.34, 0.24, L.brass, { bevel: 0.05 });
      if (inside && stage) for (let k = 0; k < long * 0.9; k++) {
        const [x, y] = [(next() - 0.5) * (long - 1), 3 + next() * (wall.high - 4)];
        f.box(x, y, 0.03, 0.14, 0.14, 0.03, { ...fine(T.paper), glow: 0.5 }, { tilt: 0.78 });
      }
      if (inside && i < 3) for (let k = 0; k < Math.floor(long / 2.6); k++) {
        // Pegs with spare parts, and play bills between them.
        const x = -long / 2 + 1.5 + k * 2.6;
        if (k % 2) spareParts(m, f, x, 3.1, (k >> 1) + i);
        else {
          playBill(m, f, x, 1.66, ((k >> 1) * 2 + i * 2 + ((k >> 1) > 2 ? 1 : 0)) % 5);
          // A shaded lamp over every bill.
          f.bar([x, 3.42, 0], [x, 3.5, 0.34], 0.025, L.brass, 5);
          m.lathe(...f.at(x, 3.3, 0.36), [[0.17, 0], [0.15, 0.05], [0.05, 0.2], [0, 0.21]], fine(T.mint), 9);
          orb(m, ...f.at(x, 3.32, 0.36), 0.06, L.lamp, 6);
        }
      }
    }
  }

  // Paper waves in three rows and a card moon: the scenery of the piece that is on.
  for (const [i, z] of [-136.6, -135.9, -135.2].entries()) placed(m, at(STAGE.x - 1, 0, z), (p) => waves(p, 9.4 - i * 0.7, [T.paperNight, tint(T.paperBlue, 0.75), T.paperBlue][i]!, i));
  cutout(m, 8.6, 6.8, -136.4, 0, "moon", 1.5, { ...fine(T.paper), glow: 0.6 });
  for (const [x, y, k] of [[14.6, 7.6, 1.2], [21.4, 6.4, 0.95]] as const) cutout(m, x, y, -136.2, 0, "cloud", k, T.sugar);
  placed(m, at(17.4, 0.55, -135.6, 0.06), (p) => {
    // A toy ship on the waves.
    p.box(0, 0.3, 0, 3, 0.7, 0.16, T.umber, "");
    p.box(0, 0.98, 0, 3.4, 0.12, 0.2, L.gilt, "");
    p.box(0.1, 1.1, 0, 0.1, 2.9, 0.1, T.limewood, "");
    for (const [x, y, w] of [[0.7, 1.5, 1], [-0.6, 1.6, 0.8]] as const) p.twoSided([x - w / 2, y, 0.04], [x + w / 2, y, 0.04], [x * 0.3 + w * 0.12, y + 2, 0.04], [x * 0.3 - w * 0.12, y + 2, 0.04], T.cream);
  });

  // The proscenium: twisted columns, a bow with a clock without hands in it, swags, footlights in shells.
  const front = CURTAIN.z;
  for (const s of [-1, 1]) {
    const x = CURTAIN.x + s * (CURTAIN.hw + 0.55);
    for (const z of [front - 0.9, front + 0.95]) {
      m.lathe(x, 0, z, [[0.7, 0], [0.7, 0.5], [0.56, 0.6], [0.56, 0.8], [0.4, 0.95]], fine(T.cream), 12);
      m.lathe(x, 0.95, z, [[0.36, 0], [0.4, 2], [0.36, 6.1]], fine(L.crimson), 12);
      m.wire(Array.from({ length: 34 }, (_, i): Vec3 => [x + sin(i * 0.55 * s) * 0.4, 1 + i * 0.182, z + cos(i * 0.55 * s) * 0.4]), 0.075, L.gilt, 5);
      m.lathe(x, 7.05, z, [[0.38, 0], [0.5, 0.1], [0.42, 0.22], [0.66, 0.62], [0.74, 0.66], [0.74, 0.86], [0, 0.86]], L.gilt, 12);
    }
    drape(m, [x - s * 0.2, front + 0.55], [x - s * 1.7, front + 0.55], 0.1, 7.9, 4);
  }
  for (const side of [0, PI]) {
    const f = frameAt(m, CURTAIN.x, 7.9, front, side);
    f.box(0, 0, 0.7, CURTAIN.hw * 2 + 3.4, 0.7, 0.6, T.umber, { bevel: 0.08 });
    f.box(0, 0.7, 0.75, CURTAIN.hw * 2 + 3.8, 0.24, 0.8, L.gilt, { bevel: 0.05 });
    for (let i = 0; i < 9; i++) {
      const [a, b] = [(i / 9) * PI, ((i + 1) / 9) * PI];
      const p = (t: number, r: number): Vec3 => [-cos(t) * r * 1.5, 0.94 + sin(t) * r, 0.7];
      f.sheet([p(a, 0), p(a, 3), p(b, 3), p(b, 0)], [0, 0, 1], i % 2 ? L.crimson : L.wine);
      f.bar(p(a, 3), p(b, 3), 0.16, L.gilt, 6);
    }
    const [cx, cy, cz] = f.at(0, 2.35, 0.85);
    const plane = planeOf([cx, cy, cz], f.way(1, 0, 0), [0, 1, 0]);
    const flat = { ...plane, n: f.way(0, 0, 1) };
    disc(m, flat, 0, 1.15, 0, T.cream, 22);
    hoop(m, flat, 1.12, 1.38, -0.05, 0.14, L.gilt, 22, { bevel: 0.05 });
    numerals(m, flat, 0.9, 0.24, 0.02, fine(L.ink));
    for (const s of [-1, 1]) f.box(s * 6.4, 0.94, 0.7, 0.5, 1.2, 0.5, L.gilt, { bevel: 0.1 });
  }
  for (const s of [-1, 1]) for (const z of [front - 1.3, front + 1.35]) swag(m, [CURTAIN.x + s * 5.2, 7.9, z], [CURTAIN.x, 7.9, z], 0.75, 0.5, [0, 0, Math.sign(z - front)]);
  for (let i = -4; i <= 4; i++) {
    const x = CURTAIN.x + i * 1.12;
    m.lathe(x, 0, front - 0.65, [[0.2, 0], [0.24, 0.16], [0.1, 0.3]], L.brass, 7);
    if (Math.abs(i) > 1) orb(m, x, 0.24, front - 0.72, 0.1, L.lamp, 6);
  }
  // Its side to the world: boxes with a painted front and flower garlands.
  for (const s of [-1, 1]) {
    const f = frameAt(m, CURTAIN.x + s * 9.2, 0, -118.4, 0);
    for (const y of [2.4, 6]) {
      f.box(0, y, 0.2, 4.4, 1.3, 0.6, L.crimson, { bevel: 0.08 });
      f.box(0, y + 1.3, 0.26, 4.8, 0.16, 0.8, L.gilt, { bevel: 0.04 });
      f.box(0, y + 1.5, -0.02, 3.6, 1.7, 0.1, L.ink);
      for (let i = -2; i <= 2; i++) f.box(i * 0.8, y + 0.35, 0.52, 0.5, 0.6, 0.05, i % 2 ? L.gilt : T.paper, { tilt: 0.785 });
    }
  }

  // Flies: battens over the stage with cloths rolled up, coloured lamps, and the bridge the limelight stands on.
  for (const [i, z] of [-133, -128.5, -124].entries()) {
    m.bar([2, 9.6 - i * 0.2, z], [26, 9.6 - i * 0.2, z], 0.09, L.iron, 6);
    m.bar([4, 9.2 - i * 0.2, z], [24, 9.2 - i * 0.2, z], 0.3, [T.paperBlue, T.candy, T.mint][i]!, 8);
    for (let k = 0; k < 5; k++) {
      const x = 5 + k * 4.4;
      m.lathe(x, 8.3 - i * 0.2, z, [[0.24, 0], [0.24, 0.3], [0.12, 0.44], [0.05, 0.6]], L.iron, 8);
      orb(m, x, 8.28 - i * 0.2, z, 0.17, k % 2 ? L.call : L.lamp, 7);
    }
  }
  m.box(24, 7.18, -120.6, 3.6, 0.2, 2.6, T.umber, "");
  for (const x of [22.4, 25.6]) m.box(x, 0, -119.5, 0.24, 7.2, 0.24, T.umber);
  placed(m, at(...LAMPS_AT[0]!, 0.3), lampStand);

  // Hampers, a ladder, sandbags: where things are put that nobody needs tonight.
  for (const [x, z, turn, k] of [[39, -127.6, 0.2, 1], [38.8, -133.8, -0.15, 1.15], [24.8, -122.6, 0.6, 0.9], [3.2, -121.4, 0.3, 1.1]] as const) {
    const f = frameAt(m, x, 0, z, turn);
    f.box(0, 0, 0, 1.5 * k, 0.8 * k, 0.95 * k, T.honey, { bevel: 0.05 });
    f.box(0, 0.8 * k, 0, 1.6 * k, 0.16, 1.02 * k, T.amberwood, { bevel: 0.05 });
    for (const s of [-0.45, 0.45]) f.box(s * k, 0.02, 0, 0.12, 0.95 * k, 1.06 * k, T.leather);
  }
  for (const s of [-0.35, 0.35]) m.bar([2.2 + s, 0, -133], [2.0 + s, 8.4, -136.8], 0.06, T.limewood, 6);
  for (let i = 1; i < 13; i++) m.bar([1.9, i * 0.64, -133 - i * 0.29], [2.55, i * 0.64, -133 - i * 0.29], 0.04, T.limewood, 5);

  light(site, 37, 2.8, -130, "#ffb37c", 1.1, 8);
  light(site, 30.5, 3.2, -130, "#ff9a76", 1.1, 8);
  for (const [x, z, color] of [[21, -131, "#ffc48c"], [14, -127, "#ffd9a4"], [7, -131, "#c9b2ff"], [6.5, -123.5, "#ffc48c"], [21.5, -123, "#ff9f94"]] as const) light(site, x, 4.4, z, color, 1.35, 11);
  light(site, 14, 2, -119.6, "#ffcf8e", 1.2, 8);
  for (const [x, z] of [[1.8, -137.1], [26.2, -137.1], [1.8, -119], [26.2, -119], [40.4, -135], [40.4, -125]] as const) cord(m, x, x > 30 ? 7.5 : 11, z, [0, 0], 40);
}

export function buildWalk(site: Site): void {
  const { mesh: m } = site;
  // The runway: the brass case of a tape measure lies at its foot, and the walk is the tape, drawn out over the night.
  boards(site, RUNWAY, 0, [T.honey, T.amberwood], { along: "x", each: 1 });
  keel(m, RUNWAY, 0, T.umber, L.gilt);
  for (const s of [-1, 1]) {
    rail(m, [[RUNWAY.x + s * 3.4, 0, -118.6], [RUNWAY.x + s * 3.4, 0, -111.4]], { body: L.crimson });
    m.lathe(RUNWAY.x + s * 4.85, -1.2, -112, [[0.4, 0], [0.4, 0.5]], L.brass, 6);
    for (const out of [1, -1]) {
      const plane = { o: [RUNWAY.x + s * 4.85 + out * 0.35, 1.5, -112] as Vec3, u: [0, 0, -out] as Vec3, v: [0, 1, 0] as Vec3, n: [out, 0, 0] as Vec3 };
      hoop(m, plane, 1.7, 2.1, -0.36, 0.1, L.brass, 26, { bevel: 0.08 });
      hoop(m, plane, 1.5, 1.72, 0, 0.14, L.gilt, 26);
      disc(m, plane, 0, 1.52, 0.02, T.tapeRed, 24);
      hoop(m, plane, 0.9, 1, 0.02, 0.06, T.cream, 22);
      hoop(m, plane, 0, 0.36, 0.02, 0.26, L.gilt, 14, { bevel: 0.05 });
    }
  }
  // The tape itself: inches, half inches and quarters along its outer edge, every foot a red band.
  const { r0, r1 } = WALK;
  const parts = 72;
  const ids = [m.freshId(), m.freshId(), m.freshId()];
  const high = (deg: number): number => Y.bench * (1 - deg / 90);
  const p = (r: number, deg: number, up = 0): Vec3 => {
    const { x, z } = round(WALK, r, deg);
    return [x, high(Math.min(90, deg)) + up, z];
  };
  for (let i = 0; i < parts; i++) {
    const [a, b] = [(i / parts) * 90, ((i + 1) / parts) * 90];
    const foot = i % 12 === 6;
    const look: Look = { ...lit(foot ? T.tapeRed : T.tape, 0.94 + (i % 3) * 0.05), id: ids[foot ? 2 : i % 2]! };
    m.quad(p(r1, a), p(r1, b), p(r0, b), p(r0, a), look, [0, 1, 0]);
    m.quad(p(r0, a, -0.22), p(r0, b, -0.22), p(r1, b, -0.22), p(r1, a, -0.22), T.under, [0, -1, 0]);
    for (const [r, s] of [[r0, -1], [r1, 1]] as const) {
      const n: Vec3 = [sin(((a + b) / 2) * DEG) * s, 0, cos(((a + b) / 2) * DEG) * s];
      const [q0, q1, q2, q3] = [p(r, a, -0.22), p(r, b, -0.22), p(r, b), p(r, a)];
      if (s > 0) m.quad(q1, q0, q3, q2, L.brass, n);
      else m.quad(q0, q1, q2, q3, L.brass, n);
    }
    const long = i % 6 === 0 ? 1.9 : i % 3 === 0 ? 1.25 : 0.7;
    const mark = (r: number, w: number): void => {
      const mid = round(WALK, r, a);
      m.turnedBox(mid.x, high(a) + 0.006, mid.z, i % 6 === 0 ? 0.13 : 0.07, 0.01, w, a * DEG, fine(T.tapeInk));
    };
    mark(r1 - 0.25 - long / 2, long);
    mark(r0 + 0.25 + long * 0.3, long * 0.6);
  }
  // Numbers of a foot, big, for whoever is as large as the tape was made for: strokes like the segments of a digit.
  for (let n = 0; n < 5; n++) {
    const deg = 9 + n * 18;
    const mid = round(WALK, 25.1, deg);
    const plane = { o: [mid.x, high(deg) + 0.012, mid.z] as Vec3, u: [cos(deg * DEG), 0, -sin(deg * DEG)] as Vec3, v: [-sin(deg * DEG), 0, -cos(deg * DEG)] as Vec3, n: [0, 1, 0] as Vec3 };
    const f = frameAt(m, ...plane.o, (deg + 90) * DEG);
    const SEG: readonly string[] = ["bc", "abged", "abgcd", "fgbc", "afgcd"];
    const lines: Record<string, readonly [number, number, number, number]> = { a: [-0.4, 0.8, 0.4, 0.8], b: [0.4, 0, 0.4, 0.8], c: [0.4, -0.8, 0.4, 0], d: [-0.4, -0.8, 0.4, -0.8], e: [-0.4, -0.8, -0.4, 0], f: [-0.4, 0, -0.4, 0.8], g: [-0.4, 0, 0.4, 0] };
    for (const seg of SEG[4 - n]!) {
      const [x0, y0, x1, y1] = lines[seg]!;
      f.box(-(x0 + x1) / 2, 0, (y0 + y1) / 2, Math.abs(x1 - x0) + 0.2, 0.01, Math.abs(y1 - y0) + 0.2, fine(T.tapeInk));
    }
  }
  const curve = (r: number): Vec3[] => Array.from({ length: 19 }, (_, i) => p(r, 87 - i * 4.7));
  rail(m, curve(r0 + 0.16), { each: 1.6, body: L.navy });
  rail(m, curve(r1 - 0.16), { each: 1.6, body: L.navy });
  for (const deg of [80, 58, 38, 18]) for (const r of [r0 - 0.1, r1 + 0.1]) cord(m, ...p(r, deg), [0, 0], 42);
  // Lamps on the inner side, between the pendulums, and wheels that hang beside the walk.
  for (const deg of [78, 58, 38, 14]) {
    const [x, y, z] = p(r0 - 0.5, deg);
    m.lathe(x, y - 1, z, [[0.2, 0], [0.1, 0.3], [0.08, 3.6], [0.16, 3.7]], L.iron, 8);
    orb(m, x, y + 3, z, 0.3, L.lamp, 9);
    around(6, (a) => m.bar([x + sin(a) * 0.36, y + 2.66, z + cos(a) * 0.36], [x + sin(a) * 0.12, y + 3.4, z + cos(a) * 0.12], 0.025, L.brass, 3));
    light(site, x, y + 3, z, "#ffd08e", 1.25, 11);
  }
  for (const [x, y, z, r, turn, teeth] of [[19.5, 4.5, -94, 4.6, 0.75, 26], [23.4, -0.5, -99, 2.8, 0.75, 16], [-4, -2.5, -104, 5.4, 0.8, 30], [2.6, 3.4, -100.4, 2.6, 0.8, 15]] as const) {
    const [s, c] = [sin(turn), cos(turn)];
    cog(m, { o: [x, y, z], u: [c, 0, -s], v: [0, 1, 0], n: [s, 0, c] }, { teeth, r, tall: 0.7, rim: r * 0.72, thick: 0.5, spokes: 6, hub: r * 0.2, tone: r > 4 ? L.bronze.color : L.brass.color });
    cog(m, { o: [x - s * 0.5, y, z - c * 0.5], u: [-c, 0, s], v: [0, 1, 0], n: [-s, 0, -c] }, { teeth, r, tall: 0.7, rim: r * 0.72, thick: 0.02, spokes: 6, hub: r * 0.2, tone: L.bronze.color });
    m.bar([x, y + r, z], [x, y + 36, z], 0.05, T.string, 4);
  }

  // The terrace: a chequered board with a gilt border, between two cuckoo houses.
  checks(m, TERRACE, Y.bench, [T.mint, T.cream], 1.68);
  keel(m, TERRACE, Y.bench, T.umber, L.gilt, 1.1);
  for (const s of [-1, 1]) m.box(TERRACE.x, Y.bench + 0.004, TERRACE.z + s * (TERRACE.hd - 0.16), TERRACE.hw * 2, 0.02, 0.3, L.gilt);
  rail(m, [[-9.4, 3, -92.7], [-14.4, 3, -92.7]], { body: L.crimson });
  rail(m, [[-19.8, 3, -92.7], [-25.4, 3, -92.7]], { body: L.crimson });
  rail(m, [[-12.6, 3, -81.3], [-18.2, 3, -81.3]], { body: L.crimson });
  rail(m, [[-23.6, 3, -81.3], [-25.4, 3, -81.3]], { body: L.crimson });
  for (const { x, z, turn } of HOUSES) placed(m, at(x, Y.bench, z, turn), cuckooHouse);
  for (const [x, z] of [[-10, -82], [-24.8, -92], [-24.8, -82]] as const) {
    m.lathe(x, 3, z, [[0.26, 0], [0.2, 0.2], [0.09, 0.4], [0.08, 3], [0.2, 3.1]], L.iron, 9);
    orb(m, x, 6.4, z, 0.32, L.lamp, 9);
    light(site, x, 6.2, z, "#ffd092", 1.25, 10);
    cord(m, x, 6.7, z);
  }
  light(site, -17.5, 6, -87, "#bfe0d0", 0.9, 9);
}

/** Two clock houses whose doors open when a cuckoo flies: `turn` is where they look. The doors are 5.05 m up. */
export const HOUSES = [{ x: -21, z: -80.2, turn: PI }, { x: -17, z: -93.9, turn: 0 }] as const;
export const DOOR = { y: 5.05, z: 1.02, half: 0.84 } as const;
/** From sizes agreed with nobody: its flat views were refused, see `docs/arena/levels/MIDNIGHT.md`. */
function cuckooHouse(m: Site["mesh"]): void {
  const f = frameAt(m, 0, 0, 0, 0);
  const wood = T.pitch;
  // A foot of roots, the case, a dial, and above it the doorway.
  f.box(0, -3, 0, 2.5, 3.4, 1.6, tint(wood, 0.8), { bevel: 0.08 });
  f.box(0, 0.4, 0, 3.5, 6.9, 1.9, wood, { bevel: 0.1 });
  for (const s of [-1, 1]) {
    f.box(s * 1.72, 0.2, 0.1, 0.34, 7.2, 2, T.umber, { bevel: 0.07 });
    f.box(s * 1.1, 0.8, 0.98, 0.8, 1.3, 0.06, tint(T.candy, 0.8), { bevel: 0.03 });
  }
  const face = { o: [0, 3.45, 1] as Vec3, u: [1, 0, 0] as Vec3, v: [0, 1, 0] as Vec3, n: [0, 0, 1] as Vec3 };
  disc(m, face, 0, 1.12, 0.03, T.cream, 24);
  hoop(m, face, 1.08, 1.36, 0, 0.16, L.brass, 24, { bevel: 0.05 });
  numerals(m, face, 0.86, 0.24, 0.05, fine(L.ink));
  f.bar([0, 3.45, 1.1], [-0.36, 4.05, 1.1], 0.045, L.ink, 4);
  f.bar([0, 3.45, 1.12], [0.12, 2.5, 1.12], 0.035, L.ink, 4);
  f.box(0, DOOR.y, 0.94, DOOR.half * 2, 1.75, 0.06, L.ink);
  f.box(0, DOOR.y - 0.16, 1.1, 2.3, 0.14, 0.7, T.amberwood, { bevel: 0.03 });
  for (const s of [-1, 1]) f.box(s * 0.94, DOOR.y, 1, 0.16, 1.8, 0.14, L.gilt, { bevel: 0.03 });
  f.box(0, DOOR.y + 1.75, 1, 2.1, 0.16, 0.16, L.gilt, { bevel: 0.03 });
  // The roof, crooked, with shingles and leaves along its gable.
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const [x, y] = [s * (2.65 - i * 0.46), 6.55 + i * 0.56];
      f.box(x, y, 0.05, 0.68, 0.16, 3 - (i % 2) * 0.12, tint(i % 2 ? T.umber : wood, 1.1), { tilt: -s * 0.88, bevel: 0.03 });
    }
    for (let i = 0; i < 7; i++) {
      const [x, y] = [s * (2.6 - i * 0.4), 6.7 + i * 0.49];
      f.sheet([[x - 0.3, y - 0.16, 1.62], [x + 0.02, y - 0.36, 1.66], [x + 0.3, y + 0.1, 1.62], [x, y + 0.24, 1.7]], [0, 0, 1], fine(i % 2 ? L.moss : tint(L.moss, 1.4)));
    }
  }
  f.sheet([[-1.75, 7.2, 0.96], [1.75, 7.2, 0.96], [0.1, 9.5, 0.96], [-0.1, 9.5, 0.96]], [0, 0, 1], T.umber);
  f.sheet([[1.75, 7.2, -0.96], [-1.75, 7.2, -0.96], [-0.1, 9.5, -0.96], [0.1, 9.5, -0.96]], [0, 0, -1], T.umber);
  orb(m, 0, 10, 0.4, 0.3, L.gilt, 8);
  // A stag's head in carving would be too much: two crossed keys do. Chains with cones hang beside the foot.
  for (const s of [-1, 1]) {
    f.bar([s * -0.7, 7.35, 1.05], [s * 0.6, 8.3, 1.05], 0.07, L.gilt, 6);
    f.bar([s * 0.5, 0.35, 1.25], [s * 0.5, -3.2 - s * 0.9, 1.25], 0.035, L.brass, 4);
    m.lathe(s * 0.5, -4.4 - s * 0.9, 1.25, [[0, 0], [0.2, 0.2], [0.27, 0.6], [0.2, 1], [0.05, 1.24]], fine(L.bronze), 8);
  }
  dressHouse(m);
}
