import * as THREE from "three";
import { DEG, DOORWAYS, TORN, TOWER } from "../../../src/levels/places/stairwell-plan";
import { BUTTRESS, BUTTRESSES, CRADLE, GUST, OUT } from "../../../src/levels/places/stairwell-under-plan";
import { isInLee } from "../../../src/levels/places/stairwell-under-rules";
import { S } from "../../../src/levels/places/stairwell-way";
import { lantern } from "../../../src/ui/campaign/town/buildings";
import { FINE_STROKES, hex, type Look, type PaintMesh, scale, Skin, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { chain, disc, face, type Four, frameAt, hoop, mixTone, on, P, planeOf, type Site, solid, stone, stoneTone, stroke, throwLight, TONE, WARM, wedge } from "./stairwell-kit";
import { type Maker, type Moving, railing, upright } from "./stairwell-mason";
import { HOLES, opening, widthAt } from "./stairwell-walls";
import { trail } from "./stairwell-ways";

/** Outside: the tower as the night sees it, a ledge along it with buttresses, and the second dial, whose long hand lets a cradle down. */

const SKIN = TOWER.foot + 0.95;
/** The dial that runs backwards: its middle, and how far in front of it the hand turns. */
const BACK = { y: CRADLE.y + 3, z: -17.25, r: 6.35, hand: -17.95 } as const;
const apart = (a: number, b: number): number => ((((a - b + 180) % 360) + 360) % 360) - 180;

/** The outer face of the tower in big stones, wherever a way leads past it. */
function skin(site: Site): void {
  const { mesh, next } = site;
  const band = (r: number, low: number, high: number, from: number, to: number, inner: number): void => {
    for (let y = low, row = 0; y < high - 0.05; row++) {
      const y1 = Math.min(high, y + 0.78 + ((row * 7) % 4) * 0.09);
      const cuts = HOLES.filter((one) => one.r === inner && one.kind !== "niche" && one.kind !== "door" && y1 > one.y && y < one.y + one.high + one.arch).map((one) => {
        const half = (Math.max(widthAt(one, Math.max(0, y - one.y)), widthAt(one, Math.min(one.high, y1 - one.y))) * (one.kind === "way" ? 1 : 0.85) + 0.1) / r / DEG;
        return [one.deg - half, one.deg + half] as const;
      });
      for (let deg = from; deg < to - 0.05;) {
        let end = Math.min(to, deg + ((1.3 + next() * 1.7) / r) / DEG);
        if (to - end < 2) end = to;
        let parts: (readonly [number, number])[] = [[deg, end]];
        for (const cut of cuts) parts = parts.flatMap(([p, q]) => {
          const [a, b] = [-360, 0, 360].map((turn) => [cut[0] + turn, cut[1] + turn] as const).find(([s, t]) => q > s && p < t) ?? [9e9, 9e9];
          return a > 1e9 ? [[p, q] as const] : ([[p, Math.min(q, a)], [Math.max(p, b), q]] as const).filter(([s, t]) => t - s > 0.3);
        });
        for (const [a, b] of parts) outer(mesh, a, b, y, y1, r, stoneTone(next, mixTone(TONE.stone, TONE.cool, 0.45)), next);
        deg = end;
      }
      y = y1;
    }
  };
  band(SKIN, -46, TOWER.ledge, -262, -48, TOWER.foot);
  band(TOWER.r + 1, TOWER.ledge, 9, -262, -48, TOWER.r);
  // Where it grows wider: a cornice, and spouts in the shape of heads.
  for (let deg = -262; deg < -48; deg += 4.4) {
    const p = (r: number, d: number, y: number): Vec3 => P(r, d, y);
    solid(mesh, [p(16, deg, -12.95), p(17.35, deg, -12.95), p(17.35, deg + 4.3, -12.95), p(16, deg + 4.3, -12.95)], [p(16, deg, -12.4), p(17.2, deg, -12.55), p(17.2, deg + 4.3, -12.55), p(16, deg + 4.3, -12.4)], { color: stoneTone(next, TONE.step, 0.6), skin: Skin.stone });
  }
  for (const deg of [-70, -104, -136, -163, -196, -228]) spout(site, deg, -13.6);
}
function outer(mesh: PaintMesh, a: number, b: number, y0: number, y1: number, r: number, tone: Look["color"], next: () => number): void {
  const [out, bevel] = [next() < 0.12 ? 0.1 : next() * 0.05, 0.06];
  const side = bevel / r / DEG;
  const look: Look = { color: tone, skin: Skin.stone, id: mesh.freshId() };
  const mid = P(1, (a + b) / 2, 0);
  const f = [P(r + out, a + side, y0 + bevel), P(r + out, b - side, y0 + bevel), P(r + out, b - side, y1 - bevel), P(r + out, a + side, y1 - bevel)] as const;
  const c = [P(r - 0.05, a, y0), P(r - 0.05, b, y0), P(r - 0.05, b, y1), P(r - 0.05, a, y1)] as const;
  const rim = (k: number): Look => ({ ...look, color: scale(tone, k), id: mesh.freshId() });
  face(mesh, f, mid, look);
  face(mesh, [c[3], c[2], f[2], f[3]], [mid[0], 1.5, mid[2]], rim(1.35));
  face(mesh, [c[0], c[1], f[1], f[0]], [mid[0], -1.5, mid[2]], rim(0.42));
  face(mesh, [c[0], c[3], f[3], f[0]], mid, rim(0.6));
  face(mesh, [c[1], c[2], f[2], f[1]], mid, rim(0.75));
}
/** A spout: a long neck and a head with an open beak. */
function spout({ mesh, next }: Site, deg: number, y: number): void {
  const f = frameAt(mesh, ...P(SKIN - 0.1, deg, y), deg * DEG);
  const look: Look = { color: stoneTone(next, TONE.step, 0.4), skin: Skin.stone };
  stone(mesh, [f.at(-0.24, -0.25, 0), f.at(0.24, -0.25, 0), f.at(0.24, 0.3, 0), f.at(-0.24, 0.3, 0)], [f.at(-0.15, 0, 1.25), f.at(0.15, 0, 1.25), f.at(0.15, 0.32, 1.25), f.at(-0.15, 0.32, 1.25)], look);
  f.box(0, -0.04, 1.42, 0.42, 0.42, 0.46, look, { bevel: 0.06 });
  solid(mesh, [f.at(-0.16, 0.12, 1.62), f.at(0.16, 0.12, 1.62), f.at(0.16, 0.3, 1.62), f.at(-0.16, 0.3, 1.62)], [f.at(-0.03, 0.1, 2.06), f.at(0.03, 0.1, 2.06), f.at(0.03, 0.16, 2.06), f.at(-0.03, 0.16, 2.06)], look);
  solid(mesh, [f.at(-0.13, -0.04, 1.6), f.at(0.13, -0.04, 1.6), f.at(0.13, 0.04, 1.6), f.at(-0.13, 0.04, 1.6)], [f.at(-0.03, -0.14, 1.95), f.at(0.03, -0.14, 1.95), f.at(0.03, -0.1, 1.95), f.at(-0.03, -0.1, 1.95)], look);
  for (const s of [-1, 1]) solid(mesh, [f.at(s * 0.14, 0.3, 1.3), f.at(s * 0.24, 0.3, 1.3), f.at(s * 0.24, 0.3, 1.5), f.at(s * 0.14, 0.3, 1.5)], [f.at(s * 0.28, 0.72, 1.2), f.at(s * 0.3, 0.72, 1.2), f.at(s * 0.3, 0.72, 1.24), f.at(s * 0.28, 0.72, 1.24)], look);
}

/** A ledge around the outside: flags from the wall outwards, the outermost of them bold and uneven, on brackets of stone. */
function shelf({ mesh, next }: Site, from: number, to: number, r0: number, r1: number, y0: number, y1: number, ends: readonly [boolean, boolean] = [false, false]): void {
  const span = Math.abs(to - from);
  const steps = Math.abs(y1 - y0) > 0.05 ? Math.max(1, Math.round(Math.abs(y1 - y0) / 0.13)) : 0;
  const tone = mixTone(TONE.step, TONE.cool, 0.3);
  const bands = Math.round((r1 - r0) / 1.1);
  const n = steps || Math.max(1, Math.round((span * DEG * (r0 + r1)) / 2 / 1.25));
  for (let i = 0; i < n; i++) {
    const [a, b] = [from + ((to - from) * i) / n, from + ((to - from) * (i + 1)) / n];
    const y = steps ? y0 + ((y1 - y0) * (i + 0.5)) / n : y0 + ((y1 - y0) * (i + 0.5)) / n;
    for (let k = 0; k < bands; k++) {
      const last = k === bands - 1;
      const [p, q] = [r0 + ((r1 - r0) * k) / bands, r0 + ((r1 - r0) * (k + 1)) / bands];
      const ragged = (i === 0 && ends[0]) || (i === n - 1 && ends[1]);
      const cut = ragged ? (next() * 1.6 + 0.2) * (i === 0 ? 1 : -1) * Math.sign(to - from) : 0;
      const lift = (next() - 0.5) * 0.03;
      const gap = (0.02 / q / DEG) * Math.sign(to - from);
      wedge(mesh, p + 0.015, last ? q + next() * 0.25 : q - 0.015, a + gap + (i === 0 ? cut : 0), b - gap + (i === n - 1 ? cut : 0), y + lift, y + lift, last || ragged ? 0.42 + next() * 0.25 : 0.24, { color: stoneTone(next, tone, 0.7), skin: Skin.stone }, { bevel: last ? 0.06 : 0.03, edge: last ? 1.34 : 1.15 });
    }
  }
  const dark: Look = { color: TONE.under, skin: Skin.stone };
  const m = Math.max(1, Math.round(span / 6));
  for (let i = 0; i < m; i++) {
    const [a, b] = [from + ((to - from) * (i + 0.03)) / m, from + ((to - from) * (i + 0.97)) / m];
    const [ya, yb] = [y0 + ((y1 - y0) * i) / m, y0 + ((y1 - y0) * (i + 1)) / m];
    solid(mesh, [P(r0, a, ya - 0.72), P(r1 - 0.3, a, ya - 0.55), P(r1 - 0.3, b, yb - 0.55), P(r0, b, yb - 0.72)], [P(r0, a, ya - 0.2), P(r1 - 0.2, a, ya - 0.2), P(r1 - 0.2, b, yb - 0.2), P(r0, b, yb - 0.2)], dark, "1");
    // A bracket in four steps, deep at the wall; none hangs in the way of the lift.
    const deg = (a + b) / 2;
    if (Math.abs(deg - DOORWAYS.lift.deg) < 8) continue;
    const f = frameAt(mesh, ...P(r0 - 0.1, deg, (ya + yb) / 2 - 0.6), deg * DEG);
    for (let k = 0; k < 4; k++) f.box(0, -0.52 * (k + 1), ((r1 - r0) * (0.8 - k * 0.2)) / 2, 0.6 - k * 0.04, 0.5, (r1 - r0) * (0.8 - k * 0.2), { color: stoneTone(next, scale(TONE.stone, 0.95), 0.7), skin: Skin.stone }, { bevel: 0.07 });
  }
}

function buttress(site: Site, deg: number): void {
  const { mesh, next } = site;
  const f = frameAt(mesh, ...P(SKIN - 0.1, deg, -23), deg * DEG);
  const look = (): Look => ({ color: stoneTone(next, mixTone(TONE.step, TONE.cool, 0.25), 0.7), skin: Skin.stone });
  const long = BUTTRESS.out - 0.1;
  for (let y = 0, i = 0; y < 11.2; i++) {
    const tall = 0.62 + next() * 0.16;
    f.box((next() - 0.5) * 0.03, y, long / 2, BUTTRESS.hw * 2 + (i % 2 ? 0.05 : -0.02), tall - 0.015, long + (i % 2 ? 0.04 : 0), look(), { bevel: 0.06, skip: "0" });
    y += tall;
  }
  // It ends in a slope, and carries a little spire.
  solid(mesh, [f.at(-0.52, 11.4, 0), f.at(0.52, 11.4, 0), f.at(0.52, 11.4, long + 0.12), f.at(-0.52, 11.4, long + 0.12)], [f.at(-0.44, 13, 0), f.at(0.44, 13, 0), f.at(0.44, 11.9, long), f.at(-0.44, 11.9, long)], look());
  const [x, , z] = f.at(0, 0, long - 0.42);
  mesh.lathe(x, -23 + 11.8, z, [[0.34, 0], [0.34, 0.5], [0.44, 0.56], [0.1, 1.7], [0.16, 1.82], [0, 2.05]], look(), 6);
}

function backDial(site: Site): void {
  const { mesh, next } = site;
  const plane = upright([0, BACK.y, BACK.z], Math.PI);
  const brass: Look = { color: TONE.brass, map: FINE_STROKES };
  // A drum of stone out of the round wall, with a moulding of brass.
  hoop(mesh, plane, BACK.r - 0.1, BACK.r + 0.75, -2.6, 0.12, { color: TONE.step, skin: Skin.stone, map: 0 }, 48, { bevel: 0.14 });
  hoop(mesh, plane, BACK.r - 0.3, BACK.r + 0.12, 0, 0.3, brass, 60, { bevel: 0.08 });
  // Enamel, in wedges that have aged each in its own way, lit a little from behind.
  for (let i = 0; i < 24; i++) for (const [r0, r1, k] of [[0, 2.4, 0.95], [2.5, 4.3, 0.82], [4.3, BACK.r - 0.2, 1]] as const) {
    disc(mesh, plane, r0, r1, 0.02, { color: scale(mixTone(TONE.cream, TONE.moon, 0.35 + next() * 0.3), k * (0.86 + next() * 0.16)), glow: 0.3 }, 2, (i / 24) * Math.PI * 2 + 0.004, ((i + 1) / 24) * Math.PI * 2 - 0.004);
  }
  disc(mesh, plane, 2.38, 2.52, 0.03, brass, 48);
  disc(mesh, plane, 4.26, 4.36, 0.03, brass, 48);
  const ink: Look = { color: hex("#2a2338") };
  for (let i = 0; i < 60; i++) {
    const [s, c] = [Math.sin((i * Math.PI) / 30), Math.cos((i * Math.PI) / 30)];
    // Plain bars stand for the hours; the quarters have two.
    if (i % 5) stroke(mesh, plane, s * 5.72, c * 5.72, s * 5.98, c * 5.98, 0.07, 0.03, ink);
    else for (const w of i % 15 ? [0] : [-0.16, 0.16]) stroke(mesh, plane, s * 4.6 + c * w, c * 4.6 - s * w, s * 5.5 + c * w, c * 5.5 - s * w, i % 15 ? 0.24 : 0.17, 0.035, ink);
  }
  // Around it twelve little doors, out of which things come.
  for (let i = 0; i < 12; i++) {
    const [s, c] = [Math.sin(((i + 0.5) * Math.PI) / 6), Math.cos(((i + 0.5) * Math.PI) / 6)];
    const at = on(plane, s * 3.42, c * 3.42, 0.02);
    const f = frameAt(mesh, at[0], at[1] - 0.45, at[2], Math.PI);
    f.box(0, 0, 0.03, 0.92, 1, 0.1, { color: TONE.woodDark, skin: Skin.wood }, { bevel: 0.03 });
    const ajar = i % 3 === 0;
    f.sheet([[-0.34, 0.1, 0.09], [0.34, 0.1, 0.09], [0.34, 0.88, 0.09], [-0.34, 0.88, 0.09]], [0, 0, 1], ajar ? { color: hex("#ff7a2a"), glow: 1.2 } : { color: TONE.teal, skin: Skin.wood });
    if (ajar) f.sheet([[-0.36, 0.1, 0.1], [-0.36, 0.88, 0.1], [-0.72, 0.88, 0.42], [-0.72, 0.1, 0.42]], [-0.6, 0, 1], { color: TONE.teal, skin: Skin.wood });
  }
  // The short hand hangs straight down: it was never mended.
  const iron: Look = { color: scale(TONE.iron, 0.85), map: FINE_STROKES };
  stroke(mesh, plane, 0, 0, 0.5, -3.1, 0.34, 0.24, iron, 0.18);
  disc(mesh, plane, 0, 0.42, 0.24, iron, 16, 0, Math.PI * 2, 0.36, -2.2);
  hoop(mesh, plane, 0, 0.7, 0, 0.5, brass, 24, { bevel: 0.1 });
  for (const s of [-1, 0, 1]) throwLight(site, [s * 5, BACK.y + 1, BACK.z - 2.2], "#a9bdf2", 0.55, 7, 7, true);
}

/** A way through the wall, seen from outside. */
function doorOutside(site: Site, { deg, y, high }: (typeof DOORWAYS)[keyof typeof DOORWAYS]): void {
  const hole = HOLES.find((one) => one.kind === "way" && Math.abs(apart(one.deg, deg)) < 1 && one.y === y)!;
  opening(site, hole, upright(P(SKIN, deg, y), deg * DEG), 0.06);
  void high;
}

export function ledge(site: Site): void {
  const { mesh, next } = site;
  skin(site);
  const { first, gap, broad, last, r0, r1 } = OUT;
  shelf(site, TORN.to + 372, first.from, r0, r1, TORN.y, TORN.y);
  shelf(site, first.from, gap[0], r0, r1, TORN.y, first.low, [false, true]);
  shelf(site, gap[1], broad.to, r0, broad.r1, broad.y, broad.y, [true, false]);
  shelf(site, last.from, last.to, r0, last.r1, broad.y, last.low);
  for (const deg of BUTTRESSES) buttress(site, deg);
  railing(mesh, Array.from({ length: 5 }, (_, i) => P(last.r1 - 0.1, last.from + ((last.to + 6 - last.from) * i) / 4, broad.y + ((last.low - broad.y) * i) / 6)), 1);
  doorOutside(site, DOORWAYS.ledge);
  doorOutside(site, DOORWAYS.under);
  backDial(site);
  // The landing under the dial's foot, on two brackets.
  const f = frameAt(mesh, 0, DOORWAYS.under.y, -18.1, Math.PI);
  for (let i = 0; i < 3; i++) f.box(-1.15 + i * 1.15, -0.3, 0.05, 1.12, 0.3, 2.5, { color: stoneTone(next, TONE.step, 0.6), skin: Skin.stone }, { bevel: 0.05 });
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) f.box(s * 1.1, -0.75 - k * 0.45, -0.9 + (1.6 - k * 0.5) / 2, 0.5, 0.44, 1.6 - k * 0.5, { color: stoneTone(next), skin: Skin.stone }, { bevel: 0.05 });
  // Lanterns: at the door, on the buttresses, and at the end where the cradle waits.
  const lamp = (r: number, deg: number, y: number, power = 0.95): void => {
    const [x, , z] = P(r, deg, 0);
    mesh.bar(P(SKIN, deg, y + 0.3), [x, y + 0.42, z], 0.035, { color: TONE.ironLit });
    lantern(mesh, x, y + 0.4, z, 0.52, 2.2);
    site.halos.push({ at: [x, y + 0.1, z], size: 0.42, color: hex("#ff9a3c") });
    throwLight(site, [x, y, z], WARM, power, 8, 6);
  };
  lamp(17.7, -67.5, -12.9);
  lamp(17.7, -85, -13.6, 0.8);
  lamp(17.7, -122, -14.6, 1.05);
  lamp(17.7, -138, -14.8, 0.8);
  lamp(17.8, -153, -14.9);
  lamp(17.9, -170, -15.1, 1.1);
  // Out of the arch at the foot comes the fire from under the glass.
  for (const [y, z, power] of [[-31.4, -18.6, 1.7], [-28.5, -19.6, 0.9]] as const) throwLight(site, [0, y, z], "#ff6a26", power, 10, 7, true);
  trail(mesh, S.ledge + 3.4, S.brink, null);
  trail(mesh, S.gusts, S.hand - 2, null);
  south(site);
}

// ---------- The town on this side ----------

const GROUND = -46;
const far = (r: number, deg: number, y = GROUND): Vec3 => [Math.sin(deg * DEG) * r, y, Math.cos(deg * DEG) * r];
/** An arm of the river, around the back of the tower. */
export const ARM: { line: readonly Vec3[]; wide: number } = { line: ([[330, -72], [215, -84], [150, -101], [118, -124], [112, -150], [128, -176], [180, -200], [300, -216]] as const).map(([r, deg]) => far(r, deg, GROUND + 0.35)), wide: 40 };
export const ARM_LAMPS: readonly Vec3[] = ([[190, -84], [128, -101], [158, -106], [99, -121], [134, -121], [92, -137], [130, -140], [92, -154], [133, -158], [108, -171], [152, -178], [150, -191], [204, -196], [215, -205]] as const).map(([r, deg]) => far(r, deg, GROUND + 3));
function south({ mesh, next, halos }: Site): void {
  const walls = ["#8d86a8", "#7c84ae", "#a4929a", "#77809c"].map(hex);
  const tiles = ["#5a3f56", "#46507e", "#6b4a4c", "#3d4a78"].map(hex);
  const wet = (x: number, z: number): boolean => ARM.line.slice(1).some(([bx, , bz], i) => {
    const [ax, , az] = ARM.line[i]!;
    const [dx, dz] = [bx - ax, bz - az];
    const k = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    return Math.hypot(x - ax - dx * k, z - az - dz * k) < 27;
  });
  for (let i = 0, built = 0; i < 700 && built < 150; i++) {
    const [r, deg] = [62 + next() ** 0.8 * 190, -212 + next() * 134];
    const [x, , z] = far(r, deg);
    if (wet(x, z)) continue;
    built++;
    const [w, d, h, up] = [5 + next() * 5, 5 + next() * 4, 4 + next() * 5, 2 + next() * 2.4];
    const f = frameAt(mesh, x, GROUND, z, deg * DEG + (next() - 0.5) * 1.1);
    const wall: Look = { color: scale(walls[Math.floor(next() * 4)]!, 0.7 + next() * 0.3), skin: Skin.plaster, glow: 0.24 };
    const roof: Look = { color: scale(tiles[Math.floor(next() * 4)]!, 0.9 + next() * 0.5), skin: Skin.stone, glow: 0.28, id: mesh.freshId() };
    f.box(0, 0, 0, w, h, d, wall, { skip: "01" });
    for (const s of [-1, 1]) {
      f.sheet([[-w / 2 - 0.5, h - 0.3, s * (d / 2 + 0.5)], [w / 2 + 0.5, h - 0.3, s * (d / 2 + 0.5)], [w / 2 + 0.5, h + up, 0], [-w / 2 - 0.5, h + up, 0]], [0, 1, s], roof);
      f.sheet([[(s * w) / 2, h, -d / 2], [(s * w) / 2, h, d / 2], [(s * w) / 2, h + up, 0], [(s * w) / 2, h + up, 0]], [s, 0, 0], wall);
    }
    for (let u = -1; u <= 1; u++) if (next() < 0.62) {
      const y = 1 + next() * (h - 2.8);
      f.sheet([[u * w * 0.3 - 0.6, y, -d / 2 - 0.05], [u * w * 0.3 + 0.6, y, -d / 2 - 0.05], [u * w * 0.3 + 0.6, y + 1.7, -d / 2 - 0.05], [u * w * 0.3 - 0.6, y + 1.7, -d / 2 - 0.05]], [0, 0, -1], { color: hex("#ffc566"), glow: 1.3 + next(), id: mesh.freshId() });
    }
  }
  for (const [x, y, z] of ARM_LAMPS) {
    mesh.bar([x, GROUND, z], [x, y, z], 0.13, { color: hex("#2a3152") }, 4);
    mesh.box(x, y, z, 0.8, 1, 0.8, { color: hex("#ffd98a"), glow: 3 });
    halos.push({ at: [x, y + 0.5, z], size: 3.4, color: hex("#ffb84e") });
  }
  for (let i = 0; i < 46; i++) {
    const [x, , z] = far(58 + next() * 150, -210 + next() * 130);
    if (wet(x, z)) continue;
    const high = 7 + next() * 9;
    mesh.lathe(x, GROUND, z, [[0.5, 0], [1.7, high * 0.18], [1.35, high * 0.5], [0.5, high * 0.85], [0, high]], { color: scale(hex("#1f3f4a"), 0.8 + next() * 0.6), skin: Skin.foliage, map: FINE_STROKES }, 6);
  }
}

// ---------- What moves ----------

export function ledgeMoves({ kit, thing }: Maker): Moving {
  const cradle = thing(({ mesh, next }) => {
    const f = frameAt(mesh, 0, 0, 0, 0);
    const { hw, hd } = CRADLE;
    for (let i = 0; i < 14; i++) f.box(-hw + 0.18 + i * 0.357, -0.1, 0, 0.34, 0.1 + next() * 0.012, hd * 2 + next() * 0.12, { color: scale(TONE.woodLit, 0.8 + next() * 0.4), skin: Skin.wood }, { bevel: 0.015 });
    for (const s of [-1, 1]) f.box(0, -0.3, s * hd * 0.7, hw * 2, 0.2, 0.16, { color: TONE.woodDark, skin: Skin.wood });
    const rope: Look = { color: hex("#b8a274"), map: FINE_STROKES };
    const post = (x: number, z: number): void => f.box(x, 0, z, 0.09, 1.02, 0.09, { color: TONE.wood, skin: Skin.wood }, { bevel: 0.015 });
    const sag = (a: Vec3, b: Vec3): void => {
      const mid: Vec3 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.1, (a[2] + b[2]) / 2];
      mesh.bar(a, mid, 0.025, rope, 5);
      mesh.bar(mid, b, 0.025, rope, 5);
    };
    const xs = [-hw, -hw / 3, hw / 3, hw];
    for (const x of xs) post(x, -hd);
    for (const y of [0.95, 0.5]) {
      xs.slice(1).forEach((x, i) => sag([xs[i]!, y, -hd], [x, y, -hd]));
      for (const s of [-1, 1]) sag([s * hw, y, -hd], [s * hw, y, hd]);
    }
    for (const x of [-hw, -1.2, 2.45]) post(x, hd);
    // Two chains go up to a spreader, and one from there to the tip of the hand.
    const iron: Look = { color: TONE.ironLit };
    for (const s of [-1, 1]) for (const t of [-1, 1]) chain(mesh, [s * hw * 0.94, 0.02, t * hd * 0.9], [s * 0.5, 2.55, 0], 0.1, iron);
    f.box(0, 2.5, 0, 1.3, 0.14, 0.14, { color: TONE.brassDark, map: FINE_STROKES }, { bevel: 0.03 });
    hoop(mesh, planeOf([0, 2.82, 0], [1, 0, 0], [0, 1, 0]), 0.12, 0.24, -0.05, 0.05, { color: TONE.brass, map: FINE_STROKES }, 12, { bevel: 0.02 });
    lantern(mesh, -hw + 0.1, 1.75, -hd, 0.42, 2.3);
    mesh.bar([-hw, 1, -hd], [-hw, 1.85, -hd], 0.03, iron, 5);
    f.box(1.7, 0, -1, 0.34, 0.36, 0.34, { color: TONE.brassDark, map: FINE_STROKES }, { bevel: 0.04 });
  });
  const hand = thing(({ mesh }) => {
    // Straight up from 0, before the dial, with an arm that reaches out over the cradle.
    const iron: Look = { color: scale(TONE.iron, 1.05), map: FINE_STROKES };
    const flat = (x0: number, y0: number, x1: number, y1: number, w0: number, w1: number): void => {
      const four = (x: number, y: number, w: number): Four => [[x - w, y, -0.16], [x + w, y, -0.16], [x + w, y, 0.16], [x - w, y, 0.16]];
      stone(mesh, four(x0, y0, w0), four(x1, y1, w1), iron, { bevel: 0.05, edge: 1.5 });
    };
    flat(0, -1.7, 0, -0.3, 0.26, 0.2);
    flat(0, 0, 0, 4.4, 0.34, 0.2);
    const eye = planeOf([0, 5.1, -0.16], [1, 0, 0], [0, 1, 0]);
    hoop(mesh, eye, 0.42, 0.78, 0, 0.32, iron, 20, { bevel: 0.05 });
    flat(0, 5.8, 0, 7.5, 0.18, 0.12);
    const deep = CRADLE.z - BACK.hand;
    solid(mesh, [[-0.14, 7.35, 0], [0.14, 7.35, 0], [0.14, 7.62, 0], [-0.14, 7.62, 0]], [[-0.1, 7.4, deep], [0.1, 7.4, deep], [0.1, 7.58, deep], [-0.1, 7.58, deep]], iron);
    mesh.bar([0, 6, 0], [0, 7.4, deep * 0.8], 0.07, { color: TONE.brassDark }, 6);
    hoop(mesh, planeOf([0, 0, -0.35], [1, 0, 0], [0, 1, 0]), 0, 0.62, 0, 0.6, { color: TONE.brass, map: FINE_STROKES }, 22, { bevel: 0.08 });
  });
  const m = new THREE.Matrix4();
  const { quick } = kit;
  const PALE = hex("#b7cdf4");
  return {
    things: [cradle, hand], from: S.ledge - 4, to: S.shadows,
    show({ clock, mover, hero }, tower) {
      const { x, y, z } = mover("cradle");
      cradle.at(x, y, z);
      hand.put(m.makeRotationZ(-Math.atan2(x - CRADLE.x, y - CRADLE.y)).setPosition(0, BACK.y, BACK.hand));
      const { gust } = tower.under;
      if (gust === null) return;
      // Wind: long pale strokes that run along the wall; first a few, high up, then many, and none in the lee of a buttress.
      const blows = gust >= 0;
      const about = Math.atan2(hero.x, hero.z) / DEG;
      const much = blows ? 1 : 0.35 + 0.4 * (1 + Math.max(-1, gust));
      for (let i = 0; i < 44 * much; i++) {
        const seed = (i * 0.61803) % 1;
        const run = (clock * (blows ? 0.95 : 0.4) + seed * 7) % 1;
        const deg = about + 34 - run * 68;
        const r = OUT.r0 + 0.5 + ((i * 0.381) % 1) * 6;
        const p = P(r + Math.sin(run * 9 + i) * 0.25, deg, hero.y + 0.25 + ((i * 0.267) % 1) * (blows ? 3.2 : 4.4) + Math.sin(run * 12 + i * 2) * 0.22);
        if (isInLee({ x: p[0], z: p[2] }) || Math.hypot(p[0] - hero.x, p[2] - hero.z) < 0.7) continue;
        const thin = Math.sin(run * Math.PI);
        quick.box(p, [(blows ? 1.7 : 0.9) * thin + 0.05, 0.016 * thin, 0.03 * thin], PALE, 0.4, [0, deg * DEG, Math.sin(run * 12 + i * 2) * 0.14]);
      }
      void GUST;
    },
  };
}
