import { BOARDS, BROKEN, DEG, DIAL, LAST, LEDGE, MEET, NOTCH, postsOf, RAIL, RAILS, STAIR, TORN, TREADS, TURN, WHEELS, WIDE, Y } from "../../../src/levels/places/stairwell-plan";
import { S, way } from "../../../src/levels/places/stairwell-way";
import { FINE_STROKES, type Look, type PaintMesh, random, type Rgb, scale, Skin, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { face, type Four, type Frame, frameAt, mixTone, P, type Site, solid, stone, stoneTone, TONE, wedge } from "./stairwell-kit";

/** Everything that stands still and that he walks on, and what holds it up. */

/** A line of brass laid into the floor leads all the way down. */
const INLAY: Look = { color: TONE.brassLit, glow: 0.62, map: FINE_STROKES };
export function inlay(mesh: PaintMesh, r: number, from: number, to: number, y0: number, y1 = y0): void {
  const n = Math.max(1, Math.round((Math.abs(to - from) * DEG * r) / 0.62));
  const look = { ...INLAY, id: mesh.freshId() };
  for (let i = 0; i < n; i++) {
    const p = (k: number): [number, number] => [from + ((to - from) * k) / n, y0 + ((y1 - y0) * k) / n + 0.014];
    const [[a, ya], [b, yb]] = [p(i + 0.06), p(i + 0.94)];
    face(mesh, [P(r - 0.045, a, ya), P(r + 0.045, a, ya), P(r + 0.045, b, yb), P(r - 0.045, b, yb)], [0, 1, 0], look);
  }
}
/** The same along the way itself, wherever that bends; `mine` says which pieces belong to what is being built. */
export function trail(mesh: PaintMesh, from: number, to: number, y: number | null, mine: (r: number, deg: number) => boolean = () => true): void {
  const look = { ...INLAY, id: mesh.freshId() };
  const corners: { at: Vec3; s: number }[] = [];
  let s = 0;
  for (const [i, { x, y: high, z }] of way.entries()) {
    const last = way[i - 1];
    if (last) s += Math.hypot(x - last.x, high - last.y, z - last.z);
    corners.push({ at: [x, high, z], s });
  }
  const at = (far: number): Vec3 => {
    const i = Math.max(1, corners.findIndex((one) => one.s >= far));
    const [a, b] = [corners[i - 1]!, corners[i]!];
    const k = (far - a.s) / (b.s - a.s || 1);
    return [a.at[0] + (b.at[0] - a.at[0]) * k, y ?? a.at[1], a.at[2] + (b.at[2] - a.at[2]) * k];
  };
  for (let far = from; far < to; far += 0.62) {
    const [a, b] = [at(far + 0.04), at(Math.min(to, far + 0.58))];
    if (!mine(Math.hypot((a[0] + b[0]) / 2, (a[2] + b[2]) / 2), Math.atan2(a[0] + b[0], a[2] + b[2]) / DEG - 360)) continue;
    const long = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1;
    const [px, pz] = [((b[2] - a[2]) / long) * 0.045, (-(b[0] - a[0]) / long) * 0.045];
    const up = 0.026;
    face(mesh, [[a[0] - px, a[1] + up, a[2] - pz], [a[0] + px, a[1] + up, a[2] + pz], [b[0] + px, b[1] + up, b[2] + pz], [b[0] - px, b[1] + up, b[2] - pz]], [0, 1, 0], look);
  }
}

/** A stone arm out of the wall under a floor: deep at the wall and thin at its end. */
export function corbel(mesh: PaintMesh, deg: number, y: number, r0: number, r1: number, deep: number, tone: Rgb, wide = 0.42): void {
  const long = r1 - r0;
  const line = [[0, 0.34], [0.1, 0.42], [0.42, 0.5], [0.7, 0.68], [0.88, 0.86], [1, 1]] as const;
  const look: Look = { color: tone, skin: Skin.stone, id: mesh.freshId() };
  const side = (r: number, k: number, yy: number): Vec3 => {
    const p = P(r, deg, yy);
    return [p[0] + Math.cos(deg * DEG) * wide * 0.5 * k, p[1], p[2] - Math.sin(deg * DEG) * wide * 0.5 * k];
  };
  const hangs = (a: number): number => {
    const i = Math.max(1, line.findIndex(([at]) => at >= a - 1e-6));
    const [[p, dp], [q, dq]] = [line[i - 1]!, line[i]!];
    return (dp + ((dq - dp) * (a - p)) / (q - p)) * deep;
  };
  // Its heart lies in shadow; what one sees are the stones laid around it, wedge by wedge, with a rounded lip below.
  const next = random(Math.round(Math.abs(deg) * 91 + Math.abs(y) * 37 + r1 * 11));
  const pieces = Math.max(4, Math.round(long / 0.62));
  const between = (yy: number, a: number, k: number): number => y - yy * hangs(a) * k;
  for (let i = 0; i < pieces; i++) {
    const [a, b] = [i / pieces, (i + 1) / pieces];
    const [ra, rb] = [r0 + a * long, r0 + b * long];
    solid(mesh, [side(ra, -0.9, between(0.97, a, 1)), side(ra, 0.9, between(0.97, a, 1)), side(rb, 0.9, between(0.97, b, 1)), side(rb, -0.9, between(0.97, b, 1))], [side(ra, -0.9, y), side(ra, 0.9, y), side(rb, 0.9, y), side(rb, -0.9, y)], { ...look, color: scale(tone, 0.4) }, "1");
    const courses = Math.max(1, Math.round(hangs((a + b) / 2) / 0.5));
    const gap = 0.018 / long;
    for (let c = 0; c < courses; c++) {
      const last = c === courses - 1;
      const [k0, k1] = [(c + 1) / courses, c / courses];
      const [wideHere, joint] = [last ? 1.1 : 0.97 + next() * 0.07, 0.016];
      const [p, q] = [ra + gap * long, rb - gap * long];
      const low: Four = [side(p, -wideHere, between(k0, a, 1) + (last ? 0 : joint)), side(p, wideHere, between(k0, a, 1) + (last ? 0 : joint)), side(q, wideHere, between(k0, b, 1) + (last ? 0 : joint)), side(q, -wideHere, between(k0, b, 1) + (last ? 0 : joint))];
      const top: Four = [side(p, -wideHere, between(k1, a, 1) - joint), side(p, wideHere, between(k1, a, 1) - joint), side(q, wideHere, between(k1, b, 1) - joint), side(q, -wideHere, between(k1, b, 1) - joint)];
      solid(mesh, low, top, { ...look, id: 1 + ((i * 89 + c * 37 + Math.round(Math.abs(deg))) % 253), color: scale(stoneTone(next, tone, 0.9), last ? 1.3 : 0.95 + 0.1 * a) }, "");
    }
  }
}

interface Paved {
  from: number;
  to: number;
  r0: number;
  r1: number;
  y: number;
  thick?: number;
  tone?: Rgb;
  /** Which of its ends are broken off: at `from`, at `to`. */
  broken?: readonly [boolean, boolean];
  bands?: number;
  line?: number | null;
  arms?: number;
}
/** A floor of flagstones; its stones reach a little over its edges, and are worn round there. */
export function paved({ mesh, next }: Site, { from, to, r0, r1, y, thick = 0.62, tone = TONE.step, broken = [false, false], bands, line = null, arms = 10 }: Paved): void {
  const n = bands ?? Math.max(2, Math.round((r1 - r0) / 1.15));
  const span = Math.abs(to - from);
  const way = Math.sign(to - from);
  for (let i = 0; i < n; i++) {
    const [a, b] = [r0 + ((r1 - r0) * i) / n, r0 + ((r1 - r0) * (i + 1)) / n];
    const mid = (a + b) / 2;
    const count = Math.max(2, Math.round((span * DEG * mid) / (1.15 + (i % 2) * 0.3)));
    const cuts = Array.from({ length: count + 1 }, (_, k) => (k === 0 ? 0 : k === count ? span : ((k + (next() - 0.5) * 0.5) * span) / count));
    for (let k = 0; k < count; k++) {
      const edge = i === 0;
      const ends = [k === 0 && broken[0] ? next() * 2.2 : 0, k === count - 1 && broken[1] ? next() * 2.2 : 0] as const;
      const gap = (0.02 / mid) / DEG;
      const [d0, d1] = [from + way * (cuts[k]! + gap - ends[0]), from + way * (cuts[k + 1]! - gap + ends[1])];
      // The bold ones at the edge have crept forward.
      const inner = edge ? a - next() * 0.3 : a + 0.015;
      const rough = edge || (k === 0 && broken[0]) || (k === count - 1 && broken[1]);
      const lift = (next() - 0.5) * 0.024;
      wedge(mesh, inner, b - 0.015, d0, d1, y + lift, y + lift, rough ? thick * (0.55 + next() * 0.35) : 0.16, { color: stoneTone(next, tone, 0.62), skin: Skin.stone }, { bevel: edge ? 0.055 : 0.026, edge: edge ? 1.3 : 1.12, ...(rough ? {} : { skip: "0" }) });
    }
  }
  const bed: Look = { color: TONE.under, skin: Skin.stone, id: mesh.freshId() };
  const pieces = Math.max(2, Math.round(span / 6));
  for (let k = 0; k < pieces; k++) {
    const p = (q: number): number => from + way * (0.4 + ((span - 0.8) * q) / pieces);
    const deep = thick * (0.86 + next() * 0.2);
    solid(mesh, [P(r0 + 0.22, p(k), y - deep), P(r1, p(k), y - deep), P(r1, p(k + 1), y - deep), P(r0 + 0.22, p(k + 1), y - deep)], [P(r0 + 0.22, p(k), y - 0.1), P(r1, p(k), y - 0.1), P(r1, p(k + 1), y - 0.1), P(r0 + 0.22, p(k + 1), y - 0.1)], { ...bed, color: scale(TONE.under, 0.85 + next() * 0.3) });
  }
  if (arms) for (let d = arms / 2; d < span; d += arms) corbel(mesh, from + way * d, y - thick * 0.8, r0 + 0.5, r1 + 0.1, 1.7, stoneTone(next, scale(TONE.stone, 0.85), 0.6));
  if (line !== null) inlay(mesh, line, from, to, y + 0.012);
}

interface Flight {
  from: number;
  to: number;
  high: number;
  low: number;
  r0: number;
  r1: number;
  rise?: number;
  line?: number | null;
  arms?: number;
  tone?: Rgb;
  ragged?: number;
}
/** A winding stair. The rules know a slope; each step lies in it, so that a foot is never more than a hand's breadth off. */
export function flight({ mesh, next }: Site, { from, to, high, low, r0, r1, rise = 0.125, line = null, arms = 11, tone = TONE.step, ragged = 0.42 }: Flight): void {
  const n = Math.max(2, Math.round((high - low) / rise));
  const each = (to - from) / n;
  const drop = (high - low) / n;
  for (let i = 0; i < n; i++) {
    const [d0, d1] = [from + i * each, from + (i + 1) * each];
    const y = high - (i + 0.5) * drop;
    const inner = r0 - next() * ragged;
    const parts = r1 - r0 > 4 ? 3 : 2;
    const cuts = [inner, ...Array.from({ length: parts - 1 }, (_, k) => r0 + ((r1 - r0) * (k + 1 + (next() - 0.5) * 0.6)) / parts), r1 + 0.12];
    const base = scale(stoneTone(next, tone, 0.5), i % 2 ? 1.1 : 0.94);
    for (let k = 0; k < parts; k++) {
      const mid = (cuts[k]! + cuts[k + 1]!) / 2;
      const nose = (0.05 / mid) / DEG;
      const lift = (next() - 0.5) * 0.02;
      // Each leans down a little, as far as centuries of feet have worn it.
      wedge(mesh, cuts[k]!, cuts[k + 1]! - 0.02, d0, d1 - nose, y + drop * 0.22 + lift, y - drop * 0.22 + lift, k === 0 ? 0.42 : 0.3, { color: scale(base, 0.92 + next() * 0.16), skin: Skin.stone }, { bevel: 0.04, edge: 1.34 });
    }
    // Dirt and shadow lie at the foot of the step above.
    const lies = y + drop * 0.22 + 0.016;
    face(mesh, [P(r0 - 0.05, d0, lies), P(r1, d0, lies), P(r1, d0 + each * 0.24, lies), P(r0 - 0.05, d0 + each * 0.24, lies)], [0, 1, 0], { color: scale(TONE.dark, 0.62), skin: Skin.stone, id: mesh.freshId() });
    // What carries it below.
    if (i % 2 === 0) {
      const d2 = d0 + each * 2;
      const [ya, yb] = [y - 0.3 + drop / 2, y - 0.3 - drop * 1.5];
      solid(mesh, [P(r0 + 0.3, d0, ya - 0.36), P(r1, d0, ya - 0.36), P(r1, d2, yb - 0.36), P(r0 + 0.3, d2, yb - 0.36)], [P(r0 + 0.3, d0, ya), P(r1, d0, ya), P(r1, d2, yb), P(r0 + 0.3, d2, yb)], { color: scale(TONE.under, 0.8 + next() * 0.4), skin: Skin.stone }, "1");
    }
    if (line !== null) inlay(mesh, line, d0, d1 - (0.05 / line) / DEG, y + drop * 0.22 + 0.012, y - drop * 0.22 + 0.012);
  }
  if (arms) for (let d = arms / 2; d < Math.abs(to - from); d += arms) corbel(mesh, from - d, high - ((high - low) * d) / Math.abs(to - from) - 0.55, r0 + 0.7, r1 + 0.1, 1.5, stoneTone(next, scale(TONE.stone, 0.85), 0.6));
}

/** Thick planks side by side across a way that leads from one place towards a heading. */
export function planks({ mesh, next }: Site, from: { x: number; y: number; z: number }, deg: number, near: number, far: number, hw: number, line = true): void {
  const f = frameAt(mesh, from.x, from.y, from.z, deg * DEG);
  const n = Math.round((far - near) / 0.32);
  for (let i = 0; i < n; i++) {
    const z = near + ((far - near) * (i + 0.5)) / n;
    f.box((next() - 0.5) * 0.12, -0.09, z, hw * 2 + next() * 0.16, 0.12 + next() * 0.015, (far - near) / n - 0.025, { color: scale(TONE.wood, 0.85 + next() * 0.4), skin: Skin.wood }, { bevel: 0.02, tilt: (next() - 0.5) * 0.006 });
  }
  for (const x of [-hw * 0.72, hw * 0.72]) f.box(x, -0.42, (near + far) / 2, 0.22, 0.3, far - near - 0.1, { color: TONE.woodDark, skin: Skin.wood });
  if (!line) return;
  for (let z = near + 0.1; z < far - 0.3; z += 0.62) f.sheet([[-0.045, 0.054, z], [0.045, 0.054, z], [0.045, 0.054, z + 0.54], [-0.045, 0.054, z + 0.54]], [0, 1, 0], { ...INLAY, id: 77 });
}

/** One of the flights that come out of the wall. */
export function tread(site: Site, i: number): void {
  const [from, to] = [TURN.landing, TURN.gallery[0]];
  const [deg, high] = [(k: number) => from + ((to - from) * k) / TREADS, (k: number) => Y.landing + ((Y.gallery - Y.landing) * k) / TREADS];
  flight(site, { from: deg(i), to: deg(i + 1), high: high(i), low: high(i + 1), r0: STAIR.r0, r1: STAIR.r1 - 0.3, line: STAIR.mid, arms: 0, ragged: 0.3 });
  // Two iron rails run with it.
  for (const k of [0.2, 0.8]) {
    const d = deg(i + k);
    const y = high(i + k) - 0.78;
    solid(site.mesh, [P(9.4, d - 0.5, y - 0.16), P(15.4, d - 0.4, y - 0.16), P(15.4, d + 0.4, y - 0.16), P(9.4, d + 0.5, y - 0.16)], [P(9.4, d - 0.5, y), P(15.4, d - 0.4, y), P(15.4, d + 0.4, y), P(9.4, d + 0.5, y)], { color: TONE.ironLit, map: FINE_STROKES });
  }
}

const overBoards = (deg: number): boolean => deg < TURN.near[1] && deg > TURN.far[0];
/** One of the seven boards of the hanging stair, in the metres of its mover. */
export function board(site: Site, i: number): void {
  const { mesh, next } = site;
  const [r0, r1] = [BOARDS.r0 + i * BOARDS.wide, BOARDS.r0 + (i + 1) * BOARDS.wide];
  const [from, to] = [BOARDS.from, BOARDS.to];
  const n = Math.round(((to - from) * DEG * (r0 + r1)) / 2 / 0.62);
  for (let k = 0; k < n; k++) {
    const [a, b] = [from + ((to - from) * k) / n, from + ((to - from) * (k + 1)) / n - 0.22];
    const lift = (next() - 0.5) * 0.03;
    wedge(mesh, r0 + 0.02 + next() * 0.05, r1 - 0.03 - next() * 0.05, a, b, lift, lift, 0.13, { color: scale(mixTone(TONE.woodLit, TONE.stone, 0.34), 0.72 + next() * 0.42), skin: Skin.wood }, { bevel: 0.022, edge: 1.35 });
  }
  // Two irons hold its planks together, and stick out where they were riveted.
  for (const r of [r0 + 0.24, r1 - 0.24]) {
    for (let k = 0; k < 12; k++) {
      const [a, b] = [from + ((to - from) * k) / 12, from + ((to - from) * (k + 1)) / 12];
      solid(mesh, [P(r - 0.07, a, -0.24), P(r + 0.07, a, -0.24), P(r + 0.07, b, -0.24), P(r - 0.07, b, -0.24)], [P(r - 0.07, a, -0.1), P(r + 0.07, a, -0.1), P(r + 0.07, b, -0.1), P(r - 0.07, b, -0.1)], { color: TONE.iron, map: FINE_STROKES }, "1");
    }
  }
  if (i === 0) {
    for (let k = 0; k < 16; k++) {
      const [a, b] = [from + ((to - from) * k) / 16, from + ((to - from) * (k + 1)) / 16 - 0.1];
      wedge(mesh, r0 - 0.12, r0 + 0.05, a, b, 0.03, 0.03, 0.3, { color: scale(TONE.iron, 1.2), map: FINE_STROKES }, { bevel: 0.03 });
    }
  }
  trail(mesh, S.window - 6, S.chains + 12, 0, (r, deg) => r > r0 && r < r1 && overBoards(deg));
}

/** What sticks out where a floor has broken off: a joist that comes out of it along -z of its frame and ends in splinters. */
function joist({ mesh, next }: Site, f: Frame): void {
  const long = 0.5 + next() * 1.1;
  const [w, h] = [0.1 + next() * 0.05, 0.16];
  const low = -0.42 - next() * 0.12;
  const [end, sinks] = [(next() - 0.35) * 0.1, long * 0.1];
  const cut = (z: number, x: number, half: number, y0: number, y1: number): Four => [f.at(x - half, y0, z), f.at(x + half, y0, z), f.at(x + half, y1, z), f.at(x - half, y1, z)];
  solid(mesh, cut(0.5, 0, w, low - h, low), cut(-long * 0.7, end, w * 0.8, low - h - sinks, low - sinks), { color: scale(TONE.wood, 0.85 + next() * 0.5), skin: Skin.wood });
  for (const s of [-0.5, 0.45]) {
    solid(mesh, cut(-long * 0.68, end + s * w, 0.05, low - h - sinks, low - sinks), cut(-long * (0.95 + next() * 0.3), end * 1.6 + s * w * 0.6, 0.008, low - h * 0.75 - sinks * 1.6, low - h * 0.6 - sinks * 1.6), { color: scale(TONE.woodLit, 1 + next() * 0.4), skin: Skin.wood });
  }
}
/** Such joists along an inner edge, or along an end of a way that breaks off towards `side`. */
function ruins(site: Site, from: number, to: number, r: number, y: number, count: number): void {
  for (let i = 0; i < count; i++) {
    const deg = from + ((to - from) * (i + 0.2 + site.next() * 0.6)) / count;
    joist(site, frameAt(site.mesh, ...P(r, deg, y), deg * DEG));
  }
}
function brokenEnd(site: Site, deg: number, side: 1 | -1, r0: number, r1: number, y: number, count: number): void {
  for (let i = 0; i < count; i++) joist(site, frameAt(site.mesh, ...P(r0 + ((r1 - r0) * (i + 0.2 + site.next() * 0.6)) / count, deg, y), (deg - side * 90) * DEG));
}
/** The gallery had an iron rail once: it still runs along the edge, and where the pendulum went through, it is bent out over the shaft. */
function railing({ mesh, next }: Site): void {
  const iron: Look = { color: TONE.ironLit, map: FINE_STROKES };
  const brass: Look = { color: TONE.brass, map: FINE_STROKES };
  const r = WIDE.r0 - 0.16;
  const top = Y.gallery + 0.98;
  for (const [from, to] of [[TURN.gallery[0] - 0.6, NOTCH.from + 2.6], [NOTCH.to - 2.6, TURN.gallery[1] + 0.8]] as const) {
    const n = Math.round(Math.abs(to - from) / 6.2);
    const at = (i: number, y: number): Vec3 => P(r, from + ((to - from) * i) / n, y);
    for (let i = 0; i <= n; i++) {
      const [x, , z] = at(i, 0);
      mesh.lathe(x, Y.gallery - 0.34, z, [[0.07, 0], [0.05, 0.12], [0.035, 0.4], [0.05, 0.86], [0.03, 0.9], [0.03, 1.32], [0.06, 1.36], [0.055, 1.44], [0, 1.48]], iron, 7);
      if (i === n) continue;
      mesh.bar(at(i, top), at(i + 1, top), 0.034, brass, 6);
      mesh.bar(at(i, top - 0.72), at(i + 1, top - 0.72), 0.02, iron, 4);
      // Between two posts a cross, as on a balcony in the town.
      mesh.bar(at(i + 0.06, top - 0.7), at(i + 0.94, top - 0.05), 0.014, iron, 4);
      mesh.bar(at(i + 0.94, top - 0.7), at(i + 0.06, top - 0.05), 0.014, iron, 4);
    }
  }
  // And others along the walls, of the same make.
  for (const rail of RAILS) {
    const posts = postsOf(rail);
    const over = (i: number, k: number, y: number): Vec3 => {
      const [a, b] = [posts[i]!, posts[i + 1]!];
      return [a.x + (b.x - a.x) * k, rail.y + y, a.z + (b.z - a.z) * k];
    };
    for (const [i, { x, z }] of posts.entries()) {
      mesh.lathe(x, rail.y, z, [[0.075, 0], [0.06, 0.05], [0.035, 0.12], [0.05, 0.5], [0.03, 0.55], [0.03, RAIL], [0.055, RAIL + 0.03], [0.05, RAIL + 0.1], [0, RAIL + 0.13]], iron, 7);
      if (i === posts.length - 1) continue;
      mesh.bar(over(i, 0, RAIL), over(i, 1, RAIL), 0.034, brass, 6);
      mesh.bar(over(i, 0, 0.2), over(i, 1, 0.2), 0.02, iron, 4);
      mesh.bar(over(i, 0.03, 0.22), over(i, 0.97, RAIL - 0.05), 0.014, iron, 4);
      mesh.bar(over(i, 0.97, 0.22), over(i, 0.03, RAIL - 0.05), 0.014, iron, 4);
    }
  }
  for (const [deg, side] of [[NOTCH.from + 2.6, -1], [NOTCH.to - 2.6, 1]] as const) {
    let last = P(r, deg, top);
    let below = P(r, deg, top - 0.72);
    for (let i = 1; i <= 5; i++) {
      const k = i / 5;
      const bent = P(r - 0.75 * k ** 1.6, deg + side * 5.2 * k, top - 0.95 * k ** 2.2);
      mesh.bar(last, bent, 0.034 * (1 - k * 0.35), brass, 6);
      last = bent;
      if (i > 3) continue;
      const low = P(r - 0.5 * k ** 1.5, deg + side * 4.4 * k, top - 0.72 - 0.8 * k ** 1.8);
      mesh.bar(below, low, 0.02, iron, 4);
      below = low;
    }
  }
  // Stumps along the notch, cut off clean, and the cuts of the blade in the stones beside them.
  for (const deg of [NOTCH.from - 2.2, NOTCH.to + 2]) {
    const [x, , z] = P(NOTCH.r0 - 0.1, deg, 0);
    mesh.lathe(x, Y.gallery - 0.3, z, [[0.06, 0], [0.036, 0.2], [0.036, 0.42 + next() * 0.2], [0, 0.44 + next() * 0.2]], iron, 6);
  }
}

export function ways(site: Site): void {
  const { mesh } = site;
  const cold = mixTone(TONE.step, TONE.cool, 0.2);
  const sand = mixTone(TONE.step, TONE.warm, 0.35);
  // Attic, broken stair, gallery.
  const attic = { r1: WIDE.r1 + 0.1, y: Y.attic, tone: cold };
  paved(site, { ...attic, from: LEDGE.back, to: LEDGE.from, r0: BROKEN.hut, broken: [true, true] });
  // Thin, as the blade passes below it, and carried by the beams of the gallery.
  paved(site, { ...attic, from: LEDGE.from, to: LEDGE.to, r0: LEDGE.r0, thick: 0.3, arms: 0 });
  paved(site, { ...attic, from: LEDGE.to, to: BROKEN.from, r0: BROKEN.r0, arms: 0 });
  paved(site, { ...attic, from: BROKEN.from, to: BROKEN.to, r0: BROKEN.r0 });
  paved(site, { ...attic, from: BROKEN.to, to: TURN.head, r0: WIDE.r0, broken: [true, false] });
  trail(mesh, 3.4, S.broken - 0.6, Y.attic + 0.004);
  ruins(site, LEDGE.from - 1.5, LEDGE.from - 12, LEDGE.r0 + 0.1, Y.attic, 3);
  ruins(site, BROKEN.from - 1, BROKEN.to + 1, BROKEN.r0, Y.attic, 9);
  flight(site, { from: TURN.head, to: TURN.lip, high: Y.attic, low: Y.landing, r0: STAIR.r0, r1: STAIR.r1, line: STAIR.mid });
  paved(site, { from: TURN.lip, to: TURN.gap[0], r0: STAIR.r0, r1: STAIR.r1 + 0.1, y: Y.landing, broken: [false, true], line: STAIR.mid, tone: cold });
  paved(site, { from: TURN.gap[1], to: TURN.landing, r0: WIDE.r0, r1: WIDE.r1 + 0.1, y: Y.landing, broken: [true, false], line: STAIR.mid, tone: cold });
  brokenEnd(site, TURN.gap[0], -1, STAIR.r0 + 0.2, STAIR.r1, Y.landing, 6);
  brokenEnd(site, TURN.gap[1], 1, WIDE.r0 + 0.3, WIDE.r1, Y.landing, 8);
  const gallery = { r1: WIDE.r1 + 0.1, y: Y.gallery, tone: sand };
  paved(site, { ...gallery, from: TURN.gallery[0], to: NOTCH.from, r0: WIDE.r0, broken: [false, true] });
  paved(site, { ...gallery, from: NOTCH.from, to: NOTCH.to, r0: NOTCH.r0 });
  paved(site, { ...gallery, from: NOTCH.to, to: TURN.gallery[1], r0: WIDE.r0, broken: [true, false] });
  trail(mesh, S.clocks + 15.4, S.gears - 0.9, Y.gallery + 0.004);
  ruins(site, NOTCH.from - 0.6, NOTCH.to + 0.6, NOTCH.r0, Y.gallery, 5);
  railing(site);
  flight(site, { from: TURN.gallery[1], to: TURN.stage[0], high: Y.gallery, low: Y.gears, r0: STAIR.r0, r1: STAIR.r1, line: STAIR.mid });
  // The works, and the balcony behind them.
  paved(site, { from: TURN.stage[0], to: TURN.stage[1], r0: STAIR.r0, r1: STAIR.r1 + 0.1, y: Y.gears, broken: [false, true], bands: 4 });
  planks(site, { ...WHEELS.a }, MEET.on, 4.56, 7.05, 1.4);
  paved(site, { from: TURN.balcony[0], to: TURN.balcony[1], r0: STAIR.r0, r1: STAIR.r1 + 0.1, y: Y.gears, broken: [true, true], bands: 4, line: STAIR.mid });
  // The flights down from there lie in the wall until he comes by for the second time.
  brokenEnd(site, TURN.balcony[1], -1, STAIR.r0 + 0.3, STAIR.r1, Y.gears, 7);
  for (const [from, to] of [TURN.near, TURN.far]) paved(site, { from, to, r0: BOARDS.r0, r1: BOARDS.r1 + 0.15, y: Y.hanging, bands: 6, arms: 5, broken: [from === TURN.near[0], false] });
  brokenEnd(site, TURN.near[0], 1, STAIR.r0 + 0.2, STAIR.r1, Y.hanging, 6);
  trail(mesh, S.window - 6, S.chains + 16, Y.hanging + 0.004, (_, deg) => !overBoards(deg));
  lastStair(site);

  // Around the glass of the dial.
  paved(site, { from: 0, to: -360, r0: DIAL.r + 0.32, r1: DIAL.rim + 0.1, y: Y.dial, bands: 2, arms: 0, tone: mixTone(TONE.step, TONE.red, 0.16) });
}

/** What is left of the last stair: twelve degrees of it, the landing before the door in the wall, and a torn end. Below and behind that it is walled up. */
function lastStair(site: Site): void {
  const { mesh, next } = site;
  const sand = mixTone(TONE.step, TONE.warm, 0.35);
  const [head, shut] = [TURN.far[1], -472];
  flight(site, { from: head, to: TORN.from, high: Y.hanging, low: TORN.y, r0: LAST.r0, r1: LAST.r1, line: LAST.mid, arms: 0, ragged: 0.12, tone: sand });
  paved(site, { from: TORN.from, to: TORN.to, r0: LAST.r0, r1: LAST.r1 + 0.2, y: TORN.y, tone: sand, broken: [false, true], bands: 3, arms: 0 });
  trail(mesh, S.ledge, S.ledge + 3.6, null);
  brokenEnd(site, TORN.to, -1, LAST.r0 + 0.2, LAST.r1, TORN.y, 5);
  // The masonry goes on where the stair is gone, ragged on top.
  const long = shut - head;
  const count = 36;
  const old = (deg: number): number => Y.hanging + ((Y.dial - Y.hanging) * (deg - head)) / (TURN.foot - head);
  const tops = Array.from({ length: count }, (_, i) => {
    const deg = head + (long * (i + 1)) / count;
    if (deg > TORN.from) return old(deg) - 0.3;
    if (deg > TORN.to) return TORN.y - 0.35;
    return Math.max(Y.dial + 3.2, old(deg)) - next() * 0.9;
  });
  const dark: Look = { color: scale(TONE.dark, 0.7), skin: Skin.stone };
  for (const [i, top] of tops.entries()) {
    const [a, b] = [head + (long * i) / count, head + (long * (i + 1)) / count];
    let y: number = Y.dial;
    for (let row = 0; y < top - 0.05; row++) {
      const y1 = Math.min(top, y + 0.62);
      const shift = row % 2 ? 0.5 : 0;
      const [d0, d1] = [a + (b - a) * (shift - 0.5) * 0.9, b + (b - a) * (shift - 0.5) * 0.9];
      const f: Four = [P(LAST.r0 + 0.02, d0, y + 0.03), P(LAST.r0 + 0.02, d1, y + 0.03), P(LAST.r0 + 0.02, d1, y1 - 0.03), P(LAST.r0 + 0.02, d0, y1 - 0.03)];
      const back = f.map((p) => [p[0] * 1.03, p[1], p[2] * 1.03]) as unknown as Four;
      stone(mesh, back, f, { color: stoneTone(next, scale(TONE.stone, 0.85), 0.8), skin: Skin.stone }, { bevel: 0.05, skip: "0" });
      y = y1;
    }
    face(mesh, [P(LAST.r0 + 0.12, a, Y.dial), P(LAST.r0 + 0.12, b, Y.dial), P(LAST.r0 + 0.12, b, top), P(LAST.r0 + 0.12, a, top)], P(-1, a, 0), dark);
    // Rubble fills it behind.
    if (b < TORN.to) wedge(mesh, LAST.r0 + 0.1, LAST.r1 + 0.2, a, b, top - next() * 0.3, top - next() * 0.3, 0.5, { color: stoneTone(next, TONE.under), skin: Skin.stone }, { bevel: 0.08 });
  }
  const end = frameAt(mesh, ...P((LAST.r0 + LAST.r1) / 2, shut - 0.4, Y.dial), (shut - 0.4) * DEG);
  for (let y = 0; y < 3.2; y += 0.62) end.box(0, y, 0, 0.3, 0.6, LAST.r1 - LAST.r0 + 0.1, { color: stoneTone(next), skin: Skin.stone }, { bevel: 0.05, skip: "0" });
}

/** Where a plank leads over from the third wheel, in the metres of its mover. */
export function drawbridge(site: Site): void {
  planks(site, { x: WHEELS.c.x, y: 0, z: WHEELS.c.z }, MEET.off, 5.95, 9.05, 1.4);
}

