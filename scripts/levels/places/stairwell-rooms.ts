import { CHAINS, CLOCKS, DEG, DIAL, DOORS, HOUSE, LEDGE, MEET, NOTCH, STAIR, TURN, WHEELS, WIDE, Y } from "../../../src/levels/places/stairwell-plan";
import { lantern } from "../../../src/ui/campaign/town/buildings";
import { FINE_STROKES, hex, LONG_STROKES, type Look, type PaintMesh, random, type Rgb, scale, Skin, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { candles, chain, cog, disc, face, floorPlane, type Frame, frameAt, hoop, mixTone, numerals, on, P, type Plane, planeOf, type Site, solid, stone, stoneTone, stroke, throwLight, TONE, wallPlane, WARM } from "./stairwell-kit";
import { NICHES } from "./stairwell-walls";

/** What people have put into the tower: the attic hut, the house of the twelve doors, forty clocks, the great case, lanterns. */

const wood = (tone: Look["color"], k = 1): Look => ({ color: scale(tone, k), skin: Skin.wood });

/** A lantern on an iron arm out of the wall. */
export function sconce(site: Site, deg: number, y: number, r = 15, power = 0.85, radius = 8.5): void {
  const { mesh } = site;
  const iron: Look = { color: TONE.ironLit, map: FINE_STROKES };
  const [a, b] = [P(r - 0.02, deg, y), P(r - 0.62, deg, y + 0.12)];
  mesh.bar(a, b, 0.032, iron);
  mesh.bar(P(r - 0.02, deg, y - 0.42), P(r - 0.45, deg, y + 0.06), 0.022, iron);
  const plate = frameAt(mesh, ...P(r - 0.03, deg, y - 0.55), deg * DEG);
  plate.box(0, 0, 0, 0.16, 0.7, 0.05, { color: TONE.iron, map: FINE_STROKES }, { bevel: 0.015 });
  hang(site, P(r - 0.58, deg, y + 0.1), 0.52, power, radius);
}
/** A lantern that hangs from something, with its halo and its light. */
export function hang(site: Site, [x, y, z]: Vec3, size: number, power = 0.85, radius = 8.5): void {
  lantern(site.mesh, x, y, z, size, 2.1);
  site.halos.push({ at: [x, y - size * 0.6, z], size: size * 0.72, color: hex("#ff9a3c") });
  throwLight(site, [x, y - size * 0.6, z], WARM, power, radius, 6);
}
/** One that hangs on a long chain from above. */
function onChain(site: Site, r: number, deg: number, y: number, up: number, size = 0.62, power = 0.9): void {
  chain(site.mesh, P(r, deg, up), P(r, deg, y), 0.09, { color: TONE.ironLit });
  hang(site, P(r, deg, y), size, power);
}

// ---------- The attic ----------

function hut(site: Site): void {
  const { mesh, next } = site;
  const [hw, hd] = [2.2, 2.6];
  const mid = P(12, TURN.hut, 0);
  const f = frameAt(mesh, ...mid, TURN.hut * DEG);
  const planksOf = (from: number, to: number, put: (at: number, wide: number) => void): void => {
    for (let x = from; x < to - 0.02;) {
      const wide = Math.min(to - x, 0.24 + next() * 0.14);
      put(x + wide / 2, wide - 0.018);
      x += wide;
    }
  };
  const tone = (): Look => wood(mixTone(TONE.wood, TONE.cool, next() * 0.35), 0.8 + next() * 0.45);
  const [eaves, ridge] = [3, 4.95];
  const gable = (z: number): number => eaves + (ridge - eaves) * (1 - Math.abs(z) / (hd + 0.1)) - 0.06;
  // Long walls, gables, and the front with its door.
  for (const z of [-hd, hd]) planksOf(-hw, hw, (x, w) => f.box(x, 0, z, w, eaves, 0.2, tone(), { bevel: 0.018 }));
  planksOf(-hd, hd, (z, w) => f.box(hw, 0, z, 0.2, gable(z), w, tone(), { bevel: 0.018 }));
  planksOf(-hd, -0.88, (z, w) => f.box(-hw, 0, z, 0.2, gable(z), w, tone(), { bevel: 0.018 }));
  planksOf(0.88, hd, (z, w) => f.box(-hw, 0, z, 0.2, gable(z), w, tone(), { bevel: 0.018 }));
  planksOf(-0.88, 0.88, (z, w) => f.box(-hw, 2.36, z, 0.2, gable(z) - 2.36, w, tone(), { bevel: 0.018 }));
  const post = wood(TONE.woodDark, 1.25);
  for (const z of [-0.84, 0.84]) f.box(-hw, 0, z, 0.32, 2.4, 0.16, post, { bevel: 0.03 });
  f.box(-hw, 2.27, 0, 0.36, 0.2, 2.1, post, { bevel: 0.03 });
  f.box(-hw - 0.12, -0.02, 0, 0.62, 0.07, 1.7, { color: TONE.edge, skin: Skin.stone }, { bevel: 0.02 });
  for (const x of [-hw, hw]) for (const z of [-hd, hd]) f.box(x, 0, z, 0.3, eaves + 0.05, 0.3, post, { bevel: 0.04 });
  f.box(0, -0.04, 0, hw * 2, 0.05, hd * 2, wood(TONE.wood, 0.8));
  for (let i = 0; i < 12; i++) f.box(-hw + 0.2 + i * 0.365, 0.005, 0, 0.345, 0.014, hd * 2 - 0.1, wood(TONE.wood, 0.8 + next() * 0.4));
  // A roof of slates over rafters; it stands out over the door.
  for (const side of [-1, 1]) {
    const slope = (k: number, out: number, x: number): Vec3 => [x, ridge + 0.06 - (ridge - eaves + 0.32) * k + out * 0.8, side * (hd + 0.42) * k + side * out * 0.55];
    f.sheet([slope(0, -0.06, -hw - 0.5), slope(1, -0.06, -hw - 0.5), slope(1, -0.06, hw + 0.3), slope(0, -0.06, hw + 0.3)], [0, -1, -side * 0.6], wood(TONE.woodDark, 1.1));
    const rows = 8;
    for (let row = 0; row < rows; row++) {
      for (let x = -hw - 0.55 + (row % 2) * 0.22; x < hw + 0.3; x += 0.44) {
        const [k0, k1] = [row / rows, (row + 1.25) / rows];
        const w = 0.42;
        const corners = (out: number): [Vec3, Vec3, Vec3, Vec3] => [slope(k0, out, x), slope(k0, out, x + w), slope(Math.min(1.03, k1), out + 0.05, x + w), slope(Math.min(1.03, k1), out + 0.05, x)].map((p) => f.at(...p)) as [Vec3, Vec3, Vec3, Vec3];
        if (next() < 0.03) continue;
        solid(mesh, corners(0), corners(0.05), { color: scale(mixTone(TONE.slate, TONE.slateLit, next()), 0.8 + next() * 0.4), skin: Skin.stone }, "0");
      }
    }
    for (let x = -hw + 0.4; x < hw; x += 0.9) {
      const [a, b] = [f.at(x, ridge - 0.12, 0), f.at(x, eaves - 0.02, side * hd)];
      mesh.bar(a, b, 0.07, wood(TONE.woodDark, 1.3), 4);
    }
  }
  f.box(-0.1, ridge + 0.02, 0, hw * 2 + 0.9, 0.12, 0.24, wood(TONE.slate, 1.2), { bevel: 0.03 });
  for (const x of [-hw + 0.9, 0.9]) f.box(x, eaves - 0.12, 0, 0.16, 0.2, hd * 2, wood(TONE.woodDark, 1.3), { bevel: 0.03 });
  // The gable's boards, a round window in it, and a lantern beside the door.
  for (const side of [-1, 1]) {
    const [a, b] = [f.at(-hw - 0.55, ridge + 0.02, side * 0.02), f.at(-hw - 0.55, eaves - 0.3, side * (hd + 0.42))];
    mesh.bar(a, b, 0.1, wood(TONE.wood, 1.25), 4);
  }
  const front = planeOf(f.at(-hw - 0.12, 3.35, 0), f.way(0, 0, -1), [0, 1, 0]);
  disc(mesh, front, 0, 0.34, 0.01, { color: hex("#ffcf7a"), glow: 1.05 }, 12);
  hoop(mesh, front, 0.32, 0.45, 0, 0.08, wood(TONE.woodDark, 1.4), 14, { bevel: 0.02 });
  stroke(mesh, front, 0, -0.33, 0, 0.33, 0.05, 0.05, wood(TONE.woodDark));
  stroke(mesh, front, -0.33, 0, 0.33, 0, 0.05, 0.05, wood(TONE.woodDark));
  f.bar([-hw - 0.1, 2.5, 1.35], [-hw - 0.55, 2.55, 1.35], 0.025, { color: TONE.ironLit });
  hang(site, f.at(-hw - 0.52, 2.52, 1.35), 0.46, 0.85, 7.5);
  // Inside: somebody has lived here among trunks and clocks.
  f.bar([0.9, eaves - 0.1, 0], [0.9, 2.72, 0], 0.012, { color: TONE.iron });
  hang(site, f.at(0.9, 2.76, 0.2), 0.42, 0.8, 6);
  f.box(1.86, 0, 1.6, 0.4, 0.42, 1.5, wood(TONE.red, 0.9), { bevel: 0.03 });
  f.box(1.86, 0.42, 1.6, 0.42, 0.12, 1.52, wood(TONE.red, 1.2), { bevel: 0.05 });
  for (const z of [1.15, 2.05]) f.box(1.86, 0, z, 0.44, 0.56, 0.07, { color: TONE.brassDark });
  f.box(1.95, 1.25, -1.2, 0.3, 0.05, 1.7, wood(TONE.woodLit), { bevel: 0.01 });
  for (let i = 0; i < 9; i++) f.box(1.95, 1.3, -1.95 + i * 0.15, 0.22, 0.24 + next() * 0.14, 0.09 + next() * 0.03, { color: scale([TONE.red, TONE.teal, TONE.plum, TONE.brassDark][i % 4]!, 0.9 + next() * 0.4) }, { tilt: i === 8 ? 0.2 : 0 });
  const small = planeOf(f.at(hw - 0.12, 2.2, 0.4), f.way(0, 0, 1), [0, 1, 0]);
  hoop(mesh, small, 0.26, 0.33, 0, 0.07, { color: TONE.brass, map: FINE_STROKES }, 16, { bevel: 0.02 });
  disc(mesh, small, 0, 0.27, 0.03, { color: TONE.cream, map: FINE_STROKES }, 16);
  stroke(mesh, small, 0, 0, 0, 0.2, 0.025, 0.045, { color: TONE.ink });
  stroke(mesh, small, 0, 0, -0.07, 0.12, 0.035, 0.045, { color: TONE.ink });
  // On hooks by the door: a coat, a coil of rope, a broom.
  f.box(-1.2, 1.75, hd - 0.13, 1.5, 0.09, 0.04, wood(TONE.woodLit));
  f.box(-1.55, 0.75, hd - 0.2, 0.42, 1, 0.14, { color: scale(TONE.teal, 0.8) }, { bevel: 0.05, tilt: 0.03 });
  const rope = planeOf(f.at(-0.8, 1.45, hd - 0.14), f.way(-1, 0, 0), [0, 1, 0]);
  for (const k of [0, 1, 2]) hoop(mesh, rope, 0.14 + k * 0.045, 0.18 + k * 0.045, 0, 0.04 + k * 0.015, { color: scale(TONE.wax, 0.62), map: FINE_STROKES }, 14);
  f.bar([-1.7, 0, -hd + 0.2], [-1.5, 1.7, -hd + 0.17], 0.02, wood(TONE.woodLit));
  f.box(-1.71, 0, -hd + 0.22, 0.34, 0.24, 0.09, { color: TONE.brassDark });
  lived(site, f, hw, hd);
}
/** What the attic's walls and floor carry, so that the first room is somebody's: rails with clocks and drawings, tools, jars, a rug. Nothing stands further out than a coat would. */
function lived(site: Site, f: Frame, hw: number, hd: number): void {
  const { mesh } = site;
  const next = random(417);
  const id = (i: number): number => 1 + ((i * 47 + 11) % 253);
  const wooden = (k: number, i: number, tone: Look["color"] = TONE.wood): Look => ({ ...wood(tone, k), id: id(i) });
  // Beams behind the boards, at knee and at head.
  for (const [i, y] of [0.12, 0.98, 2.12].entries()) {
    for (const s of [-1, 1]) f.box(0, y, s * (hd - 0.12), hw * 2 - 0.3, 0.12, 0.06, wooden(1.45, i), { bevel: 0.015 });
    for (const s of [-1, 1]) f.box(-hw + 0.12, y, s * 1.72, 0.06, 0.12, 1.55, wooden(1.45, i + 3), { bevel: 0.015 });
  }
  /** A wall as a picture's plane: `u` to the right of whoever faces it, `y` up. */
  const [right, left] = [planeOf(f.at(0, 0, hd - 0.1), f.way(-1, 0, 0), [0, 1, 0]), planeOf(f.at(0, 0, -hd + 0.1), f.way(1, 0, 0), [0, 1, 0])];
  const doorside = planeOf(f.at(-hw + 0.1, 0, 0), f.way(0, 0, -1), [0, 1, 0]);
  const rect = (plane: Plane, u: number, y: number, w: number, h: number, out: number, look: Look): void => stroke(mesh, plane, u - w / 2, y + h / 2, u + w / 2, y + h / 2, h, out, look);
  const clock = (plane: Plane, u: number, y: number, r: number, hour: number, minute: number, tone: Look["color"], i: number): void => {
    hoop(mesh, plane_(plane, u, y), r, r * 1.3, 0, 0.09, { color: tone, map: FINE_STROKES, id: id(i) }, 16, { bevel: 0.02 });
    disc(mesh, plane, 0, r * 1.02, 0.05, { color: scale(TONE.cream, 0.9), map: FINE_STROKES, id: id(i + 1) }, 16, 0, Math.PI * 2, u, y);
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2;
      stroke(mesh, plane, u + Math.sin(a) * r * 0.74, y + Math.cos(a) * r * 0.74, u + Math.sin(a) * r * 0.9, y + Math.cos(a) * r * 0.9, r * 0.045, 0.056, { color: TONE.ink, id: id(i + 2) });
    }
    for (const [a, long, wide] of [[(hour / 12) * Math.PI * 2, 0.45, 0.07], [(minute / 60) * Math.PI * 2, 0.7, 0.045]] as const) stroke(mesh, plane, u, y, u + Math.sin(a) * r * long, y + Math.cos(a) * r * long, r * wide, 0.062, { color: TONE.ink, id: id(i + 2) });
  };
  // Sheets pinned up: a wheel, a stair, the moon, a page of hours. Each hangs a little askew.
  const sheet = (plane: Plane, u: number, y: number, w: number, h: number, what: number, i: number): void => {
    rect(plane, u, y, w, h, 0.075, { color: scale(hex("#b8a57e"), 0.85 + next() * 0.25), map: FINE_STROKES, id: id(i) });
    const ink: Look = { color: hex("#4a3a34"), map: FINE_STROKES, id: id(i + 1) };
    const [cy, r] = [y + h / 2, Math.min(w, h) * 0.34];
    if (what === 0) {
      disc(mesh, plane, r * 0.82, r, 0.081, ink, 18, 0, Math.PI * 2, u, cy);
      disc(mesh, plane, 0, r * 0.2, 0.081, ink, 10, 0, Math.PI * 2, u, cy);
      for (let k = 0; k < 10; k++) stroke(mesh, plane, u + Math.cos(k * 0.628) * r * (k % 2 ? 0.95 : 0.2), cy + Math.sin(k * 0.628) * r * (k % 2 ? 0.95 : 0.2), u + Math.cos(k * 0.628) * r * (k % 2 ? 1.2 : 0.85), cy + Math.sin(k * 0.628) * r * (k % 2 ? 1.2 : 0.85), r * 0.06, 0.081, ink);
    } else if (what === 1) for (let k = 0; k < 6; k++) {
      const [x0, y0] = [u - w * 0.36 + (k * w * 0.72) / 6, y + h * 0.16 + (k * h * 0.62) / 6];
      stroke(mesh, plane, x0, y0, x0 + (w * 0.72) / 6, y0, 0.008, 0.081, ink);
      stroke(mesh, plane, x0 + (w * 0.72) / 6, y0, x0 + (w * 0.72) / 6, y0 + (h * 0.62) / 6, 0.008, 0.081, ink);
    } else if (what === 2) {
      disc(mesh, plane, 0, r, 0.081, { ...ink, color: hex("#8d4238") }, 16, 0, Math.PI * 2, u, cy);
      disc(mesh, plane, r * 1.12, r * 1.2, 0.081, ink, 18, 0, Math.PI * 2, u, cy);
    } else for (let k = 0; k < 7; k++) stroke(mesh, plane, u - w * 0.36, y + h * (0.16 + k * 0.105), u - w * 0.36 + w * (0.4 + next() * 0.32), y + h * (0.16 + k * 0.105), 0.007, 0.081, ink);
    stroke(mesh, plane, u - 0.014, y + h - 0.03, u + 0.014, y + h - 0.03, 0.014, 0.085, { color: TONE.brassLit, id: id(i + 2) });
  };
  // Right of the door, as he sees it when he wakes.
  sheet(doorside, 1.62, 1.18, 0.62, 0.82, 0, 20);
  sheet(doorside, 2.18, 1.42, 0.36, 0.5, 3, 23);
  clock(doorside, 1.38, 2.5, 0.2, 4, 20, TONE.brass, 26);
  clock(doorside, 2.02, 2.62, 0.13, 9, 5, TONE.woodLit, 29);
  sheet(doorside, -1.62, 1.3, 0.5, 0.66, 2, 32);
  sheet(doorside, -2.15, 1.18, 0.42, 0.58, 1, 35);
  clock(doorside, -1.75, 2.55, 0.17, 7, 40, TONE.brassDark, 38);
  // The long wall with the broom: tools on nails, and a board with jars of small wheels.
  for (const [plane, sign, first] of [[left, 1, 41], [right, -1, 61]] as const) {
    const at = (x: number, y: number, z: number): Vec3 => [sign * x, y, -sign * (hd - z)];
    f.box(sign * 0.45, 1.62, -sign * (hd - 0.21), 2.3, 0.045, 0.2, wooden(1.6, first, TONE.woodLit), { bevel: 0.01 });
    for (const x of [-0.5, 1.4]) f.box(sign * x, 1.44, -sign * (hd - 0.17), 0.05, 0.18, 0.1, wooden(1.2, first + 1));
    for (let i = 0; i < 9; i++) {
      const [px, py, pz] = at(-0.52 + i * 0.245 + next() * 0.05, 1.665, 0.21);
      const p = f.at(px, py, pz);
      const [r, h] = [0.055 + next() * 0.03, 0.14 + next() * 0.12];
      const color = scale([TONE.teal, TONE.brassDark, TONE.plum, TONE.red, TONE.cool][i % 5]!, 1 + next() * 0.4);
      mesh.lathe(...p, [[r, 0], [r, h * 0.8], [r * 0.7, h * 0.9], [r * 0.74, h], [0, h]], { color, map: FINE_STROKES, id: id(first + 2 + i) }, 8);
    }
    sheet(plane, -1.3, 1.24, 0.56, 0.74, sign > 0 ? 1 : 0, first + 12);
    if (sign < 0) continue;
    for (let i = 0; i < 5; i++) {
      const u = -0.35 + i * 0.34;
      const iron: Look = { color: TONE.ironLit, map: FINE_STROKES, id: id(first + 15 + i) };
      stroke(mesh, plane, u, 1.42, u, 1.08 + (i % 2) * 0.08, 0.014, 0.08, wooden(1.5, first + 20));
      if (i % 2) stroke(mesh, plane, u - 0.07, 1.14, u + 0.07, 1.14, 0.025, 0.084, iron);
      else hoop(mesh, plane_(plane, u, 1.04), 0.03, 0.055, 0.02, 0.09, iron, 10);
    }
  }
  // A worn rug before the door, and the round of light from the window drawn on the boards.
  const floor = (x0: number, x1: number, z0: number, z1: number, up: number, look: Look): void => f.sheet([[x0, up, z1], [x1, up, z1], [x1, up, z0], [x0, up, z0]], [0, 1, 0], look);
  const rug = [TONE.red, TONE.brassDark, TONE.teal, TONE.red] as const;
  for (const [i, tone] of rug.entries()) floor(-1.5 + i * 0.1, 1.1 - i * 0.1, -1.05 + i * 0.12, 1.05 - i * 0.12, 0.024 + i * 0.003, { color: scale(tone, [0.75, 0.8, 0.7, 0.95][i]!), map: LONG_STROKES, id: id(80 + i) });
  for (let i = 0; i < 5; i++) {
    const [x, z] = [-0.95 + i * 0.38, 0];
    f.sheet([[x - 0.15, 0.038, z], [x, 0.038, z + 0.3], [x + 0.15, 0.038, z], [x, 0.038, z - 0.3]], [0, 1, 0], { color: scale(i % 2 ? TONE.brassDark : TONE.teal, 0.95), map: LONG_STROKES, id: id(86 + (i % 2)) });
  }
}
const plane_ = (plane: Plane, x: number, y: number): Plane => ({ ...plane, o: on(plane, x, y) });
/** The attic door, in the metres of its hinge. */
export function atticDoor(mesh: PaintMesh): void {
  const f = frameAt(mesh, 0, 0, 0, 0);
  const tone = mixTone(TONE.slate, TONE.wood, 0.25);
  for (let i = 0; i < 5; i++) f.box(0, 0.03, -0.15 - i * 0.294, 0.08, 2.2, 0.28, wood(tone, [1, 1.25, 0.9, 1.15, 1][i]), { bevel: 0.015 });
  for (const y of [0.35, 1.75]) {
    f.box(0, y, -0.62, 0.13, 0.13, 1.2, { color: TONE.iron, map: FINE_STROKES }, { bevel: 0.02 });
    for (const z of [-0.2, -0.55, -0.95]) f.box(0, y + 0.035, z, 0.17, 0.06, 0.06, { color: TONE.ironLit });
  }
  for (const side of [-1, 1]) hoop(mesh, planeOf([side * 0.05, 1.05, -1.28], [0, 0, -side], [0, 1, 0]), 0.075, 0.11, 0, 0.04, { color: TONE.brassLit, map: FINE_STROKES }, 10);
}

// ---------- The house of the twelve doors ----------

function house(site: Site): void {
  const { mesh, next } = site;
  // All its heights are told as if its face hung at 3.3 m.
  const f = frameAt(mesh, ...P(HOUSE.r, HOUSE.deg, HOUSE.y - 3.3), HOUSE.deg * DEG);
  const face_ = planeOf(f.at(0, 3.3, 0.02), f.way(-1, 0, 0), [0, 1, 0]);
  // Boards, corner posts with carving, and a roof that stands out.
  for (let i = 0; i < 15; i++) {
    const x = -2.1 + i * 0.3;
    const top = 5.2 + 1.55 * (1 - Math.abs(x) / 2.25);
    f.box(x, 0.8, 0.45, 0.285, top - 0.8, 0.78, wood(mixTone(TONE.wood, TONE.red, 0.18), 0.72 + next() * 0.36), { bevel: 0.02 });
  }
  for (const x of [-2.24, 2.24]) {
    f.box(x, 0.65, 0.36, 0.3, 4.9, 0.95, wood(TONE.woodDark, 1.35), { bevel: 0.05 });
    for (const y of [1.2, 2.4, 3.6, 4.8]) f.box(x, y, 0.32, 0.38, 0.16, 1, wood(TONE.woodLit), { bevel: 0.04 });
  }
  f.box(0, 0.5, 0.36, 5, 0.32, 1, wood(TONE.woodDark, 1.4), { bevel: 0.06 });
  for (const side of [-1, 1]) {
    const slope = (k: number, up: number, z: number): Vec3 => [side * 2.75 * k, 7.1 - 1.85 * k + up, z];
    for (let k = 0; k < 9; k++) {
      const [a, b] = [k / 9, (k + 1.3) / 9];
      solid(mesh, [f.at(...slope(a, 0, -0.42)), f.at(...slope(b, 0.05, -0.42)), f.at(...slope(b, 0.05, 0.95)), f.at(...slope(a, 0, 0.95))], [f.at(...slope(a, 0.1, -0.42)), f.at(...slope(b, 0.15, -0.42)), f.at(...slope(b, 0.15, 0.95)), f.at(...slope(a, 0.1, 0.95))], wood(mixTone(TONE.slate, TONE.woodDark, 0.4), 0.9 + next() * 0.35));
    }
    // A carved border hangs from the eaves, leaf by leaf.
    for (let k = 0; k < 10; k++) {
      const [x, y] = [side * 2.7 * ((k + 0.5) / 10), 7.05 - 1.85 * ((k + 0.5) / 10)];
      f.sheet([[x - 0.13, y + side * 0.088, -0.44], [x + 0.13, y - side * 0.088, -0.44], [x + 0.03, y - 0.3, -0.42], [x - 0.03, y - 0.3, -0.42]], [0, 0, -1], wood(TONE.woodLit, 0.9 + (k % 2) * 0.3));
    }
  }
  // Oak leaves and a wooden owl at the top.
  for (let i = 0; i < 9; i++) {
    const t = (i / 8 - 0.5) * 2.6;
    const plane = planeOf(f.at(0, 6.55, -0.46), f.way(-1, 0, 0), [0, 1, 0]);
    stroke(mesh, plane, 0, -0.1, Math.sin(t) * 0.75, 0.05 + Math.cos(t) * 0.55, 0.26, 0.02 + (i % 2) * 0.03, { color: scale(hex("#5c7a4a"), 0.8 + next() * 0.4), id: mesh.freshId() }, 0.05);
  }
  f.box(0, 6.4, -0.56, 0.34, 0.46, 0.24, wood(TONE.woodLit), { bevel: 0.07 });
  for (const x of [-0.08, 0.08]) hoop(mesh, planeOf(f.at(x, 6.7, -0.69), f.way(-1, 0, 0), [0, 1, 0]), 0, 0.06, 0, 0.02, { color: TONE.cream, map: FINE_STROKES }, 8);
  // The face, and twelve dark holes around it, each with a sill to sit on.
  hoop(mesh, face_, HOUSE.dial - 0.02, HOUSE.dial + 0.16, 0, 0.16, { color: TONE.brass, map: FINE_STROKES }, 36, { bevel: 0.05 });
  disc(mesh, face_, 0, HOUSE.dial, 0.06, { color: TONE.cream, map: FINE_STROKES }, 36);
  disc(mesh, face_, 0.62, 0.66, 0.066, { color: TONE.brassDark, id: 40 }, 30);
  numerals(mesh, face_, 0.95, 0.34, 0.07, { color: TONE.ink });
  for (let i = 0; i < 60; i++) {
    const t = (i * Math.PI) / 30;
    stroke(mesh, face_, Math.sin(t) * 1.16, Math.cos(t) * 1.16, Math.sin(t) * 1.23, Math.cos(t) * 1.23, i % 5 ? 0.015 : 0.045, 0.07, { color: TONE.ink, id: 41 });
  }
  hoop(mesh, face_, 0, 0.09, 0.07, 0.16, { color: TONE.brassLit, map: FINE_STROKES }, 12, { bevel: 0.03 });
  for (const { x, y, z } of DOORS) {
    const one = planeOf([x, y, z], face_.u, face_.v);
    stroke(mesh, one, 0, -0.3, 0, 0.3, 0.46, 0.035, { color: hex("#120c14"), id: 43 });
    for (const s of [-1, 1]) stroke(mesh, one, s * 0.27, -0.34, s * 0.27, 0.34, 0.08, 0.075, wood(TONE.woodLit, 1.1));
    stroke(mesh, one, -0.34, 0.35, 0.34, 0.35, 0.1, 0.085, wood(TONE.woodLit, 1.25));
    const at = on(one, 0, -0.38, 0.1);
    const sill = frameAt(mesh, ...at, HOUSE.deg * DEG);
    sill.box(0, 0, 0, 0.7, 0.07, 0.3, wood(TONE.woodLit, 1.15), { bevel: 0.02 });
  }
  // Weights like fir cones on their chains, from the eaves on either side.
  for (const [x, y] of [[-2.56, 2.5], [2.56, 3.3]] as const) {
    chain(mesh, f.at(x, 5.2, 0.1), f.at(x, y + 0.2, 0.1), 0.07, { color: TONE.brass });
    const [cx, cy, cz] = f.at(x, y - 0.45, 0.1);
    mesh.lathe(cx, cy, cz, [[0, 0], [0.09, 0.08], [0.13, 0.22], [0.12, 0.4], [0.07, 0.56], [0, 0.62]], { color: TONE.brassDark, map: FINE_STROKES }, 8);
  }
  sconce(site, HOUSE.deg + 11.8, 2.3, 15, 0.95, 8.5);
  sconce(site, HOUSE.deg - 16.5, 2.1, 15, 0.95, 8.5);
}
/** One leaf of a little door, hung at x = 0 and closing towards +x; it faces +z. */
export function littleLeaf(mesh: PaintMesh): void {
  const f = frameAt(mesh, 0, 0, 0, 0);
  f.box(0.112, -0.29, 0, 0.215, 0.58, 0.035, wood(TONE.teal, 1.35), { bevel: 0.012 });
  f.box(0.112, -0.2, 0.02, 0.12, 0.4, 0.02, wood(TONE.teal, 0.95));
  f.box(0.19, -0.02, 0.03, 0.035, 0.05, 0.03, { color: TONE.brassLit });
}

/** The gate behind the first fight hangs in a frame over the stair. */
function gantry({ mesh }: Site): void {
  const deg = TURN.grille;
  for (const [r, wide] of [[WIDE.r0 - 0.12, 0.34], [WIDE.r1 - 0.1, 0.24]] as const) {
    const f = frameAt(mesh, ...P(r, deg, 0), deg * DEG);
    for (const side of [-1, 1]) f.box(side * 0.2, -0.5, 0, 0.13, 6.7, wide, { color: scale(TONE.iron, 1.25), map: FINE_STROKES }, { bevel: 0.03 });
    f.box(0, -0.3, 0, 0.7, 0.36, wide + 0.2, { color: TONE.edge, skin: Skin.stone }, { bevel: 0.05 });
  }
  const top = frameAt(mesh, ...P(10.7, deg, 6.1), deg * DEG);
  top.box(0, 0, 0, 0.46, 0.42, 9, wood(TONE.wood), { bevel: 0.05 });
  for (const z of [-2.6, 2.6]) hoop(mesh, planeOf(top.at(0.3, 0.05, z), top.way(0, 0, 1), [0, 1, 0]), 0.1, 0.34, -0.06, 0.06, { color: TONE.brass, map: FINE_STROKES }, 16, { bevel: 0.03 });
}
export function grille(mesh: PaintMesh): void {
  const deg = TURN.grille;
  const f = frameAt(mesh, ...P(0, deg, 0), deg * DEG);
  const iron: Look = { color: scale(TONE.ironLit, 0.9), map: FINE_STROKES };
  const [r0, r1] = [WIDE.r0 + 0.08, WIDE.r1 - 0.1];
  for (let r = r0; r < r1; r += 0.47) {
    f.bar([0, 0.16, r], [0, 2.6, r], 0.028, iron, 5);
    const [x, y, z] = f.at(0, 0.02, r);
    mesh.lathe(x, y, z, [[0, 0], [0.05, 0.16], [0, 0.24]], { ...iron, color: TONE.edge }, 5);
  }
  for (const y of [0.42, 1.5, 2.56]) f.box(0, y, (r0 + r1) / 2, 0.05, 0.07, r1 - r0, { ...iron, color: TONE.iron });
}

// ---------- The wall of clocks ----------

/** How far the round lid of a clock reaches, whatever its case looks like. */
export const LID = 0.27;
function caseOf(site: Site, i: number): void {
  const { mesh, next } = site;
  const { deg, y } = CLOCKS[i]!;
  const plane = wallPlane(14.98, deg, y);
  const f = frameAt(mesh, ...P(14.98, deg, y), deg * DEG);
  // Here z runs into the wall, so a case stands from -0.3 to 0.
  const tone = [TONE.wood, TONE.woodLit, TONE.red, TONE.woodDark, TONE.teal, TONE.brassDark][(i * 5 + Math.floor(i / 4)) % 6]!;
  const look = wood(tone, 0.95 + next() * 0.35);
  const lit = wood(tone, 1.45);
  const rim: Look = { color: TONE.brass, map: FINE_STROKES };
  const kind = (i * 7 + 2 * Math.floor(i / 4)) % 5;
  if (kind === 0) {
    hoop(mesh, plane, 0, 0.42, 0, 0.24, look, 20, { bevel: 0.06 });
  } else if (kind === 1) {
    // A little house.
    f.box(0, -0.36, -0.13, 0.66, 0.66, 0.26, look, { bevel: 0.02 });
    for (const s of [-1, 1]) solid(mesh, [f.at(0, 0.44, -0.36), f.at(s * 0.52, 0.18, -0.36), f.at(s * 0.52, 0.18, 0), f.at(0, 0.44, 0)], [f.at(0, 0.52, -0.36), f.at(s * 0.52, 0.26, -0.36), f.at(s * 0.52, 0.26, 0), f.at(0, 0.52, 0)], lit);
    f.box(0, -0.44, -0.15, 0.78, 0.09, 0.3, lit, { bevel: 0.02 });
  } else if (kind === 2) {
    hoop(mesh, plane, 0, 0.46, 0, 0.2, look, 8, { bevel: 0.05 });
    hoop(mesh, plane, 0, 0.38, 0.2, 0.26, lit, 8, { bevel: 0.03 });
  } else if (kind === 3) {
    // Tall, with its own pendulum behind a pane.
    f.box(0, -0.52, -0.12, 0.58, 0.98, 0.24, look, { bevel: 0.03 });
    f.box(0, 0.42, -0.14, 0.7, 0.08, 0.3, lit, { bevel: 0.025 });
    f.box(0, -0.58, -0.14, 0.66, 0.08, 0.3, lit, { bevel: 0.025 });
    f.sheet([[-0.16, -0.48, -0.246], [0.16, -0.48, -0.246], [0.16, -0.3, -0.246], [-0.16, -0.3, -0.246]], [0, 0, -1], { color: hex("#1a1420") });
    hoop(mesh, planeOf(on(plane, 0.03, -0.39, 0.25), plane.u, plane.v), 0, 0.06, 0, 0.015, { color: TONE.brassLit, map: FINE_STROKES }, 10);
  } else {
    // Rays of brass.
    for (let k = 0; k < 16; k++) {
      const t = (k * Math.PI) / 8;
      stroke(mesh, plane, Math.sin(t) * 0.3, Math.cos(t) * 0.3, Math.sin(t) * (k % 2 ? 0.44 : 0.52), Math.cos(t) * (k % 2 ? 0.44 : 0.52), 0.1, 0.12, { ...rim, id: 60 }, 0.02);
    }
    hoop(mesh, plane, 0, 0.36, 0, 0.22, look, 18, { bevel: 0.05 });
  }
  hoop(mesh, plane, LID, LID + 0.055, 0.2, 0.31, { ...rim, color: scale(TONE.brass, 0.85 + next() * 0.4) }, 20, { bevel: 0.02 });
  disc(mesh, plane, 0, LID + 0.01, 0.268, { color: hex("#140d16"), map: FINE_STROKES }, 16);
  if (!CLOCKS[i]!.leads) return;
  // One that leads wears a crown of brass, and the bed for its ring of amber.
  hoop(mesh, plane, LID + 0.055, HEART.r1 + 0.03, 0.18, HEART.out, { ...rim, color: scale(TONE.brassDark, 0.8) }, 24, { bevel: 0.02 });
  for (const [t, high] of [[-0.5, 0.2], [-0.25, 0.24], [0, 0.34], [0.25, 0.24], [0.5, 0.2]] as const) stroke(mesh, plane, Math.sin(t) * 0.45, Math.cos(t) * 0.45, Math.sin(t) * (0.45 + high), Math.cos(t) * (0.45 + high), 0.12, 0.24, { ...rim, color: TONE.brassLit, id: 61 }, 0.015);
}
/** The ring of amber around the face of a clock that leads: from where to where, and how far out from the wall. */
export const HEART = { r0: 0.345, r1: 0.45, out: 0.3 } as const;
/** The lid of a clock: its face, with a hinge at its left and its middle at 0. It faces +z. */
export function lid(mesh: PaintMesh): void {
  const plane = planeOf([0, 0, 0], [1, 0, 0], [0, 1, 0]);
  hoop(mesh, plane, 0, LID - 0.005, -0.02, 0.012, { color: TONE.cream, map: FINE_STROKES }, 18);
  disc(mesh, plane, LID - 0.035, LID - 0.012, 0.018, { color: TONE.ink }, 18);
  for (let i = 0; i < 12; i++) {
    const t = (i * Math.PI) / 6;
    stroke(mesh, plane, Math.sin(t) * 0.16, Math.cos(t) * 0.16, Math.sin(t) * 0.215, Math.cos(t) * 0.215, i % 3 ? 0.016 : 0.034, 0.018, { color: TONE.ink, id: 9 });
  }
}
export const MASTER = { deg: -327.4, y: Y.gallery + 6.05, r: 14.98, size: 0.62 } as const;

const WALL = hex("#46304a");
function gallery(site: Site): void {
  const { mesh, next } = site;
  const [from, to] = [TURN.gallery[0], TURN.gallery[1]];
  const [low, high] = [Y.gallery, Y.attic - 0.55];
  for (let d = from; d > to + 0.4; d -= 1.35) {
    const f = frameAt(mesh, ...P(15.06, d - 0.67, low), (d - 0.67) * DEG);
    const tone = mixTone(TONE.wood, TONE.warm, next() * 0.5);
    f.box(0, 0, 0, 0.35, 1.05, 0.1, wood(TONE.board, 1.25 + next() * 0.35), { bevel: 0.018, skip: "0" });
    // Dark, and more plum than brown: clocks and cuckoos have to stand out against it.
    f.box(0, 1.1, 0.02, 0.35, high - low - 1.1, 0.08, wood(mixTone(tone, WALL, 0.72), 0.8 + next() * 0.32), { bevel: 0.014, skip: "0" });
  }
  for (const [y, h, out] of [[0, 0.16, 0.12], [1.02, 0.12, 0.14], [high - low - 0.24, 0.24, 0.2]] as const) {
    for (let d = from; d > to + 0.5; d -= 5) wedge5(mesh, d, d - 4.95, 15.1 - out, low + y, h);
  }
  // Beams under the ceiling, with a post at the wall each.
  for (let d = from - 3.4; d > to; d -= 14.4) {
    if (Math.abs(d + 327.4) < 5) continue;
    const f = frameAt(mesh, ...P(0, d, 0), d * DEG);
    // Where the ledge runs above, none stands out into the way of the pendulum, but for the one with a lantern.
    const r0 = d + 360 > LEDGE.to + 6 && d + 360 < LEDGE.from ? LEDGE.r0 - 0.7 : WIDE.r0 + 0.4;
    f.box(0, high - 0.36, (r0 + 15.1) / 2, 0.3, 0.34, 15.1 - r0, wood(TONE.woodDark, 1.3), { bevel: 0.04 });
  }
  for (let i = 0; i < CLOCKS.length; i++) caseOf(site, i);
  // One dial among them is the master of all.
  const plane = wallPlane(MASTER.r, MASTER.deg, MASTER.y);
  hoop(mesh, plane, 0, MASTER.size + 0.2, 0, 0.2, wood(TONE.woodDark, 1.5), 28, { bevel: 0.06 });
  hoop(mesh, plane, MASTER.size, MASTER.size + 0.1, 0.18, 0.32, { color: TONE.brassLit, map: FINE_STROKES }, 28, { bevel: 0.03 });
  disc(mesh, plane, 0, MASTER.size, 0.22, { color: scale(TONE.cream, 1.05), map: FINE_STROKES }, 28);
  numerals(mesh, plane, MASTER.size * 0.78, 0.17, 0.23, { color: TONE.ink }, 1.2);
  // The middle one hangs clear of the pendulum.
  for (const [r, d] of [[9.6, -300.5], [12.6, (NOTCH.from + NOTCH.to) / 2 + 3], [9.6, -351]] as const) onChain(site, r, d, low + 3.6, high, 0.62, 1.5);
}
/** A straight piece of a moulding along the wall. */
function wedge5(mesh: PaintMesh, a: number, b: number, r: number, y: number, high: number): void {
  stone(mesh, [P(r, a, y), P(r + 0.3, a, y), P(r + 0.3, b, y), P(r, b, y)], [P(r, a, y + high), P(r + 0.3, a, y + high), P(r + 0.3, b, y + high), P(r, b, y + high)], wood(TONE.woodDark, 1.5), { bevel: 0.03 });
}

/** The way out of the gallery leads through the case of a grandfather clock. */
function greatCase(site: Site): void {
  const { mesh, next } = site;
  const deg = TURN.doors;
  const f = frameAt(mesh, ...P(0, deg, Y.gallery), deg * DEG);
  const [r0, r1] = [WIDE.r0, STAIR.r1];
  for (let r = r0 + 0.2; r < STAIR.r0 - 0.1; r += 0.4) f.box(0, 0, r, 0.18, 3.6, 0.385, wood(TONE.wood, 0.85 + next() * 0.3), { bevel: 0.02 });
  for (const side of [-1, 1]) {
    f.box(side * 0.12, 0.35, 7.75, 0.06, 2.5, 1.5, wood(TONE.woodDark, 1.35), { bevel: 0.02 });
    f.box(side * 0.12, 0, 7.75, 0.12, 0.28, 2.5, wood(TONE.woodDark, 1.5), { bevel: 0.03 });
  }
  for (const r of [r0 - 0.02, STAIR.r0 - 0.16, r1 - 0.02]) {
    f.box(0, 0, r, 0.44, 3.9, 0.3, wood(TONE.woodDark, 1.5), { bevel: 0.05 });
    for (const y of [0.15, 3.3]) f.box(0, y, r, 0.56, 0.2, 0.42, { color: TONE.brass, map: FINE_STROKES }, { bevel: 0.05 });
  }
  f.box(0, 3.62, 10.75, 0.56, 0.36, 8.9, wood(TONE.woodDark, 1.6), { bevel: 0.07 });
  f.box(0, 3.98, 10.75, 0.4, 0.14, 8.6, { color: TONE.brass, map: FINE_STROKES }, { bevel: 0.03 });
  // Its head: a round of wood with the face, and scrolls that lean on it.
  for (let i = 0; i < 9; i++) {
    const z = 10.2 + i * 0.45;
    const top = Math.sqrt(Math.max(0, 1 - ((z - 12) / 2.05) ** 2)) * 1.55 + 0.35;
    f.box(0, 4.1, z, 0.36, top, 0.435, wood(TONE.wood, 0.9 + next() * 0.3), { bevel: 0.03 });
  }
  for (const side of [-1, 1]) {
    const plane = planeOf(f.at(side * 0.2, 5, 12), f.way(0, 0, -side), [0, 1, 0]);
    hoop(mesh, plane, 0.82, 1, -0.02, 0.12, { color: TONE.brassLit, map: FINE_STROKES }, 28, { bevel: 0.04 });
    disc(mesh, plane, 0, 0.84, 0.02, { color: TONE.cream, map: FINE_STROKES }, 28);
    numerals(mesh, plane, 0.64, 0.24, 0.03, { color: TONE.ink });
    stroke(mesh, plane, 0, -0.1, 0.28, 0.42, 0.07, 0.05, { color: TONE.ink }, 0.02);
    stroke(mesh, plane, 0, -0.1, -0.14, 0.62, 0.05, 0.06, { color: TONE.ink }, 0.015);
    for (const z of [-3.3, 2.5]) {
      const scroll = planeOf(f.at(side * 0.16, 4.45, 12 + z), f.way(0, 0, -side), [0, 1, 0]);
      hoop(mesh, scroll, 0.16, 0.4, -0.05, 0.1, wood(TONE.woodLit, 1.1), 16, { bevel: 0.04 });
      hoop(mesh, scroll, 0, 0.1, -0.05, 0.14, { color: TONE.brass, map: FINE_STROKES }, 10, { bevel: 0.03 });
    }
  }
}
/** A leaf of the great case in the metres of its hinge, 2.96 m wide towards `way` along z. Together they show a pendulum behind glass. */
export function caseLeaf(mesh: PaintMesh, way: 1 | -1): void {
  const f = frameAt(mesh, 0, 0, 0, 0);
  const z = (v: number): number => v * way;
  const wide = 2.94;
  const dark = wood(TONE.woodDark, 1.5);
  f.box(0, 0.04, z(wide / 2), 0.1, 3.5, wide - 0.02, { color: hex("#1c1a30"), glow: 0.12 });
  for (const v of [0.14, wide - 0.13]) f.box(0, 0.02, z(v), 0.18, 3.55, 0.26, dark, { bevel: 0.03 });
  for (const [y, h] of [[0.02, 0.55], [3.25, 0.32]] as const) f.box(0, y, z(wide / 2), 0.17, h, wide - 0.1, dark, { bevel: 0.03 });
  for (const side of [-1, 1]) {
    // As one looks at this side, its hinge lies at x = 0 and the pane goes on towards `right`.
    const plane = planeOf([side * 0.056, 0, 0], [0, 0, -side], [0, 1, 0]);
    const right = -side * way;
    const brass: Look = { color: TONE.brass, map: FINE_STROKES };
    const line = (x0: number, y0: number, x1: number, y1: number, w: number, out: number, look: Look): void => stroke(mesh, plane, right * x0, y0, right * x1, y1, w, out, look);
    // Behind the glass: the back of the case, the rod with its bob, and two weights on their cords.
    for (let i = 0; i < 6; i++) line(0.47 + i * 0.4, 0.57, 0.47 + i * 0.4, 3.25, 0.37, 0.001, { color: scale(TONE.woodDark, 0.62 + ((i * 5) % 3) * 0.14), skin: Skin.wood, id: mesh.freshId() });
    line(2.05, 3.25, 2.05, 1.35, 0.06, 0.004, { ...brass, color: TONE.brassLit });
    disc(mesh, plane, 0, 0.42, 0.006, brass, 22, 0, Math.PI * 2, right * 2.05, 1.2);
    disc(mesh, plane, 0.28, 0.34, 0.008, { ...brass, color: TONE.brassLit }, 22, 0, Math.PI * 2, right * 2.05, 1.2);
    disc(mesh, plane, 0, 0.09, 0.008, { ...brass, color: TONE.brassDark }, 10, 0, Math.PI * 2, right * 2.05, 1.2);
    for (const [x, y] of [[0.68, 1.5], [1.18, 0.95]] as const) {
      line(x, 3.25, x, y + 0.8, 0.03, 0.004, { ...brass, color: TONE.brassDark });
      line(x, y + 0.8, x, y, 0.26, 0.005, brass);
      line(x - 0.05, y + 0.76, x - 0.05, y + 0.04, 0.06, 0.007, { ...brass, color: TONE.brassLit });
      for (const v of [0.04, 0.74]) line(x - 0.16, y + v, x + 0.16, y + v, 0.07, 0.008, { ...brass, color: TONE.brassDark });
    }
    // The glass itself is only seen where the lanterns shine back from it.
    for (const [x, y, long, w] of [[0.5, 2.1, 0.8, 0.07], [0.68, 2.2, 0.55, 0.035], [2.35, 0.75, 0.5, 0.05]] as const) line(x, y, x + long * 0.35, y + long, w, 0.012, { color: hex("#6f7db0"), id: mesh.freshId() });
    for (const x of [1.42]) f.box(side * 0.07, 0.5, z(x), 0.05, 2.8, 0.09, dark, { bevel: 0.015 });
    f.box(side * 0.07, 2.34, z(wide / 2), 0.05, 0.09, wide - 0.3, dark, { bevel: 0.015 });
    hoop(mesh, planeOf([side * 0.09, 1.55, z(wide - 0.13)], [0, 0, -side], [0, 1, 0]), 0.05, 0.09, 0, 0.05, { color: TONE.brassLit, map: FINE_STROKES }, 10);
  }
}

// ---------- The works ----------

/** What the three wheels turn on. */
function axles(site: Site): void {
  const { mesh, next } = site;
  const iron: Look = { color: scale(TONE.ironLit, 0.85), map: FINE_STROKES };
  const arm = (deg: number, r0: number, r1: number, y: number, wide: number, high: number): void => {
    const f = frameAt(mesh, ...P(0, deg, y), deg * DEG);
    f.box(0, -high, (r0 + r1) / 2, wide, 0.09, r1 - r0, { ...iron, color: TONE.ironLit }, { bevel: 0.02 });
    f.box(0, -0.09, (r0 + r1) / 2, wide, 0.09, r1 - r0, { ...iron, color: TONE.ironLit }, { bevel: 0.02 });
    f.box(0, -high, (r0 + r1) / 2, wide * 0.35, high, r1 - r0, { ...iron, color: TONE.iron });
    for (let r = r0 + 0.5; r < r1; r += 1) f.box(0, -high * 0.8, r, wide * 0.7, high * 0.6, 0.06, { ...iron, color: scale(TONE.iron, 1.3) });
    f.box(0, -high - 0.3, r1 - 0.05, wide * 1.6, high + 0.6, 0.2, { color: stoneTone(next, TONE.step), skin: Skin.stone }, { bevel: 0.05 });
  };
  for (const [deg, r] of [[-112, 9], [-173, 9], [-247, 8.5]] as const) {
    const big = deg === -247;
    const [x, , z] = P(r, deg, 0);
    arm(deg, r - 0.5, 16, Y.gears - 1.25, big ? 0.7 : 0.5, big ? 0.7 : 0.5);
    const w = big ? 0.5 : 0.3;
    mesh.lathe(x, Y.gears - 2.3, z, [[0, 0], [w * 0.8, 0.05], [w, 0.3], [w, 0.75], [w * 1.5, 0.82], [w * 1.5, 1.1], [w * 0.9, 1.16], [w * 0.9, 1.9]], { ...iron, color: TONE.brassDark }, 14);
  }
  // Above the third wheel its axle runs in a beam from the wall.
  arm(-247, 7.9, 15.1, Y.gears + 4.7, 0.5, 0.6);
  const [x, , z] = P(8.5, -247, 0);
  mesh.lathe(x, Y.gears + 3.98, z, [[0.8, 0], [0.8, 0.04], [0.4, 0.1], [0.4, 1.0], [0.24, 1.06], [0.24, 1.3], [0, 1.4]], { ...iron, color: TONE.brass }, 16);
  // Where he steps over, a greater lantern hangs from the wall: at the plank and at the balcony.
  for (const deg of [-436.5, -298]) {
    const y = Y.gears + 2.75;
    mesh.bar(P(15, deg, y), P(13.7, deg, y + 0.1), 0.045, iron);
    mesh.bar(P(15, deg, y - 0.75), P(14, deg, y + 0.05), 0.03, iron);
    hoop(mesh, planeOf(P(14.45, deg, y - 0.18), P(1, deg, 0), [0, 1, 0]), 0.09, 0.15, -0.02, 0.02, iron, 12);
    frameAt(mesh, ...P(14.96, deg, y - 0.9), deg * DEG).box(0, 0, 0, 0.24, 1.1, 0.08, { ...iron, color: TONE.iron }, { bevel: 0.02 });
    hang(site, P(13.75, deg, y + 0.08), 0.62, 1.1, 9.5);
  }
}
/** How a wheel's teeth stand so that they meet those of the next. */
const TEETH = 23;
const STEP_DEG = 360 / TEETH;
export const COGS = {
  a: { teeth: TEETH, first: MEET.ab }, b: { teeth: TEETH, first: MEET.ab + 180 + STEP_DEG / 2 },
  c: { teeth: 30, first: ((): number => {
    // Where b has a tooth at the place where they meet, c must have a gap, and the other way about: they turn against each other.
    const beside = ((((MEET.bc - (MEET.ab + 180 + STEP_DEG / 2)) / STEP_DEG) % 1) + 1) % 1;
    return MEET.bc + 180 + (beside + 0.5) * 12;
  })() },
} as const;
/** What a founder's file and three hundred years have done to a plate: grooves around it, a tread for boots, bolts, and green where the wet stands. All of it lies on the metal. */
function chased(mesh: PaintMesh, r0: number, r1: number, deg: number, half: number, seed: number): void {
  const next = random(seed);
  const line = (tone: Rgb, id: number): Look => ({ color: tone, map: FINE_STROKES, id });
  const [dark, lit, green] = [line(scale(TONE.brassDark, 0.55), 171), line(scale(TONE.brassLit, 0.86), 172), line(mixTone(TONE.brassDark, TONE.teal, 0.62), 173)];
  const lies = (a: number, b: number, from: number, to: number, y: number, look: Look): void => {
    const n = Math.max(1, Math.round(((to - from) * b * DEG) / 0.5));
    for (let i = 0; i < n; i++) {
      const [p, q] = [from + ((to - from) * i) / n, from + ((to - from) * (i + 1)) / n];
      face(mesh, [P(a, p, y), P(b, p, y), P(b, q, y), P(a, q, y)], [0, 1, 0], look);
    }
  };
  const [from, to, mid] = [deg - half, deg + half, (r0 + r1) / 2];
  for (const [r, wide] of [[r0 + 0.2, 0.035], [r1 - 0.2, 0.035], [mid - 0.14, 0.02], [mid + 0.14, 0.02]] as const) {
    lies(r, r + wide, from + 1.4, to - 1.4, 0.004, dark);
    lies(r + wide, r + wide + 0.014, from + 1.4, to - 1.4, 0.004, lit);
  }
  // Between the grooves lean short ridges, this way on the one ring and that way on the other.
  for (const [a, b, lean] of [[r0 + 0.32, mid - 0.2, 1], [mid + 0.22, r1 - 0.28, -1]] as const) {
    const n = Math.round(((to - from) * mid * DEG) / 0.13);
    for (let i = 1; i < n - 1; i++) {
      if (next() < 0.06) continue;
      const d = from + ((to - from) * i) / n;
      const slant = lean * 1.6;
      // Each ridge has its light on the one side and its shadow on the other.
      for (const [p, q, look] of [[-0.3, 0, lit], [0, 0.42, dark]] as const) face(mesh, [P(a, d + p, 0.006), P(b, d + p + slant, 0.006), P(b, d + q + slant, 0.006), P(a, d + q, 0.006)], [0, 1, 0], look);
    }
  }
  for (let i = 0; i <= 12; i++) for (const r of [r0 + 0.1, r1 - 0.1]) {
    const [x, , z] = P(r, from + 1.6 + ((to - from - 3.2) * i) / 12, 0);
    mesh.lathe(x, 0, z, [[0.042, 0], [0.034, 0.012], [0, 0.016]], i % 3 ? lit : dark, 6);
  }
  for (let i = 0; i < 9; i++) {
    const [d, r, far] = [from + 2 + next() * (to - from - 4), next() < 0.5 ? r0 + 0.02 : r1 - 0.24, 0.1 + next() * 0.12];
    lies(r, r + far, d, Math.min(to - 0.5, d + 1.5 + next() * 4), 0.0025, green);
  }
}
/** A wheel that carries four plates to ride on, in the metres of its mover. */
export function rideWheel(site: Site, which: "a" | "b"): void {
  const { mesh, next } = site;
  const { r, r0 } = WHEELS[which];
  const plane = floorPlane([0, -0.3, 0], 0);
  // A sheet's angles run clockwise from above, and headings the other way round.
  cog(mesh, plane, { teeth: COGS[which].teeth, r: r - 0.02, tall: 0.42, rim: 3.5, thick: 0.42, spokes: 6, hub: 0.95, first: -COGS[which].first * DEG, tone: scale(TONE.brass, 0.72) });
  const middle = which === "a" ? MEET.ab : MEET.ab + 180;
  // Slots cast into the spokes, and a ring of bolts about the hub.
  for (let i = 0; i < 6; i++) {
    const t = -COGS[which].first * DEG + (i * Math.PI) / 3;
    const [s, c] = [Math.sin(t), Math.cos(t)];
    stroke(mesh, plane, s * 1.2, c * 1.2, s * 2.42, c * 2.42, 0.26, 0.006, { color: scale(TONE.brassLit, 0.8), map: FINE_STROKES, id: 174 }, 0.2);
    stroke(mesh, plane, s * 1.24, c * 1.24, s * 2.38, c * 2.38, 0.2, 0.012, { color: scale(TONE.brassDark, 0.5), map: FINE_STROKES, id: 175 }, 0.14);
    for (const turn of [t + 0.26, t + 0.78]) disc(mesh, plane, 0, 0.05, 0.014, { color: TONE.brassLit, map: FINE_STROKES, id: 176 }, 7, 0, Math.PI * 2, Math.sin(turn) * 0.8, Math.cos(turn) * 0.8);
  }
  disc(mesh, plane, 0.62, 0.66, 0.012, { color: scale(TONE.brassDark, 0.5), map: FINE_STROKES, id: 177 }, 28);
  disc(mesh, plane, 0.9, 0.93, 0.012, { color: scale(TONE.brassLit, 0.85), map: FINE_STROKES, id: 178 }, 28);
  for (let i = 0; i < 4; i++) {
    const deg = middle + i * 90;
    const [from, to] = [deg - 33, deg + 33];
    const n = 6;
    for (let k = 0; k < n; k++) for (let j = 0; j < 2; j++) {
      const [a, b] = [r0 + ((r - 0.04 - r0) * j) / 2, r0 + ((r - 0.04 - r0) * (j + 1)) / 2];
      wedgeAt(mesh, a + 0.012, b - 0.012, from + ((to - from) * k) / n + 0.25, from + ((to - from) * (k + 1)) / n - 0.25, 0, 0.16, scale(mixTone(TONE.brass, k % 2 ? TONE.brassDark : TONE.stone, 0.22 + next() * 0.24), 0.86 + next() * 0.26));
    }
    chased(mesh, r0, r - 0.04, deg, 33, 640 + i + (which === "a" ? 0 : 9));
    // A raised border with rivets, and stays down to the wheel.
    for (const [a, b] of [[r0 - 0.05, r0 + 0.07], [r - 0.12, r - 0.01]] as const) wedgeAt(mesh, a, b, from, to, 0.035, 0.3, TONE.brassLit);
    for (const d of [from + 1.2, to - 1.2]) wedgeAt(mesh, r0, r - 0.05, d - 0.9, d + 0.9, 0.03, 0.3, TONE.brassLit);
    for (const d of [from + 8, to - 8]) {
      const [x, y, z] = P(3.05, d, -0.62);
      mesh.lathe(x, y, z, [[0.16, 0], [0.12, 0.1], [0.12, 0.5]], { color: TONE.brassDark, map: FINE_STROKES }, 8);
    }
  }
}
function wedgeAt(mesh: PaintMesh, r0: number, r1: number, d0: number, d1: number, y: number, thick: number, color: Look["color"]): void {
  const n = Math.max(1, Math.round((d1 - d0) / 11));
  for (let i = 0; i < n; i++) {
    const [a, b] = [d0 + ((d1 - d0) * i) / n, d0 + ((d1 - d0) * (i + 1)) / n];
    stone(mesh, [P(r0, a, y - thick), P(r1, a, y - thick), P(r1, b, y - thick), P(r0, b, y - thick)], [P(r0, a, y), P(r1, a, y), P(r1, b, y), P(r0, b, y)], { color, map: FINE_STROKES }, { bevel: 0.022, edge: 1.4 });
  }
}
/** The third wheel: a whole floor of brass with an axle in its middle and three spindles for cover. */
export function fightWheel(site: Site, cover: readonly { deg: number; r: number }[]): void {
  const { mesh, next } = site;
  const { r } = WHEELS.c;
  const plane = floorPlane([0, -0.3, 0], 0);
  cog(mesh, plane, { teeth: COGS.c.teeth, r: r - 0.02, tall: 0.44, rim: 4.9, thick: 0.42, spokes: 8, hub: 1.5, first: -COGS.c.first * DEG, tone: scale(TONE.brass, 0.72) });
  const calm = mixTone(TONE.brass, TONE.stone, 0.42);
  for (const [a, b, n, k] of [[0.8, 2.1, 8, 0.8], [2.1, 3.85, 14, 0.92], [3.85, 5.66, 20, 0.84]] as const) {
    for (let i = 0; i < n; i++) wedgeAt(mesh, a + 0.012, b - 0.012, (i * 360) / n + 0.35, ((i + 1) * 360) / n - 0.35, 0, 0.18, scale(calm, k * (0.92 + next() * 0.18)));
  }
  wedgeAt(mesh, 5.68, r - 0.01, 0, 360, 0.02, 0.3, TONE.brassLit);
  // Bolts around the seams, and the maker's lines.
  for (const [far, n] of [[2.1, 12], [3.85, 24], [5.4, 30]] as const) for (let i = 0; i < n; i++) {
    const [x, , z] = P(far, (i * 360) / n + 3, 0);
    mesh.lathe(x, 0, z, [[0.07, 0], [0.055, 0.02], [0, 0.026]], { color: TONE.brassLit, map: FINE_STROKES }, 6);
  }
  mesh.lathe(0, 0, 0, [[0.86, 0], [0.86, 0.16], [0.78, 0.24], [0.6, 0.3], [0.6, 1], [0.72, 1.06], [0.72, 1.26], [0.56, 1.32], [0.5, 2.7], [0.74, 2.8], [0.74, 3.1], [0.5, 3.2], [0.5, 4]], { color: scale(TONE.brass, 0.95), map: FINE_STROKES }, 18);
  for (let i = 0; i < 6; i++) {
    const [x, , z] = P(0.64, i * 60, 0);
    mesh.lathe(x, 0.24, z, [[0.09, 0], [0.09, 0.08], [0, 0.1]], { color: TONE.brassLit, map: FINE_STROKES }, 6);
  }
  for (const { deg, r: far } of cover) {
    const [x, , z] = P(far, deg, 0);
    // A drum with its spring wound round it.
    mesh.lathe(x, 0, z, [[0.62, 0], [0.62, 0.12], [0.5, 0.17], [0.5, 1.12], [0.62, 1.17], [0.62, 1.34], [0.54, 1.38], [0.2, 1.4], [0.2, 1.5], [0, 1.52]], { color: TONE.brass, map: FINE_STROKES }, 16);
    for (let k = 0; k < 6; k++) mesh.lathe(x, 0.24 + k * 0.145, z, [[0.5, 0], [0.555, 0.03], [0.555, 0.08], [0.5, 0.11]], { color: k % 2 ? TONE.ironLit : TONE.slateLit, map: FINE_STROKES }, 16);
    for (let k = 0; k < 6; k++) {
      const p = P(0.45, k * 60, 0);
      mesh.lathe(x + p[0], 1.37, z + p[2], [[0.05, 0], [0.05, 0.05], [0, 0.06]], { color: TONE.brassLit, map: FINE_STROKES }, 6);
    }
  }
}

/** Where the chains of the hanging stair go up to. */
export const ANCHORS: readonly number[] = [Y.gallery - 0.62, Y.attic - 0.6, Y.attic - 0.6];
function anchors({ mesh }: Site): void {
  for (const [i, { x, z }] of CHAINS.entries()) {
    const y = ANCHORS[i]!;
    mesh.lathe(x, y - 0.34, z, [[0.1, 0], [0.16, 0.05], [0.16, 0.2], [0.34, 0.26], [0.34, 0.36]], { color: TONE.iron, map: FINE_STROKES }, 10);
  }
}

// ---------- The dial ----------

function dial(site: Site): void {
  const { mesh } = site;
  // Twelve is where he looks as he comes down.
  const plane = floorPlane([0, Y.dial, 0], (TURN.foot - 9 + 180) * DEG);
  const iron: Look = { color: hex("#2c2030"), map: FINE_STROKES };
  const ringOf = (r0: number, r1: number, out: number, n = 72, more: Partial<Look> = {}): void => disc(mesh, plane, r0, r1, out, { ...iron, ...more }, n);
  hoop(mesh, plane, DIAL.r - 0.02, DIAL.r + 0.36, -0.2, 0.045, { color: TONE.brassDark, map: FINE_STROKES }, 72, { bevel: 0.03 });
  ringOf(12.24, 12.4, 0.012);
  ringOf(9.55, 9.75, 0.012);
  ringOf(5.3, 5.42, 0.012, 48);
  ringOf(2.1, 2.2, 0.012, 32);
  for (let i = 0; i < 60; i++) {
    const t = (i * Math.PI) / 30;
    const [s, c] = [Math.sin(t), Math.cos(t)];
    stroke(mesh, plane, s * 12.4, c * 12.4, s * 13, c * 13, i % 5 ? 0.08 : 0.3, 0.012, { ...iron, id: 21 });
    // The leads between the panes run on inwards.
    if (i % 5 === 0) stroke(mesh, plane, s * 2.2, c * 2.2, s * 9.55, c * 9.55, 0.05, 0.01, { ...iron, id: 22 });
  }
  numerals(mesh, plane, 11, 1.72, 0.014, iron, 1.15);
  tracery(mesh, plane);
}
/** Thin work in pewter between the leads, cool so that nobody takes it for embers: pointed arches with a star in each, a rose around the axle, and a track of dots for the minutes. */
function tracery(mesh: PaintMesh, plane: Plane): void {
  const lead: Look = { color: hex("#251a2a"), map: FINE_STROKES, id: 181 };
  const [pewter, pale]: readonly [Look, Look] = [{ color: hex("#4d5f86"), map: FINE_STROKES, id: 182 }, { color: hex("#62789c"), map: FINE_STROKES, id: 183 }];
  const at = (t: number, r: number): readonly [number, number] => [Math.sin(t) * r, Math.cos(t) * r];
  /** A line through places given as angle and distance: pewter on a wider bed of lead. */
  const line = (points: readonly (readonly [number, number])[], wide: number): void => points.slice(1).forEach((to, i) => {
    const [a, b] = [at(...points[i]!), at(...to)];
    stroke(mesh, plane, ...a, ...b, wide + 0.05, 0.0105, lead);
    stroke(mesh, plane, ...a, ...b, wide, 0.0125, pewter);
  });
  const star = (t: number, r: number, size: number, points: number): void => {
    const [cx, cy] = at(t, r);
    for (let i = 0; i < points; i++) {
      const a = t + (i / points) * Math.PI * 2;
      const [x, y] = [cx + Math.sin(a) * size, cy + Math.cos(a) * size];
      stroke(mesh, plane, cx, cy, x, y, size * 0.34, 0.0135, i % 2 ? pewter : pale, 0.01);
    }
  };
  const each = Math.PI / 6;
  for (let i = 0; i < 12; i++) {
    const t = i * each;
    const arch = (r0: number, r1: number, half: number): void => {
      for (const s of [-1, 1]) line(Array.from({ length: 13 }, (_, k): readonly [number, number] => [t + each / 2 + s * half * (1 - (k / 12) ** 2.4), r0 + ((r1 - r0) * k) / 12]), 0.045);
    };
    arch(5.7, 9.3, each * 0.42);
    arch(5.7, 8.3, each * 0.26);
    star(t + each / 2, 6.75, 0.52, 8);
    star(t, 8.75, 0.2, 4);
    // The rose: petals from the inner ring to the next.
    for (const s of [-1, 1]) line(Array.from({ length: 8 }, (_, k): readonly [number, number] => [t + s * each * 0.5 * Math.sin((k / 7) * Math.PI), 2.35 + (2.75 * k) / 7]), 0.05);
    star(t + each / 2, 4.75, 0.17, 4);
  }
  for (const [r, wide] of [[9.42, 0.035], [5.56, 0.035], [5.16, 0.035], [12.16, 0.045]] as const) disc(mesh, plane, r - wide / 2, r + wide / 2, 0.0125, pewter, 72);
  for (let i = 0; i < 120; i++) if (i % 10) disc(mesh, plane, 0, i % 2 ? 0.035 : 0.055, 0.0125, pale, 6, 0, Math.PI * 2, ...at((i * Math.PI) / 60, 9.92));
}

/** Light from below: what the glass throws up into the tower. */
function glow(site: Site): void {
  const up: Vec3[] = [[0, Y.dial + 0.15, 0], ...Array.from({ length: 9 }, (_, i) => P(10.6, i * 40, Y.dial + 0.4))];
  for (const [i, at] of up.entries()) throwLight(site, at, i % 2 ? "#ff4a18" : "#ff6a26", i ? 1.25 : 0.8, i ? 10.5 : 13, 17, true);
}

/** The bar over the last hatch: a lamp in it for each beat that he has to hold the stair. */
export const TALLY = { deg: TURN.hatch, y: Y.hanging + 3.3, r0: 13.15, r1: 15.65 } as const;

export function rooms(site: Site): void {
  const { mesh, next } = site;
  const bar = frameAt(mesh, ...P((TALLY.r0 + TALLY.r1) / 2, TALLY.deg, TALLY.y - 0.16), TALLY.deg * DEG);
  bar.box(0, 0, 0, 0.3, 0.32, TALLY.r1 - TALLY.r0 + 0.35, { color: scale(TONE.iron, 1.2), map: FINE_STROKES }, { bevel: 0.04 });
  hut(site);
  house(site);
  gantry(site);
  gallery(site);
  greatCase(site);
  axles(site);
  anchors(site);
  dial(site);
  glow(site);
  for (const { deg, y, r } of NICHES) candles(site, P(r + 0.24, deg, y + 0.01), 2 + Math.floor(next() * 3), 0.62, 6.5);
  // Lanterns along the way.
  // Along the ledge they hang high, as he is seen from close to the wall there.
  for (const [deg, y] of [[47, 3.9], [16, 3.9], [-18, 2.6]] as const) sconce(site, deg, y);
  for (const [deg, y] of [[-95, 0.6], [-118, -0.4], [-140, -1], [-172.4, -0.2], [-213, -1.1], [-235, -2.4], [-262, -3.8], [-283, -4.9]] as const) sconce(site, deg, y);
  for (const [deg, y] of [[-386, -6.1], [-412, -7.7], [-122, -9.4], [-160, -9.4], [-204, -9.4], [-231, -9.4], [-276, -9.4], [-318, -9.8], [-335, -10.8]] as const) sconce(site, deg, y);
  for (const deg of [-343.6, -354, -366, -378, -391]) sconce(site, deg, -11.35, 16, 0.85, 8);
  // Before the door that leads out, and beside the one through which he comes back.
  for (const [deg, y] of [[-405, -11.8], [-412.6, -12.5], [-427.6, -12.6], [-489.5, -19.3]] as const) sconce(site, deg, y, 16, 0.95, 8);
  for (const deg of [-497, -520, -558, -594, -632, -672, -710]) candles(site, P(15.55, deg, Y.dial), 3 + Math.floor(next() * 3), 0.6, 7);
  // Burnt down along the edge of the ways, where nobody treads.
  for (const [r, deg, y] of [[14.3, -11.5, Y.attic], [6.8, -57, Y.attic], [9.1, -137, Y.landing], [6.75, -168, Y.landing], [6.7, -200, Y.landing], [6.8, -296, Y.gallery], [6.7, -340, Y.gallery], [14.5, -441, Y.gears], [14.6, -307.6, Y.gears], [15.4, -400.5, Y.hanging], [14.6, 38, Y.attic], [14.6, 62, Y.attic]] as const) candles(site, P(r, deg, y + 0.01), 3 + Math.floor(next() * 3), 0.55, 6.5);
  // Wheels that were taken out of the works once lean on the walls and lie on the ledges.
  const spare = (deg: number, y: number, size: number, lean: number, r: number, tone = TONE.brass): void => {
    const base = wallPlane(r, deg, y);
    const v: Vec3 = [-base.n[0] * lean, Math.sqrt(1 - lean * lean), -base.n[2] * lean];
    const plane = planeOf(on(base, 0, size * Math.sqrt(1 - lean * lean), size * lean + 0.1), base.u, v);
    cog(mesh, plane, { teeth: Math.round(size * 18), r: size * 0.94, tall: size * 0.12, rim: size * 0.68, thick: 0.1, spokes: 5, hub: size * 0.2, first: next(), tone });
  };
  spare(-7.5, Y.attic, 0.55, 0.2, 14.95);
  spare(-131, Y.landing, 0.62, 0.22, 14.95, TONE.rust);
  spare(-211.6, Y.landing, 0.8, 0.2, 14.95);
  spare(-438, Y.gears, 0.7, 0.2, 14.95, TONE.brassDark);
}
