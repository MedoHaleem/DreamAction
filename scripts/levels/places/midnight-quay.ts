import { DOMINO, DOMINOES, HALL, QUAY, Y } from "../../../src/levels/places/midnight-plan";
import { around, at, boards, cord, cutout, fine, frameAt, keel, L, light, orb, placed, rail, type Site, T, tint, type Vec3 } from "./midnight-kit";
import { domino, lampStand } from "./midnight-toys";
import { LAMPS_AT } from "./midnight-theatre";
import { cog } from "./stairwell-kit";

/** The quay where the hand puts him down, what the dominoes stand on, the west side of the bell hall, and the night around it all. */

const { sin, cos } = Math;

export function buildQuay(site: Site): void {
  const { mesh: m, next } = site;
  const y = Y.quay;
  // The lid of the domino box: a tray of dark wood with a brass rim, its sliding cover pushed aside.
  boards(site, QUAY, y, [tint(L.navy, 1.1), tint(L.violet, 0.8), tint(L.navy, 1.4)], { along: "z", each: 1.2 });
  keel(m, QUAY, y, T.pitch, L.brass, 1.4);
  for (const s of [-1, 1]) m.box(QUAY.x + s * 4.55, y + 0.004, QUAY.z, 0.16, 0.02, 12, L.gilt);
  rail(m, [[-40.1, y, -57.9], [-40.1, y, -46]], { body: T.jet, knob: L.gilt });
  rail(m, [[-40.1, y, -58], [-31, y, -58]], { body: T.jet, knob: L.gilt });
  rail(m, [[-30.9, y, -58], [-30.9, y, -55.8]], { body: T.jet, knob: L.gilt });
  rail(m, [[-30.9, y, -48.2], [-30.9, y, -46]], { body: T.jet, knob: L.gilt });
  // Spare dominoes, stacked and leaning, small ones: cover to look at, not in the way.
  for (const [x, up, z, turn, a, b] of [[-39.4, 0, -53.6, 0.1, 2, 5], [-39.2, 0, -52.2, -0.2, 6, 1], [-32, 0, -57.2, 1.4, 3, 3]] as const) placed(m, at(x, y + up, z, turn, 0.42), (p) => domino(p, [a, b]));
  for (let i = 0; i < 6; i++) m.turnedBox(-39 + (i % 2) * 0.08, y + i * 0.17, -56.9, 0.95, 0.16, 1.9, 0.3 + i * 0.09, i % 2 ? T.jet : T.bone);
  for (const [x, z] of [[-39.6, -46.6], [-31.4, -46.6], [-39.6, -57.4]] as const) {
    m.lathe(x, y, z, [[0.24, 0], [0.18, 0.2], [0.08, 0.36], [0.07, 2.8], [0.18, 2.9]], L.iron, 8);
    orb(m, x, y + 3.2, z, 0.29, L.call, 9);
    light(site, x, y + 3, z, "#a9c8ff", 1.35, 10);
    cord(m, x, y + 3.5, z);
  }
  light(site, -35.5, y + 3.4, -52, "#ffd6a0", 1.05, 9);

  // Turned columns, one under the foot of each domino, that come up out of the night.
  DOMINOES.forEach(({ x, y: top, z, turn }, i) => {
    const foot = { x: x - sin(turn) * (DOMINO.long / 2 - 0.3), z: z - cos(turn) * (DOMINO.long / 2 - 0.3) };
    const base = top - DOMINO.thick - 0.02;
    m.lathe(foot.x, base - 20, foot.z, [[0.5, 0], [0.62, 9], [0.42, 13], [0.7, 15.4], [0.4, 16.6], [0.5, 18.6], [0.95, 19.5], [0.95, 20], [0, 20]], fine(i % 2 ? tint(L.violet, 0.9) : tint(L.navy, 1.4)), 10);
    m.lathe(foot.x, base - 0.62, foot.z, [[0.98, 0], [1.03, 0.08], [0.98, 0.16]], L.gilt, 12);
    if (i % 3 === 1) light(site, x, top + 3, z, "#b9ccff", 1.15, 9);
  });

  // The hall's south and west: rails, a music stand with the last page, and the perch of the second limelight.
  rail(m, [[7.3, 0, -41.8], [-7.3, 0, -41.8]], { body: L.crimson });
  for (const s of [-1, 1]) rail(m, [[s * 7.35, 0, s < 0 ? -36.6 : -41.6], [s * 7.35, 0, -23.2]], { body: L.crimson });
  m.lathe(LAMPS_AT[1]![0], 0, LAMPS_AT[1]![2] - 1.2, [[0.5, 0], [0.3, 0.3], [0.26, 5.8], [0.9, 6.2], [0.9, 6.34], [0, 6.35]], L.iron, 10);
  placed(m, at(LAMPS_AT[1]![0], LAMPS_AT[1]![1], LAMPS_AT[1]![2] - 1.2, 0.4), lampStand);
  for (const [x, z, turn] of [[6.3, -38, -1.9], [5.9, -31.6, -1.7]] as const) {
    const f = frameAt(m, x, 0, z, turn);
    f.bar([0, 0, 0], [0, 1.15, 0], 0.05, L.brass, 6);
    around(3, (a) => f.bar([0, 0.14, 0], [sin(a) * 0.36, 0, cos(a) * 0.36], 0.035, L.brass, 4));
    f.sheet([[-0.45, 1.1, 0.12], [0.45, 1.1, 0.12], [0.45, 1.65, -0.14], [-0.45, 1.65, -0.14]], [0, 0.4, 1], T.paper);
    f.sheet([[0.45, 1.1, 0.1], [-0.45, 1.1, 0.1], [-0.45, 1.65, -0.16], [0.45, 1.65, -0.16]], [0, -0.4, -1], L.brass);
  }
  // A runner of wine red from where he comes in to the arch, as in the first room.
  m.box(0, 0.005, -25.6, 2.2, 0.016, 21.6, L.wine);
  for (const s of [-1, 1]) m.box(s * 1.16, 0.008, -25.6, 0.12, 0.018, 21.6, L.brass);
  m.box(-3.4, 0.004, -38.6, 8, 0.014, 2.2, L.wine);
  for (const s of [-1, 1]) {
    m.box(-3.4, 0.007, -38.6 + s * 1.16, 8, 0.018, 0.12, L.brass);
    m.box(-3.4 + s * 4.03, 0.007, -38.6, 0.12, 0.018, 2.44, L.brass);
    m.box(0, 0.008, -25.6 + s * 10.86, 2.44, 0.018, 0.12, L.brass);
  }
  // Woven into both: a thin line of gold inside the edge, and lozenges down the middle.
  for (const s of [-1, 1]) {
    m.box(s * 0.88, 0.01, -25.6, 0.045, 0.014, 21.2, L.gilt);
    m.box(-3.4, 0.006, -38.6 + s * 0.88, 7.6, 0.014, 0.045, L.gilt);
  }
  const threads = [L.gilt, L.crimson, L.gilt].map((look) => ({ ...fine(tint(look, 0.9)), id: m.freshId() }));
  const woven = (x: number, z: number, along: boolean): void => {
    for (const [k, look] of [[1, threads[0]!], [0.76, threads[1]!], [0.36, threads[2]!]] as const) {
      const [w, d] = along ? [0.62 * k, 0.4 * k] : [0.4 * k, 0.62 * k];
      const y = 0.03 - k * 0.006;
      m.quad([x - w, y, z], [x, y, z + d], [x + w, y, z], [x, y, z - d], look, [0, 1, 0]);
    }
  };
  for (let i = 0; i < 12; i++) if (Math.abs(-35.6 + i * 1.8 + 29) > 0.8) woven(0, -35.6 + i * 1.8, false);
  for (let i = 0; i < 4; i++) woven(-6.4 + i * 2, -38.6, true);
  for (const x of [-7.4, 7.4]) for (const z of [HALL.z - HALL.hd + 0.3, HALL.z + 3]) cord(m, x, 0, z);
  for (let i = 0; i < 24; i++) {
    const [x, z] = [(next() - 0.5) * 13, -41 + next() * 26];
    m.turnedBox(x, 0.006, z, 0.16, 0.01, 0.22, next() * 3, fine([L.scarlet, T.paper, L.gilt][i % 3]!));
  }
}

/** Far out: scenery of card, wheels, lost toys and the crosses from which somebody plays with all of this. */
export function buildNight(site: Site): void {
  const { mesh: m } = site;
  const paper = { ...fine(T.paper), glow: 0.4 };
  for (const [x, y, z, turn, k, look] of [
    [-34, 12, -112, 0.5, 4.2, T.paperBlue], [52, 11, -92, -0.9, 5, tint(T.sugar, 0.8)], [-60, 8, -58, 1.3, 4.6, T.paperBlue], [48, 15, -36, -1.8, 5.4, tint(T.berry, 1.3)], [-30, 16, -22, 2.3, 4.4, T.paperBlue], [6, -7, -92, 0.1, 4, T.paperNight], [30, -5, -30, -0.4, 4.4, T.paperNight],
  ] as const) cutout(m, x, y, z, turn, "cloud", k, look);
  for (const [x, y, z, k] of [[-28, 15, -108, 1.2], [44, 19, -80, 1.6], [-52, 17, -70, 1.4], [38, 20, -46, 1.2], [-22, 21, -34, 1.1], [6, 17, -84, 0.9], [-44, 13, -36, 1.3]] as const) cutout(m, x, y, z, 0.3, "star", k, paper);
  for (const [x, y, z, r, turn] of [[-56, 0, -92, 6.4, 1.2], [50, 2, -62, 5.6, -1.2], [-48, -2, -30, 5, 0.7], [34, 0, -20, 5.8, -0.6]] as const) {
    const [s, c] = [sin(turn), cos(turn)];
    for (const w of [1, -1]) cog(m, { o: [x + s * 0.4 * w, y, z + c * 0.4 * w], u: [c * w, 0, -s * w], v: [0, 1, 0], n: [s * w, 0, c * w] }, { teeth: 24, r, tall: 0.8, rim: r * 0.7, thick: w > 0 ? 0.8 : 0.02, spokes: 6, hub: r * 0.22, tone: tint(L.bronze, 0.85).color });
    m.bar([x, y + r, z], [x, y + 40, z], 0.06, T.string, 4);
  }
  // The crosses: two sticks and seven strings each, high above the bench, the carousel and the walk.
  for (const [x, y, z, turn, k] of [[-36, 27, -80, 0.4, 1], [24, 29, -66, 1.1, 1], [2, 26, -100, 0.8, 0.9]] as const) placed(m, at(x, y, z, turn, k), (p) => {
    p.box(0, 0, 0, 18, 0.7, 1.3, T.umber, "");
    p.box(0, 0.7, 0, 1.3, 0.7, 13, T.umber, "");
    for (const s of [-1, 1]) {
      p.box(s * 9, -0.06, 0, 0.5, 0.82, 1.45, L.gilt, "");
      p.box(0, 0.64, s * 6.5, 1.45, 0.82, 0.5, L.gilt, "");
      p.bar([s * 8.4, 0, 0], [s * 7, -20, s * 2], 0.05, T.string, 4);
      p.bar([0, 0.7, s * 6], [s * 1.4, -20, s * 7], 0.05, T.string, 4);
    }
    p.lathe(0, 1.4, 0, [[0.6, 0], [0.6, 0.3], [0.2, 0.6], [0.2, 9]], L.brass, 8);
  });
  // A row of toy houses on a string, on the way to the clock.
  for (let i = 0; i < 7; i++) placed(m, at(38 - i * 2.6, 4 + sin(i) * 1.1, -20 + i * 1.8, -0.5, 1.3), (p) => {
    p.box(0, 0, 0, 1.6, 1.8, 1.4, [T.candy, T.paper, T.mint][i % 3]!, "");
    const roof = T.umber;
    for (const s of [-1, 1]) p.quad(...((s > 0 ? [[1, 1.7, 0.9], [1, 1.7, -0.9], [0, 2.8, -0.9], [0, 2.8, 0.9]] : [[-1, 1.7, -0.9], [-1, 1.7, 0.9], [0, 2.8, 0.9], [0, 2.8, -0.9]]) as [Vec3, Vec3, Vec3, Vec3]), roof);
    for (const s of [-1, 1]) p.twoSided([-1, 1.7, s * 0.7], [1, 1.7, s * 0.7], [0.02, 2.8, s * 0.7], [-0.02, 2.8, s * 0.7], roof);
    for (const s of [-0.4, 0.4]) p.box(s, 0.7, 0.71, 0.36, 0.5, 0.04, L.lamp, "");
    p.box(0, 0.7, -0.71, 0.36, 0.5, 0.04, L.lamp, "");
    p.bar([0, 2.8, 0], [0, 26, 0], 0.03, T.string, 3);
  });
}
