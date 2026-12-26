import { BENCH, GALLERY, JACKS, REELS, SHELL, STEPS, Y } from "../../../src/levels/places/midnight-plan";
import { around, at, boards, cord, cutout, fine, frameAt, keel, L, light, type Look, orb, paperLamp, placed, rail, type Site, T, tint, type Vec3 } from "./midnight-kit";
import { jackbox, puppet, puppetHead } from "./midnight-toys";
import { cog } from "./stairwell-kit";

/** The toymaker's bench, on which he is as small as a toy, and the gallery of paper behind it. */

const { sin, cos, PI } = Math;

/** A reel of thread as tall as he is. */
function reel(m: Site["mesh"], x: number, y: number, z: number, r: number, high: number, thread: Look): void {
  const wood = fine(T.limewood);
  for (const h of [0, high - 0.24]) m.lathe(x, y + h, z, [[r * 0.8, 0], [r, 0.06], [r, 0.18], [r * 0.8, 0.24], [0, 0.24]], wood, 18);
  const n = Math.round((high - 0.5) / 0.13);
  for (let i = 0; i < n; i++) m.lathe(x, y + 0.24 + i * 0.13, z, [[r * 0.72, 0], [r * 0.78, 0.065], [r * 0.72, 0.13]], tint(fine(thread), 0.85 + (i % 3) * 0.13), 16);
  m.lathe(x, y + high + 0.004, z, [[r * 0.3, 0], [0, 0.004]], L.ink, 10);
}

export function buildBench(site: Site): void {
  const { mesh: m, next } = site;
  const y = Y.bench;
  // Planks as wide as a road, their grain, their knots, and what was spilt on them.
  boards(site, BENCH, y, [T.honey, tint(T.honey, 1.18), T.amberwood], { along: "z", each: 2.6, thick: 0.6 });
  keel(m, BENCH, y, T.umber, L.bronze, 1.8);
  for (let i = 0; i < 26; i++) {
    const [x, z] = [BENCH.x + (next() - 0.5) * 19, BENCH.z + (next() - 0.5) * 24];
    m.box(x, y + 0.003, z, 0.05 + next() * 0.05, 0.006, 1 + next() * 3, fine(T.umber));
  }
  for (const [x, z, r, look] of [[-37.5, -88.6, 1.1, T.paperBlue], [-35.6, -90.2, 0.6, T.paperBlue], [-32.6, -70.4, 0.9, T.candy], [-43.8, -80.2, 0.7, T.mint]] as const) m.lathe(x, y + 0.004, z, [[r, 0], [r * 0.9, 0.02], [0, 0.03]], fine(look), 11);
  // The legs of the bench go down into the night.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) m.lathe(BENCH.x + sx * 8.8, y - 26, BENCH.z + sz * 11.4, [[0.9, 0], [1.1, 14], [0.8, 20], [1.25, 22.4], [1.25, 24.6]], fine(T.umber), 10);

  // Shelves on three sides, full of what is not finished.
  for (const wall of SHELL) {
    if (wall.tag !== "shelf") continue;
    const turn = wall.turn ?? 0;
    const side = (BENCH.x - wall.x) * sin(turn) + (BENCH.z - wall.z) * cos(turn) > 0 ? 0 : PI;
    const long = wall.hw * 2;
    const back = frameAt(m, wall.x, y, wall.z, turn + side + PI);
    back.box(0, 0, 0.16, long, 6.6, 0.22, T.umber);
    for (let i = 0; i < long / 3; i++) back.box(-long / 2 + 1.5 + i * 3, 0, 0.3, 0.3, 6.6, 0.16, T.pitch);
    const f = frameAt(m, wall.x, y, wall.z, turn + side);
    f.box(0, 0, -0.02, long, 6.6, 0.18, tint(T.umber, 0.85));
    const n = Math.round(long / 3.4);
    const wide = long / n;
    for (let i = 0; i <= n; i++) f.box(-long / 2 + i * wide, 0, 0.36, 0.24, 6.7, 0.66, T.amberwood, { bevel: 0.05 });
    for (const [row, h] of [1.9, 3.9, 6.5].entries()) {
      f.box(0, h, 0.36, long, 0.2, 0.7, T.amberwood, { bevel: 0.05 });
      if (row === 2) continue;
      for (let i = 0; i < n; i++) {
        const x = -long / 2 + (i + 0.5) * wide;
        const what = Math.floor(next() * 6);
        const [px, py, pz] = f.at(x, h + 0.2, 0.4);
        const pick = [T.candy, T.mint, T.paperBlue, T.tape, T.berry, T.leather];
        if (what === 0) for (let k = 0; k < 6; k++) f.box(x - 1.1 + k * 0.4, h + 0.2, 0.34, 0.32, 1.1 + next() * 0.45, 0.5, pick[Math.floor(next() * 6)]!, { bevel: 0.03, tilt: k === 5 ? 0.14 : 0 });
        else if (what === 1) for (let k = 0; k < 3; k++) placed(m, at(...f.at(x - 0.85 + k * 0.85, h + 0.22, 0.36), turn + side + (next() - 0.5) * 0.9, 1.9), (p) => puppetHead(p, i * 3 + k + row));
        else if (what === 2) for (let k = 0; k < 3; k++) {
          f.box(x - 0.8 + k * 0.78, h + 0.2, 0.34, 0.66, 0.66, 0.6, pick[(i + k) % 6]!, { bevel: 0.05 });
          if (k < 2) f.box(x - 0.42 + k * 0.78, h + 0.86, 0.34, 0.62, 0.6, 0.56, pick[(i + k + 3) % 6]!, { bevel: 0.05, tilt: 0.05 });
        } else if (what === 3) {
          m.lathe(px, py, pz, [[0.44, 0], [0.5, 0.1], [0.5, 0.85], [0.34, 1.05], [0.36, 1.22], [0.3, 1.3], [0, 1.3]], { ...fine(T.mint), glow: 0.16 }, 11);
          for (let k = 0; k < 5; k++) orb(m, px + (next() - 0.5) * 0.4, py + 1.4 + next() * 0.12, pz + (next() - 0.5) * 0.4, 0.13, pick[k]!, 6);
        } else if (what === 4) placed(m, at(...f.at(x, h + 1.55, 0.42), turn + side), (p) => {
          p.box(0, -1.35, 0, 1.6, 1.35, 0.4, T.paper, "");
          p.box(0, -0.02, 0, 1.75, 0.2, 0.5, T.candy, "");
          for (const s of [-0.4, 0.4]) p.box(s, -0.85, 0.21, 0.36, 0.5, 0.04, L.lamp, "");
          p.box(0, -1.35, 0.21, 0.34, 0.6, 0.04, T.umber, "");
        });
        else for (const k of [-0.7, 0.5]) reel(m, ...f.at(x + k, h + 0.2, 0.36), 0.34, 0.9, pick[(i + row) % 6]!);
      }
    }
    // Tools on hooks under the lowest shelf.
    for (let i = 0; i < n; i++) {
      const x = -long / 2 + (i + 0.5) * wide;
      if (i % 3 === 0) {
        f.box(x, 0.55, 0.16, 0.16, 1.3, 0.12, L.steel);
        f.box(x, 1.4, 0.16, 0.9, 0.34, 0.24, L.steel, { bevel: 0.05 });
      } else if (i % 3 === 1) {
        f.sheet([[x - 0.9, 1.5, 0.14], [x - 0.7, 0.7, 0.14], [x + 0.6, 1.0, 0.14], [x + 0.6, 1.5, 0.14]], [0, 0, 1], L.silver);
        f.box(x + 0.85, 0.95, 0.16, 0.5, 0.6, 0.14, T.leather, { bevel: 0.05 });
      } else for (const k of [-0.5, 0, 0.5]) {
        f.bar([x + k, 0.3, 0.2], [x + k, 1.2, 0.2], 0.06, [T.candy, T.paperBlue, T.mint][Math.round(k * 2 + 1)]!, 6);
        f.bar([x + k, 1.2, 0.2], [x + k, 1.7, 0.2], 0.03, L.steel, 5);
      }
    }
  }

  // The desk lamp: the landmark of this room, as high as a tower.
  const [lx, lz] = [-44.4, -68.6];
  m.lathe(lx, y, lz, [[1.5, 0], [1.5, 0.24], [1.1, 0.5], [0.3, 0.66]], fine(L.teal), 18);
  const [elbow, head]: Vec3[] = [[lx + 0.2, y + 10.4, lz - 1], [-38.4, y + 13.2, -76.4]];
  for (const s of [-0.24, 0.24]) {
    m.bar([lx + s, y + 0.5, lz], [elbow![0] + s, elbow![1], elbow![2]], 0.11, L.brass, 6);
    m.bar([elbow![0], elbow![1] + s, elbow![2]], [head![0], head![1] + s, head![2]], 0.11, L.brass, 6);
  }
  orb(m, ...elbow!, 0.5, L.teal, 10);
  m.lathe(head![0], head![1] - 2.2, head![2], [[2.9, 0], [2.8, 0.16], [1.7, 1.4], [0.7, 2.2], [0.5, 2.7], [0, 2.8]], fine(L.teal), 20);
  m.lathe(head![0], head![1] - 2.1, head![2], [[0, 0.4], [2.65, 0.06]], { ...fine(T.cream), glow: 1.25 }, 20);
  orb(m, head![0], head![1] - 2, head![2], 0.8, L.lamp, 12);
  for (const [x, z, power] of [[-38.4, -76.4, 1.9], [-38.4, -84, 1.35], [-31.5, -80, 1.2], [-41.6, -72, 1.2]] as const) light(site, x, y + 5, z, "#ffdf9e", power, 12);
  light(site, -29, y + 4, -71, "#ffc98e", 1.2, 10);
  light(site, -30, y + 4, -88.6, "#ffc98e", 1.25, 10);

  // What lies about: reels, pencils, scissors, a needle stuck in the wood, buttons, shavings, blocks, a half-made puppet.
  REELS.forEach(({ x, z, r, high }, i) => reel(m, x, y, z, r, high, [T.candy, L.navy, T.tape][i]!));
  const pencil = (x: number, z: number, turn: number, long: number, look: Look): void => placed(m, at(x, y + 0.2, z, turn), (p) => {
    p.bar([0, 0, -long / 2], [0, 0, long / 2 - 0.7], 0.2, look, 6);
    for (let i = 0; i < 4; i++) p.bar([0, 0, long / 2 - 0.7 + i * 0.17], [0, 0, long / 2 - 0.53 + i * 0.17], 0.18 - i * 0.042, i === 3 ? L.ink : T.limewood, 6);
    p.bar([0, 0, -long / 2 - 0.3], [0, 0, -long / 2], 0.215, L.brass, 8);
    p.bar([0, 0, -long / 2 - 0.62], [0, 0, -long / 2 - 0.3], 0.2, T.candy, 8);
  });
  pencil(-28.2, -92.3, 1.62, 4.4, T.tape);
  pencil(-41.2, -92, 1.5, 5, T.candy);
  pencil(-45.4, -80.8, 0.05, 4, T.paperBlue);
  // Scissors, open, along the west shelf.
  placed(m, at(-45.2, y + 0.06, -72.6, 0.25), (p) => {
    for (const s of [-1, 1]) {
      p.quad([0, 0.05, 0], [s * 0.1, 0.05, 2.6], [s * 0.75, 0.05, 2.2], [s * 0.3, 0.05, -0.2], L.silver, [0, 1, 0]);
      p.wire(Array.from({ length: 13 }, (_, i): Vec3 => [s * 0.55 + sin((i * PI) / 6) * 0.42, 0.08, -1.2 + cos((i * PI) / 6) * 0.6]), 0.1, T.candy, 6);
    }
    p.lathe(0, 0.05, 0.1, [[0.14, 0], [0.1, 0.08], [0, 0.09]], L.brass, 8);
  });
  m.bar([-27, y - 0.1, -76.4], [-26.6, y + 4.4, -77], 0.06, L.silver, 6);
  m.wire([[-26.6, y + 4.1, -77], [-27.6, y + 3, -76.6], [-28.2, y + 1.6, -75.2], [-29.4, y + 1.3, -73.8]], 0.035, T.tape, 4);
  for (const [x, z, r, look] of [[-32.8, -84.4, 0.5, T.candy], [-41, -88.4, 0.42, T.paperBlue], [-34.4, -73, 0.55, T.berry], [-28.6, -83.6, 0.38, T.mint]] as const) {
    m.lathe(x, y, z, [[r, 0], [r, 0.07], [r * 0.82, 0.1], [r * 0.78, 0.06], [0, 0.06]], fine(look), 14);
    around(4, (a) => m.lathe(x + sin(a) * r * 0.3, y + 0.066, z + cos(a) * r * 0.3, [[r * 0.13, 0], [0, 0.004]], L.ink, 6));
  }
  for (let i = 0; i < 18; i++) {
    const [x, z, a] = [-45 + next() * 18, -92 + next() * 24, next() * 6];
    m.wire(Array.from({ length: 7 }, (_, k): Vec3 => [x + sin(a + k * 0.9) * 0.16, y + 0.03 + k * 0.025, z + cos(a + k * 0.9) * 0.16]), 0.03, T.limewood, 3);
  }
  for (const [x, up, z, turn, look] of [[-44.9, 0, -89, 0.2, T.candy], [-44.8, 0, -87.6 + 0.0, -0.1, T.mint], [-45, 1.1, -88.7, 0.5, T.tape]] as const) placed(m, at(x, y + up, z - 1.2, turn), (p) => {
    p.box(0, 0, 0, 1.1, 1.1, 1.1, T.limewood, "");
    for (const s of [-1, 1]) {
      p.box(0, 0.12, s * 0.555, 0.86, 0.86, 0.02, look, "");
      p.box(s * 0.555, 0.12, 0, 0.02, 0.86, 0.86, look, "");
    }
  });
  placed(m, at(-33.4, y + 1.32, -91.9, 0.4, 1.15), (p) => puppet(p, 0));
  JACKS.forEach(({ x, z, turn }) => placed(m, at(x, y, z, turn), jackbox));
  // A stack of dominoes and the wheels of a clock that is being mended.
  for (let i = 0; i < 5; i++) placed(m, at(-30.6 + (i % 2) * 0.1, y + 0.3 * i + 0.12, -69.2, 1.5 + i * 0.06, 0.42).multiply(at(0, 0, 0)), (p) => {
    p.box(0, 0, 0, 3.4, 0.62, 5.6, i % 2 ? T.bone : T.jet, "");
  });
  for (const [x, z, r] of [[-38.6, -78, 0.9], [-36.8, -76.4, 0.6]] as const) cog(m, { o: [x, y + 0.1, z], u: [1, 0, 0], v: [0, 0, -1], n: [0, 1, 0] }, { teeth: Math.round(r * 18), r, tall: 0.14, rim: r * 0.66, thick: 0.08, spokes: 5, hub: r * 0.24, tone: L.brass.color });
}

export function buildGallery(site: Site): void {
  const { mesh: m, next } = site;
  const y = Y.bench;
  // Card, folded: a floor of deep blue sheets with a white hem, and a paper town along the void on both sides.
  const ids = [m.freshId(), m.freshId()];
  const n = 14;
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) {
    const w = (GALLERY.hw * 2) / n;
    m.box(GALLERY.x - GALLERY.hw + (i + 0.5) * w, y - 0.14, GALLERY.z + (s * GALLERY.hd) / 2, w - 0.03, 0.14, GALLERY.hd - 0.03, { ...tint(T.paperNight, (i + (s > 0 ? 1 : 0)) % 2 ? 1.25 : 1.7), id: ids[(i + (s > 0 ? 1 : 0)) % 2]! }, "");
  }
  keel(m, GALLERY, y - 0.12, T.under, T.paper, 0.5);
  for (const s of [-1, 1]) {
    m.box(GALLERY.x, y + 0.004, GALLERY.z + s * (GALLERY.hd - 0.2), GALLERY.hw * 2, 0.02, 0.22, T.paper);
    const z = GALLERY.z + s * (GALLERY.hd + 0.12);
    for (let i = 0; i < 15; i++) {
      const [x, w, h] = [GALLERY.x - 13.4 + i * 1.92, 1.5 + next() * 0.4, 0.4 + next() * 0.4];
      const f = frameAt(m, x, y - 0.1, z, 0);
      const look = [T.paper, T.sugar, T.paperBlue][i % 3]!;
      f.box(0, 0, 0, w, h, 0.05, look);
      for (const t of [1, -1]) f.sheet([[-w / 2 - 0.08, h, t * 0.03], [w / 2 + 0.08, h, t * 0.03], [0.02, h + 0.42, t * 0.03], [-0.02, h + 0.42, t * 0.03]], [0, 0, t], i % 2 ? T.candy : T.berry);
      if (i % 2) for (const t of [1, -1]) f.box(0, h * 0.4, t * 0.04, 0.2, 0.22, 0.02, L.lamp);
    }
  }
  // Stars and a moon of paper on the floor, folded birds in the air, lanterns between the screens.
  for (let i = 0; i < 16; i++) m.turnedBox(-25 + next() * 25, y + 0.003, -74.6 + next() * 7.2, 0.24, 0.008, 0.24, next() * 2, fine(T.paper));
  const looks = [T.candy, T.tape, T.paperBlue, T.sugar] as const;
  for (const [i, [x, up, z]] of ([[-23.6, 3.4, -68], [-16, 3.9, -74.2], [-9.4, 3.5, -67.6], [-2.4, 3.8, -74.2], [1, 3.4, -67.6]] as const).entries()) paperLamp(site, x, y + up, z, looks[i % 4]!, 1.3, ["#ffb7a0", "#ffdc98", "#b7ceff", "#ffe2d0"][i % 4]!, 1.35);
  for (let i = 0; i < 9; i++) placed(m, at(-24 + i * 3.1, y + 5.4 + sin(i * 2.1) * 1.1, -71 + sin(i * 3.7) * 3.4, i * 1.3, 1.2), (p) => {
    for (const s of [-1, 1]) p.twoSided([0, 0, -0.4], [0, 0, 0.4], [s * 0.7, 0.34, 0.1], [s * 0.6, 0.3, -0.2], T.paper);
    p.twoSided([0, 0, 0.3], [0.03, 0.02, 0.36], [0, 0.3, 0.8], [0, 0.26, 0.74], T.paper);
    p.bar([0, 0, 0], [0, 9, 0], 0.012, T.string, 3);
  });
  cutout(m, -12, y + 3.6, -62.4, 0.1, "cloud", 1.8, T.sugar);
  cutout(m, -21, y + 5, -61, -0.1, "star", 1, { ...fine(T.paper), glow: 0.6 });
  for (const x of [-25.6, -12, 1.6]) for (const s of [-1, 1]) cord(m, x, y, GALLERY.z + s * 4.45);

  // Steps of books up to the carousel: each back has its colour, its bands and a ribbon between the leaves.
  const count = 10;
  for (let i = 0; i < count; i++) {
    const x = STEPS.x - STEPS.hd + ((i + 0.5) * STEPS.hd * 2) / count;
    const top = y + ((i + 0.5) * (Y.carousel - y)) / count + 0.02;
    const look = [T.candy, L.navy, T.mint, T.leather, T.berry, L.teal][i % 6]!;
    const f = frameAt(m, x, top - 0.3, STEPS.z, 0);
    const [w, long] = [(STEPS.hd * 2) / count + 0.34, STEPS.hw * 2 + 0.2 + (i % 3) * 0.14];
    f.box(0, 0, 0, w, 0.3, long, look, { bevel: 0.04 });
    f.box(-0.02, -0.0, 0, w + 0.02, 0.2, long - 0.16, T.paper);
    f.box(0, -0.6, 0, w - 0.1, 0.62, long - 0.3, tint(look, 0.6));
    for (const s of [-0.72, 0.72]) f.box(-0.005, 0.1, s * long * 0.4, w + 0.03, 0.21, 0.1, L.gilt);
  }
  for (const s of [-1, 1]) rail(m, [[2.2, y, STEPS.z + s * 3], [9.2, Y.carousel, STEPS.z + s * 3]], { body: T.umber });
  light(site, 5.6, y + 4, -71, "#ffcf98", 1.2, 9);
}
