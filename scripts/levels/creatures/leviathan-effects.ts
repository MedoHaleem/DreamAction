import { Euler, Matrix4, Quaternion, Vector3 } from "three";
import type { V3 } from "../../../src/arena/fight";
import { FALLEN, type Leviathan, sideOf, spineOf, stanceAt, STREAM, streamOf, WHEN, wornOf } from "../../../src/levels/foes/leviathan";
import { ahead, type Bolt, type Spot, type World, type Zone } from "../../../src/levels/world";
import { doingOf } from "../../../src/levels/meet";
import { hex, type Look, PaintMesh, random, type Rgb, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { createHerd } from "../../arena/creatures/herd";
import { facet, lerp, smooth } from "../../arena/creatures/rig";
import type { Effects, Quick } from "../things";
import { away } from "./leviathan-body";
import { drawn } from "./leviathan";
import { coil, tailAt, within } from "./leviathan-coil";

/** The Leviathan's water, spray, wave, burning oil and shadow, the outlines of all its dangers, and its sounds. */

const [EMBER, HOT, DULL, GOLD] = [hex("#ff4a22"), hex("#ff8a4a"), hex("#8a2412"), hex("#ffd75e")];
const [FOAM, PALE, WATER, DEPTH, SOOT] = [hex("#d6ebe4"), hex("#8fc4be"), hex("#2f7d84"), hex("#174a55"), hex("#070b12")];
const TAU = Math.PI * 2;
const look = (color: Rgb, glow = 0): Look => ({ color, glow });

/** Foam around whatever comes out of the water: one low, lapping ring with a torn edge. One metre in radius. */
function foamRing(): PaintMesh {
  const mesh = new PaintMesh();
  const chance = random(5);
  const n = 22;
  const rows = Array.from({ length: n }, (_, i): Vec3[] => {
    const a = (i / n) * TAU;
    const at = (far: number, y: number): Vec3 => [Math.sin(a) * far, y, Math.cos(a) * far];
    const crest = 1.02 + chance() * 0.06;
    return [at(0.84, 0.02), at(crest, 0.07 + chance() * 0.07), at(crest + 0.1 + chance() * 0.08, 0.03), at(1.24 + chance() * 0.26, 0)];
  });
  rows.forEach((row, i) => {
    const next = rows[(i + 1) % n]!;
    for (let k = 0; k < 3; k++) {
      const color = [PALE, FOAM, i % 3 ? PALE : WATER][k]!;
      away(mesh, [0, -4, 0], row[k]!, next[k]!, next[k + 1]!, look(color));
      away(mesh, [0, -4, 0], row[k]!, next[k + 1]!, row[k + 1]!, look(k === 1 && i % 2 ? PALE : color));
    }
  });
  return mesh;
}
/** Water thrown up: a ring of narrow jets, every one bent outwards and drawn out into a point that hangs over. One metre in radius and one high. */
const JETS = 38;
const JET = ((): readonly { a: number; tall: number; out: number }[] => {
  const chance = random(9);
  return Array.from({ length: JETS }, (_, i) => ({ a: ((i + chance() * 0.6) / JETS) * TAU, tall: (i % 3 === 0 ? 0.8 : i % 3 === 1 ? 0.45 : 0.62) + chance() * 0.2, out: 1.12 + chance() * 0.34 }));
})();
function crown(): PaintMesh {
  const mesh = new PaintMesh();
  const chance = random(9);
  JET.forEach(({ a, tall, out }, i) => {
    const at = (far: number, y: number, side: number): Vec3 => [Math.sin(a) * far + Math.cos(a) * side, y, Math.cos(a) * far - Math.sin(a) * side];
    const wide = 0.05 + chance() * 0.03;
    const rows = [[0.8, 0, wide], [0.88, tall * 0.55, wide * 0.8], [lerp(0.9, out, 0.55), tall * 0.95, wide * 0.42]] as const;
    const tip = at(out, tall * (0.8 + chance() * 0.2), 0.02);
    const tones = i % 2 ? [WATER, PALE, FOAM] : [DEPTH, WATER, PALE];
    for (let k = 0; k < 2; k++) {
      const [[f0, y0, w0], [f1, y1, w1]] = [rows[k]!, rows[k + 1]!];
      for (const [p, q, r] of [[at(f0, y0, -w0), at(f0, y0, w0), at(f1, y1, w1)], [at(f0, y0, -w0), at(f1, y1, w1), at(f1, y1, -w1)]] as const) {
        facet(mesh, p, q, r, look(tones[k]!));
        facet(mesh, p, r, q, look(tones[k + 1]!));
      }
    }
    const [f, y, w] = rows[2]!;
    facet(mesh, at(f, y, -w), at(f, y, w), tip, look(FOAM));
    facet(mesh, at(f, y, -w), tip, at(f, y, w), look(tones[2]!));
  });
  return mesh;
}
/** What the jets break up into: drops where their points were. */
function beads(): PaintMesh {
  const mesh = new PaintMesh();
  const chance = random(9);
  JET.forEach(({ a, tall, out }, i) => {
    for (const share of i % 2 ? [1, 0.7] : [0.92]) {
      const r = (0.02 + chance() * 0.025) * share;
      const [far, y] = [lerp(0.95, out, share), tall * share + chance() * 0.1];
      const c: Vec3 = [Math.sin(a) * far, y, Math.cos(a) * far];
      const belt = Array.from({ length: 3 }, (_, k): Vec3 => [c[0] + Math.sin((k / 3) * TAU) * r, c[1], c[2] + Math.cos((k / 3) * TAU) * r]);
      belt.forEach((p, k) => {
        away(mesh, c, p, belt[(k + 1) % 3]!, [c[0], c[1] + r * 1.9, c[2]], look(FOAM));
        away(mesh, c, p, belt[(k + 1) % 3]!, [c[0], c[1] - r, c[2]], look(PALE));
      });
    }
  });
  return mesh;
}
/** A metre and a half of breaking wave, running towards +z: a hollow back of deep water, streaked with foam, and a lip that breaks into claws. */
const SURF = 1.5;
function surf(): PaintMesh {
  const mesh = new PaintMesh();
  const chance = random(21);
  const line = [[-1.7, 0], [-1.2, 0.26], [-0.72, 0.62], [-0.3, 1.04], [0.08, 1.34], [0.42, 1.4], [0.6, 1.18], [0.42, 0.98], [0.2, 0.6], [0.26, 0.24], [0.5, 0]] as const;
  const tones = [DEPTH, DEPTH, WATER, WATER, PALE, FOAM, PALE, WATER, DEPTH, PALE] as const;
  const n = 7;
  // Its edges are the same on both sides, so that one piece goes on in the next.
  const points = Array.from({ length: n + 1 }, (_, i) => line.map(([z, y], k): Vec3 => {
    const own = i === 0 || i === n ? 0 : 1;
    const crest = k > 3 && k < 8;
    return [(i / n - 0.5 + own * (chance() - 0.5) * 0.06) * SURF, y * (1 + own * (chance() - 0.5) * (crest ? 0.2 : 0.1)), z + own * (chance() - 0.5) * (crest ? 0.24 : 0.1)];
  }));
  for (let i = 0; i < n; i++) {
    const inside: Vec3 = [((i + 0.5) / n - 0.5) * SURF, 0.45, -0.15];
    for (let k = 0; k < line.length - 1; k++) {
      const [a, b, c, d] = [points[i]![k]!, points[i + 1]![k]!, points[i + 1]![k + 1]!, points[i]![k + 1]!];
      // Streaks run up its back, and a few reach the lip.
      const streak = (i * 3 + k) % 7 === 0 || (i * 5 + k * 2) % 11 === 0;
      const tone = tones[k]!;
      away(mesh, inside, a, b, c, look(streak && k < 5 ? PALE : tone));
      away(mesh, inside, a, c, d, look(k === 5 || (k === 4 && i % 2) ? FOAM : k === 8 && i % 3 === 0 ? WATER : tone));
    }
    // Claws of foam that hang from the lip, bent forwards.
    for (const share of [0.25, 0.72]) {
      const lip = points[i]![6]!;
      const next = points[i + 1]![6]!;
      const root: Vec3 = [lerp(lip[0], next[0], share), lerp(lip[1], next[1], share), lerp(lip[2], next[2], share)];
      const [long, wide] = [0.16 + chance() * 0.2, 0.05 + chance() * 0.03];
      const [l, r, up]: Vec3[] = [[root[0] - wide, root[1], root[2] - 0.03], [root[0] + wide, root[1] + 0.01, root[2] - 0.03], [root[0], root[1] + 0.1, root[2] + 0.02]] as Vec3[];
      const knee: Vec3 = [root[0] + (chance() - 0.5) * 0.06, root[1] + 0.05, root[2] + long * 0.6];
      const tip: Vec3 = [knee[0], root[1] - 0.12 - chance() * 0.08, root[2] + long];
      for (const [p, q, tone] of [[l!, up!, FOAM], [up!, r!, FOAM], [r!, l!, PALE]] as const) {
        away(mesh, root, p, q, knee, look(tone));
        away(mesh, root, p, knee, tip, look(tone === FOAM ? PALE : WATER));
      }
    }
  }
  for (const [i, x] of [[0, -9], [n, 9]] as const) for (let k = 0; k < line.length - 1; k++) away(mesh, [-x, 0.5, 0], points[i]![k]!, points[i]![k + 1]!, [points[i]![0]![0], 0.35, -0.1], look(k > 3 && k < 7 ? PALE : k % 2 ? WATER : DEPTH));
  return mesh;
}
/** A clot of the burning spray it breathes: a lump with a torn tail, flying towards +z. About one metre long, and as wide as `wide` says. */
const [RED, BLOOD] = [hex("#d92d12"), hex("#b8200f")];
function clot(seed: number, wide: number, tails: number): PaintMesh {
  const mesh = new PaintMesh();
  lump(mesh, seed, wide, tails, [0, 0, 0], 0);
  // A second, smaller one goes across it, so that it has no even outline from in front.
  lump(mesh, seed + 40, wide * 0.72, tails, [wide * 0.55, wide * -0.4, -0.12], 0.5);
  return mesh;
}
function lump(whole: PaintMesh, seed: number, wide: number, tails: number, [ox, oy, oz]: Vec3, across: number): void {
  const mesh = whole;
  const chance = random(seed);
  const flat = 0.55 + chance() * 0.2;
  const n = 6;
  const rings = [[0.42, 0.45], [0.2, 1], [-0.08, 0.8]] as const;
  const at = (ring: number, i: number): Vec3 => { const [z, r] = rings[ring]!; const a = ((i + ring * 0.5) / n) * TAU; const far = r * wide * bumps[(i % n) + ring * n]!; return [ox + Math.cos(a) * far, oy + Math.sin(a) * far * flat + z * across, oz + z]; };
  const bumps = Array.from({ length: n * 3 }, () => 0.55 + chance() * 0.9);
  const heart: Vec3 = [ox, oy, oz + 0.1];
  for (let i = 0; i < n; i++) {
    away(mesh, heart, at(0, i), at(0, i + 1), [ox, oy + 0.56 * across, oz + 0.56], look(EMBER, i % 2 ? 1.15 : 1));
    for (let r = 0; r < 2; r++) {
      away(mesh, heart, at(r, i), at(r, i + 1), at(r + 1, i), look(r ? RED : EMBER, i % 2 ? 1.05 : 0.95));
      away(mesh, heart, at(r, i + 1), at(r + 1, i + 1), at(r + 1, i), look(r ? BLOOD : RED, i % 2 ? 1 : 0.88));
    }
    // Every other corner of its back is drawn out into a rag.
    const long = i % Math.round(n / tails) === 0 ? 0.5 + chance() * 0.35 : 0.1;
    const [p, q] = [at(2, i), at(2, i + 1)];
    const end: Vec3 = [(p[0] + q[0]) * 0.55 + (chance() - 0.5) * wide * 0.6, (p[1] + q[1]) * 0.55 + (chance() - 0.5) * wide * 0.6, oz - 0.1 - long];
    away(mesh, heart, p, q, end, look(i % 2 ? RED : BLOOD, 1));
    away(mesh, [end[0] * 3, end[1] * 3, oz - 0.2], p, q, end, look(BLOOD, 0.8));
  }
}
/**
 * Where the stream is still one: a thorn of fire that begins in the throat, is widest between the teeth and frays out. One metre
 * long; every edge of it is torn in its own way.
 */
function thorn(): PaintMesh {
  const mesh = new PaintMesh();
  const chance = random(15);
  const n = 7;
  const rings = [[0.02, 0.028, 0], [0.16, 0.05, 0.1], [0.34, 0.088, 0.25], [0.5, 0.07, 0.6], [0.7, 0.045, 0.8]] as const;
  const tones = [hex("#ff9a5c"), hex("#ffd0a8"), hex("#ff9a5c"), HOT, EMBER];
  const points = rings.map(([z, r, wild], k) => Array.from({ length: n }, (_, i): Vec3 => {
    const a = ((i + (k % 2) * 0.5) / n) * TAU;
    const far = r * (1 + (chance() - 0.5) * wild);
    return [Math.cos(a) * far, Math.sin(a) * far, z + (chance() - 0.5) * 0.08 * wild];
  }));
  points.forEach((ring, k) => ring.forEach((p, i) => {
    const q = ring[(i + 1) % n]!;
    const next = points[k + 1];
    if (k === 0) away(mesh, [0, 0, 0.2], p, q, [0, 0, -0.03], look(tones[0]!, 1.3));
    if (next) {
      away(mesh, [0, 0, 0.35], p, q, next[(i + (k % 2)) % n]!, look(i % 3 ? tones[k]! : tones[k + 1]!, 1.35));
      away(mesh, [0, 0, 0.35], next[i]!, next[(i + 1) % n]!, ring[(i + 1 - (k % 2)) % n]!, look(tones[k + 1]!, 1.2));
    } else away(mesh, [0, 0, 0.35], p, q, [(p[0] + q[0]) * (0.3 + chance() * 0.5), (p[1] + q[1]) * (0.3 + chance() * 0.5), 0.84 + (i % 3) * 0.08], look(i % 2 ? EMBER : RED, 1.1));
  }));
  return mesh;
}
/** What the spray leaves on the planks: a flat spot with seven unequal corners, glowing or going out. */
function spot(hot: boolean): PaintMesh {
  const mesh = new PaintMesh();
  const chance = random(hot ? 41 : 43);
  const rim = Array.from({ length: 7 }, (_, i): Vec3 => { const a = ((i + chance() * 0.5) / 7) * TAU; const r = 0.62 + chance() * 0.42; return [Math.sin(a) * r, 0.004, Math.cos(a) * r]; });
  rim.forEach((p, i) => {
    const q = rim[(i + 1) % 7]!;
    const inner = (v: Vec3): Vec3 => [v[0] * 0.5, 0.018, v[2] * 0.5];
    const [edge, heart] = hot ? [look(i % 3 ? BLOOD : EMBER, 0.95), look(i % 2 ? EMBER : RED, 1.15)] : [look(i % 3 ? SOOT : DULL, i % 3 ? 0 : 0.45), look(i % 2 ? DULL : hex("#4a1610"), 0.4)];
    away(mesh, [0, -3, 0], p, q, inner(q), edge);
    away(mesh, [0, -3, 0], p, inner(q), inner(p), edge);
    away(mesh, [0, -3, 0], inner(p), inner(q), [0, 0.02, 0], heart);
  });
  return mesh;
}
/** One lick of flame, a metre high: a leaning, twisted drop. */
function flame(): PaintMesh {
  const mesh = new PaintMesh();
  const rings = [[0, 0.14, 0], [0.22, 0.24, 0.02], [0.5, 0.17, 0.09], [0.76, 0.08, 0.03]] as const;
  const at = (n: number, i: number): Vec3 => { const [y, r, lean] = rings[n]!; const a = (i / 5) * TAU + n * 0.5; return [Math.sin(a) * r + lean, y, Math.cos(a) * r]; };
  for (let i = 0; i < 5; i++) {
    for (let n = 0; n < 3; n++) {
      const color = n === 0 ? hex("#ffb060") : n === 1 ? HOT : EMBER;
      away(mesh, [0.03, 0.3, 0], at(n, i), at(n, i + 1), at(n + 1, i + 1), look(color, 1.6));
      away(mesh, [0.03, 0.3, 0], at(n, i), at(n + 1, i + 1), at(n + 1, i), look(i % 2 ? color : EMBER, 1.4));
    }
    away(mesh, [0.03, 0.6, 0], at(3, i), at(3, i + 1), [0.1, 1, 0.02], look(hex("#d92d12"), 1.4));
  }
  return mesh;
}
/** A clot of burning oil, half a metre through. */
function glob(): PaintMesh {
  const mesh = new PaintMesh();
  const rings = [[0.24, 0.1], [0.1, 0.26], [-0.08, 0.25], [-0.21, 0.13]] as const;
  const at = (n: number, i: number): Vec3 => { const a = ((i + n * 0.5) / 7) * TAU; const r = rings[n]![1] * (1 + 0.18 * Math.sin(i * 2.7 + n)); return [Math.sin(a) * r, rings[n]![0], Math.cos(a) * r]; };
  const [warm, hot] = [hex("#e83a1a"), hex("#ff6a30")];
  for (let i = 0; i < 7; i++) {
    away(mesh, [0, 0, 0], at(0, i), at(0, i + 1), [0, 0.3, 0], look(i % 3 ? EMBER : hot, 1.25));
    away(mesh, [0, 0, 0], at(3, i), at(3, i + 1), [0, -0.27, 0], look(DULL, 1));
    for (let n = 0; n < 3; n++) {
      const tone = [EMBER, warm, RED][n]!;
      away(mesh, [0, 0, 0], at(n, i), at(n, i + 1), at(n + 1, i), look(tone, 1.1));
      away(mesh, [0, 0, 0], at(n, i + 1), at(n + 1, i + 1), at(n + 1, i), look(i % 3 ? tone : BLOOD, 0.95));
    }
  }
  return mesh;
}
/** A puddle that burns: black oil that has run out unevenly, with embers along its rim. One metre in radius. */
function puddle(): PaintMesh {
  const mesh = new PaintMesh();
  const chance = random(33);
  const n = 17;
  const ringOf = (far: number, much: number, y: number): Vec3[] => Array.from({ length: n }, (_, i): Vec3 => { const a = (i / n) * TAU; const r = far + (chance() - 0.5) * much; return [Math.sin(a) * r, y, Math.cos(a) * r]; });
  const [edge, rim, mid] = [ringOf(0.93, 0.14, 0.01), ringOf(0.8, 0.14, 0.05), ringOf(0.42, 0.3, 0.06)];
  const under: Vec3 = [0, -3, 0];
  edge.forEach((p, i) => {
    const j = (i + 1) % n;
    const hot = [1.3, 0.5, 0.9, 0.25][i % 4]!;
    away(mesh, under, p, edge[j]!, rim[j]!, look(hot > 0.8 ? EMBER : DULL, hot));
    away(mesh, under, p, rim[j]!, rim[i]!, look(DULL, hot * 0.7));
    away(mesh, under, rim[i]!, rim[j]!, mid[j]!, look(i % 5 === 0 ? DULL : SOOT, i % 5 === 0 ? 0.6 : 0));
    away(mesh, under, rim[i]!, mid[j]!, mid[i]!, look(i % 7 === 3 ? EMBER : hex("#141a24"), i % 7 === 3 ? 1 : 0));
    away(mesh, under, mid[i]!, mid[j]!, [0, 0.06, 0], look(i % 3 ? SOOT : hex("#141a24")));
  });
  return mesh;
}
/** A flat dark patch: its shadow under the planks. */
function blot(): PaintMesh {
  const mesh = new PaintMesh();
  for (let i = 0; i < 12; i++) {
    const at = (k: number): Vec3 => [Math.sin((k / 12) * TAU), 0, Math.cos((k / 12) * TAU)];
    facet(mesh, at(i), at(i + 1), [0, 0, 0], look(hex("#0a1a24")));
  }
  return mesh;
}
/** The hole it leaves in the deck: black water, and planks that stand up around it. About 1.7 m in radius. */
function wreck(): PaintMesh {
  const mesh = new PaintMesh();
  const chance = random(57);
  const n = 17;
  for (let i = 0; i < n; i++) {
    const [a, b] = [(i / n) * TAU, ((i + 1) / n) * TAU];
    facet(mesh, [Math.sin(a) * 1.5, 0.02, Math.cos(a) * 1.5], [Math.sin(b) * 1.5, 0.02, Math.cos(b) * 1.5], [0, 0.02, 0], look(SOOT));
    const [long, up, wide] = [0.75 + chance() * 0.7, 0.35 + chance() * 0.75, 0.12 + chance() * 0.09];
    const m = a + chance() * 0.25;
    // A plank hinges on its outer end; the inner one is torn and points up.
    const at = (far: number, side: number, y: number): Vec3 => [Math.sin(m) * far + Math.cos(m) * side, y, Math.cos(m) * far - Math.sin(m) * side];
    const [outer, inner] = [1.45 + long * 0.55, 1.45 - long * 0.45 * Math.cos(up)];
    const high = long * Math.sin(up);
    const [p, q, r, s] = [at(outer, -wide, 0.02), at(outer, wide, 0.02), at(inner, wide * 0.8, high), at(inner - 0.1, -wide * 0.9, high * 1.15 + 0.06)];
    const under = (v: Vec3): Vec3 => [v[0], v[1] - 0.07, v[2]];
    const wood = hex(["#4b3a30", "#5a4636", "#3b2f2a", "#66503c"][i % 4]!);
    const middle = under(at((outer + inner) / 2, 0, high / 2));
    for (const [u, v, w, tone] of [[p, q, r, wood], [p, r, s, wood], [under(p), under(r), under(q), hex("#231b1a")], [under(p), under(s), under(r), hex("#231b1a")], [q, under(q), under(r), hex("#2f2523")], [q, under(r), r, hex("#2f2523")], [p, s, under(s), hex("#2f2523")], [p, under(s), under(p), hex("#2f2523")], [r, under(r), under(s), hex("#8a7050")], [r, under(s), s, hex("#8a7050")]] as const) away(mesh, middle, u, v, w, look(tone));
  }
  return mesh;
}

/** How many clots and how many tongues are in the air at once, and how fast they fly, in metres a second. */
const [CLOTS, SPRAY] = [24, 16];
/** By how much the middle of the stream flies above the straight line between its ends, in metres. */
const BOW = 0.4;

interface Splash extends Spot {
  /** On the world's clock. */
  since: number;
  lasts: number;
  wide: number;
  high: number;
  turn: number;
}

/** An outline of ember on the floor. */
function frame(quick: Quick, zone: Zone, glow: number, wide = 0.08): (left: number, front: number, up?: number) => V3 {
  const [hw, hd, turn] = [zone.hw!, zone.hd!, zone.turn!];
  const at = (left: number, front: number, up = 0.04): V3 => { const p = ahead({ x: zone.x, y: zone.y, z: zone.z, heading: turn }, front, left, up); return [p.x, p.y, p.z]; };
  for (const side of [-1, 1]) {
    quick.box(at(side * hw, 0), [wide, 0.03, hd * 2], EMBER, glow, [0, turn, 0]);
    quick.box(at(0, side * hd), [hw * 2, 0.03, wide], EMBER, glow, [0, turn, 0]);
  }
  return at;
}

export const effects: Effects = (kit) => {
  const { quick } = kit;
  const things = {
    foam: kit.thing(foamRing(), 10), crown: kit.thing(crown(), 14), beads: kit.thing(beads(), 14), surf: kit.thing(surf(), 20),
    clot: kit.thing(clot(3, 0.3, 3), CLOTS), tongue: kit.thing(clot(8, 0.17, 2), CLOTS + 16), thorn: kit.thing(thorn(), 1), hot: kit.thing(spot(true), 90), cold: kit.thing(spot(false), 90), glob: kit.thing(glob(), 8),
    puddle: kit.thing(puddle(), 14), flame: kit.thing(flame(), 98), blot: kit.thing(blot(), 16), wreck: kit.thing(wreck(), 1),
  };
  const log = createHerd(kit.view, coil, 1);
  let splashes: Splash[] = [];
  let wake: Spot[] = [];
  let scorch: (Spot & { since: number; turn: number; wide: number })[] = [];
  let [drops, spray, now, heard, oozes] = [0, 0, 0, 0, 0];
  /** The hole in the deck, which stays a little longer than it does. */
  let hole: (Spot & { t: number; left: number }) | null = null;
  const last = { water: 0 };
  /** What it still does after its fall: the rules know it no longer. */
  let dying: (Spot & { heading: number; way: number; water: number; t: number }) | null = null;
  const [place, turned, about, size, way] = [new Matrix4(), new Quaternion(), new Euler(0, 0, 0, "YXZ"), new Vector3(), new Vector3()];
  const put = (thing: { put(at: Matrix4): void }, x: number, y: number, z: number, turn: number, wide: number, high = wide, deep = wide): void => thing.put(place.compose(way.set(x, y, z), turned.setFromEuler(about.set(0, turn, 0)), size.set(wide, high, deep)));
  const splash = (at: Spot, wide: number, high: number, lasts = 0.52): void => {
    splashes.push({ x: at.x, y: at.y, z: at.z, since: now, lasts, wide, high, turn: at.x * 3 + at.z });
    kit.burst([at.x, at.y + 0.4, at.z], Math.round(12 + wide * 7), PALE, 3.4 + high * 1.6, 0.11);
  };
  const boss = (w: World): Leviathan | undefined => w.foes.find(({ who }) => who === "leviathan") as Leviathan | undefined;

  const showZone = (zone: Zone, w: World): void => {
    const near = Math.min(1, zone.t / zone.warn);
    const on = zone.t >= zone.warn;
    const glow = on ? 2 : 0.7 + near * 0.9;
    switch (zone.kind) {
      case "leviathan-bite": {
        // Two rows of teeth that close on the middle as the time runs out.
        const at = frame(quick, zone, glow);
        const [hw, hd, turn] = [zone.hw!, zone.hd!, zone.turn!];
        const count = Math.round(hd * 2.2);
        for (let i = 0; i < count; i++) for (const side of [-1, 1]) {
          const front = -hd + ((i + (side > 0 ? 0.25 : 0.75)) / count) * hd * 2;
          const long = 0.16 + near * (hw - 0.14);
          quick.box(at(side * (hw - long / 2), front, 0.035), [long, 0.02, 0.3], on ? HOT : EMBER, glow * 0.8, [0, turn, 0]);
        }
        return;
      }
      case "leviathan-wave": {
        const [hw, hd, turn] = [zone.hw!, zone.hd!, zone.turn!];
        const left = w.foes.length ? 1 : 0;
        if (!on) {
          const at = frame(quick, zone, glow);
          for (let x = -hw + 0.6; x < hw; x += 1.5) for (const side of [-0.28, 0.28]) quick.box(at(x + side, 0.2 + near * 1.1 - Math.abs(side)), [0.75, 0.02, 0.1], EMBER, glow * 0.7, [0, turn + Math.sign(side) * 0.75, 0]);
          return;
        }
        const run = zone.t - zone.warn;
        const high = smooth(0, 0.22, run) * (1 - smooth(zone.lasts - 0.45, zone.lasts, run)) * (0.94 + 0.08 * Math.sin(run * 9));
        const count = Math.max(1, Math.round((hw * 2) / SURF));
        const at = (x: number, front: number, up = 0): V3 => { const p = ahead({ x: zone.x, y: zone.y, z: zone.z, heading: turn }, front, x, up); return [p.x, p.y, p.z]; };
        for (let i = 0; i < count; i++) {
          const x = -hw + ((i + 0.5) / count) * hw * 2;
          const [px, py, pz] = at(x, 0, -0.03);
          put(things.surf, px, py, pz, turn, (hw * 2) / count / SURF, 0.04 + high * (0.92 + 0.12 * Math.sin(i * 2.3 + run * 7)), 1);
        }
        // The wind takes drops off its lip.
        if (high > 0.5 && Math.random() < 0.5) kit.burst(at((Math.random() - 0.5) * hw * 2, 0.6, 1.35 * high), 2, FOAM, 2.2, 0.08);
        // Ember at its foot says how near is too near.
        quick.box(at(0, hd + 0.05, 0.05), [hw * 2, 0.04, 0.1], EMBER, 1.6 * left + 0.4, [0, turn, 0]);
        return;
      }
      case "leviathan-coil": {
        const at = frame(quick, zone, glow, on ? 0.1 : 0.08);
        const { hw, slides } = FALLEN;
        if (!on) {
          quick.box(at(0, 0, 0.02), [hw * 2 * near, 0.015, zone.hd! * 1.8], DULL, 0.5, [0, zone.turn!, 0]);
          // And which way it will roll.
          for (let i = -3; i <= 3; i++) for (const side of [-0.3, 0.3]) quick.box(at(i * 1.9 + side, zone.hd! + 0.6 + near * (slides - 1.4) - Math.abs(side) * 1.1, 0.03), [0.8, 0.02, 0.1], EMBER, glow * 0.7, [0, zone.turn! + Math.sign(side) * 0.8, 0]);
        }
        return;
      }
      case "leviathan-swallow": {
        quick.hoop([zone.x, zone.y + 0.05, zone.z], zone.r!, 0.12, EMBER, glow, 30);
        // Teeth again, all around, closing.
        for (let i = 0; i < 14; i++) {
          const a = (i / 14) * TAU + zone.t * 0.6;
          const long = zone.r! * (0.18 + near * 0.72);
          const far = zone.r! - long / 2;
          quick.box([zone.x + Math.sin(a) * far, zone.y + 0.045, zone.z + Math.cos(a) * far], [0.16, 0.02, long], on ? HOT : EMBER, glow * 0.8, [0, a, 0]);
        }
        return;
      }
      case "leviathan-oil": {
        const left = 1 - smooth(zone.warn + zone.lasts - 0.7, zone.warn + zone.lasts, zone.t);
        const wide = zone.r! * (0.25 + 0.75 * smooth(0, zone.warn, zone.t)) * (0.3 + 0.7 * left);
        put(things.puddle, zone.x, zone.y + 0.01, zone.z, zone.id * 1.7, wide, 1, wide);
        quick.hoop([zone.x, zone.y + 0.04, zone.z], zone.r!, 0.06, EMBER, on ? 1.4 * left : glow, 20);
        for (let i = 0; i < 7; i++) {
          const a = i * 2.4 + zone.id;
          const far = wide * (0.14 + (i % 3) * 0.29);
          const lick = (0.42 + 0.3 * Math.sin(zone.t * (6 + i * 0.7) + i * 2) + (i % 2) * 0.22) * left * smooth(0, zone.warn, zone.t);
          if (lick > 0.03) put(things.flame, zone.x + Math.sin(a) * far, zone.y + 0.03, zone.z + Math.cos(a) * far, a + zone.t * (i % 2 ? 1.6 : -1.3), 0.75 * left, lick * 1.35);
        }
      }
    }
  };
  /** It falls across the deck, lies there, and is dragged back into the river. */
  const showDying = (one: NonNullable<typeof dying>, dt: number, dream: number): void => {
    const was = one.t;
    one.t += dt;
    const { bursts, falls, drags, under } = WHEN.death;
    if (one.t > under + 1.2) return void (dying = null);
    const at = (when: number): boolean => was < when && one.t >= when;
    const level = one.y - one.water;
    const { knots } = stanceAt("death", one.t, one.way);
    const spine = spineOf({ knots });
    const head = ahead(one, knots[6][2], knots[6][0], knots[6][1]);
    let [found, above] = [0, spine.at(0).p[1] + one.water];
    for (let down = 0.25; down < 12 && found < 2; down += 0.25) {
      const { p } = spine.at(down);
      if (above * (p[1] + one.water) < 0) {
        const spot = ahead(one, p[2], p[0]);
        put(things.foam, spot.x, level + 0.01, spot.z, dream * 0.4 + found, 1 + 0.2 * smooth(drags, under, one.t), 1.2);
        found++;
      }
      above = p[1] + one.water;
    }
    if (at(bursts)) {
      // The bag of oil goes up, and rains down as sparks.
      kit.burst([head.x, head.y - 0.7, head.z], 70, hex("#ffb02e"), 9, 0.17);
      kit.burst([head.x, head.y - 0.7, head.z], 40, EMBER, 6, 0.14);
      kit.sound("weak", head, 2.6, 0.5);
      kit.sound("phone-blast", head, 2.2, 0.6);
      kit.shake(1.6);
    }
    if (one.t > bursts && one.t < bursts + 0.8 && Math.random() < dt * 40) kit.burst([head.x, head.y - 0.6, head.z], 3, Math.random() < 0.6 ? hex("#ffb02e") : EMBER, 2, 0.11);
    if (at(1.55)) kit.sound("boss-creak", head, 2.4, 0.45);
    if (at(falls)) {
      for (let i = 0; i < 9; i++) {
        const { p } = spine.at(i * 0.55);
        const spot = ahead(one, p[2], p[0]);
        kit.burst([spot.x, one.y + 0.15, spot.z], 7, i % 2 ? PALE : hex("#5a4636"), 4.6, 0.14);
      }
      kit.sound("boss-fall", head, 2.6, 0.7);
      kit.sound("pursuer-slam", head, 2.4, 0.5);
      kit.shake(3);
    }
    if (at(falls + 0.55)) {
      kit.sound("boss-land", head, 1.4, 0.7);
      kit.shake(0.9);
    }
    if (at(drags + 0.05)) kit.sound("boss-creak", head, 2, 0.6);
    // Its teeth tear up the planks as it goes.
    if (one.t > drags && head.y > one.y + 0.4 && Math.random() < dt * 45) kit.burst([head.x + (Math.random() - 0.5) * 0.8, one.y + 0.1, head.z + (Math.random() - 0.5) * 0.8], 2, hex(Math.random() < 0.6 ? "#8a7050" : "#4b3a30"), 2.4, 0.1);
    if (at(4.62)) {
      splash({ ...ahead(one, 1, 1), y: level }, 1.9, 1.7, 0.7);
      kit.sound("angel-land", head, 1.8, 0.6);
    }
    if (one.t > 4.62) for (let i = 0; i < 2; i++) put(things.foam, one.x, level, one.z, dream * 0.3 + i, (1 + (one.t - 4.62) * (1.6 + i * 0.6)), 0.7 * (1 - smooth(4.62, under + 1.2, one.t)) + 0.02);
  };
  const showBolt = (bolt: Bolt, k: number, floor: number): void => {
    const [x, y, z] = [bolt.was.x + (bolt.x - bolt.was.x) * k, bolt.was.y + (bolt.y - bolt.was.y) * k, bolt.was.z + (bolt.z - bolt.was.z) * k];
    const swell = 1.25 + 0.15 * Math.sin(bolt.t * 22);
    things.glob.put(place.compose(way.set(x, y, z), turned.setFromEuler(about.set(bolt.t * 7, bolt.id, bolt.t * 5)), size.set(swell, 2.5 - swell, swell)));
    // Rags of flame are torn off behind it.
    const [flat, fall] = [Math.hypot(bolt.vx, bolt.vz), bolt.vy];
    for (const [n, back, long] of [[0, 0.24, 1.5], [1, 0.42, 1.1]] as const) {
      const fast = Math.hypot(flat, fall) || 1;
      const lick = long * (0.85 + 0.2 * Math.sin(bolt.t * 31 + n * 2));
      turned.setFromEuler(about.set(-Math.atan2(fall, flat), Math.atan2(bolt.vx, bolt.vz), bolt.t * (n ? -9 : 12)));
      things.tongue.put(place.compose(way.set(x - (bolt.vx / fast) * back, y - (fall / fast) * back, z - (bolt.vz / fast) * back), turned, size.set(1.7 - n * 0.5, 1.7 - n * 0.5, lick * 1.25)));
    }
    // Where it will come down.
    const high = Math.max(0, bolt.y - floor);
    const left = (bolt.vy + Math.sqrt(bolt.vy ** 2 + 2 * bolt.weight * high)) / bolt.weight;
    const at: V3 = [bolt.x + bolt.vx * left, floor + 0.04, bolt.z + bolt.vz * left];
    const near = bolt.t / (bolt.t + left);
    quick.hoop(at, 1.3, 0.09, EMBER, 0.7 + near, 20);
    quick.hoop(at, 1.3 * near, 0.05, HOT, 0.6 + near, 12);
  };

  return {
    draws: ["leviathan-bite", "leviathan-wave", "leviathan-coil", "leviathan-swallow", "leviathan-oil", "leviathan-spit"],
    show({ w, k, dream, dt, eye }) {
      now = w.time;
      for (const thing of Object.values(things)) thing.clear();
      log.clear();
      for (const zone of w.zones) if (zone.kind.startsWith("leviathan")) showZone(zone, w);
      for (const bolt of w.bolts) if (bolt.kind === "leviathan-spit") showBolt(bolt, k, w.hero.y);
      const foe = boss(w);
      if (foe) {
        const { own, attack, at } = foe;
        const level = foe.y - own.water;
        dying = null;
        const { act, t: since } = doingOf(foe, w);
        const stance = stanceAt(act, since ?? 0, foe.way);
        const spine = spineOf(stance);
        const worn = wornOf(foe.way);
        // Foam wherever its body goes through the water.
        let [found, was] = [0, spine.at(0).p[1] + own.water];
        for (let down = 0.25; down < 14 && found < 3; down += 0.25) {
          const { p } = spine.at(down);
          const over = p[1] + own.water;
          if (was * over < 0) {
            const spot = ahead(foe, p[2], p[0]);
            const beat = 1 + 0.07 * Math.sin(dream * 3.4 + found);
            put(things.foam, spot.x, level + 0.01, spot.z, dream * 0.35 + found, 0.86 * beat, 1);
            put(things.foam, spot.x, level, spot.z, -dream * 0.22 + 2, 1.24 * (2 - beat), 0.6);
            found++;
          }
          was = over;
        }
        const stream = streamOf(w, foe);
        if (stream) {
          const { to, way: heading, whole } = stream;
          // It comes out of the head as that is drawn, and never beside it.
          const head = drawn.get(foe.id);
          const inHead = (x: number, y: number, z: number): Spot => {
            const p = way.set(x, y, z).applyQuaternion(head!.turn).add(head!.joint);
            return ahead(foe, p.z, p.x, p.y);
          };
          const from = head ? inHead(0, -0.2, 1.1) : stream.from;
          const throat = head ? inHead(0, -0.17, 0.42) : stream.from;
          const long = Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z);
          const pitch = Math.atan2(from.y - to.y, Math.hypot(to.x - from.x, to.z - from.z));
          const [sin, cos] = [Math.sin(heading), Math.cos(heading)];
          // Thrown, it flies in a bow over the straight line that the rules know.
          const bow = BOW * Math.min(1, long / whole);
          const along = (k: number): V3 => [from.x + (to.x - from.x) * k, from.y + (to.y - from.y) * k + bow * 4 * k * (1 - k), from.z + (to.z - from.z) * k];
          const beat = 0.9 + 0.2 * Math.sin(dream * 43);
          const [tx, ty, tz] = [from.x + sin * 0.9 - throat.x, from.y - Math.sin(pitch) * 0.6 - throat.y, from.z + cos * 0.9 - throat.z];
          const grown = smooth(-0.02, 0.07, at - WHEN.breath.from);
          for (const [spin, big] of [[19, 1], [-13, 0.72]] as const) things.thorn.put(place.compose(way.set(throat.x, throat.y, throat.z), turned.setFromEuler(about.set(-Math.atan2(ty, Math.hypot(tx, tz)), Math.atan2(tx, tz), dream * spin)), size.set(2.1 * beat * big, 2.1 * beat * big, (2.35 - big * 0.25) * grown)));
          for (let i = 0; i < CLOTS * 2; i++) {
            const [ragged, own] = [i % 2 === 1, (i * 0.618) % 1];
            const far = ((i / (CLOTS * 2)) * whole + dream * SPRAY * (0.94 + own * 0.12)) % whole;
            if (far > long) continue;
            const k = far / whole;
            const [x, y, z] = along(far / long);
            const off = lerp(0.04, STREAM.wide * 0.72, Math.sqrt(k)) * (0.35 + 0.65 * ((i * 0.381) % 1));
            const a = i * 2.4 + dream * 2;
            // What would fly into the eye is left out.
            if (Math.hypot(x - eye[0], y - eye[1], z - eye[2]) < 2.6) continue;
            const big = lerp(0.3, 0.74, smooth(0, 0.5, k)) * (0.7 + own * 0.6) * (ragged ? 1.3 : 0.62);
            const [left, up] = [Math.cos(a) * off, Math.sin(a) * off];
            turned.setFromEuler(about.set(pitch - ((4 * bow) / long) * (1 - (2 * far) / long) + 0.12 * Math.sin(i * 5), heading + 0.14 * Math.sin(i * 3.7), dream * (ragged ? 9 : 5) + i));
            (ragged ? things.tongue : things.clot).put(place.compose(way.set(x + cos * left, Math.max(foe.y + 0.12, y + up), z - sin * left), turned, size.set(big * 1.1, big * 1.1, big * (ragged ? 1.5 : 1.3))));
          }
          drops += dt;
          if (drops > 0.045) {
            drops = 0;
            const end = along(0.98);
            kit.burst([end[0], end[1] + 0.1, end[2]], 4, EMBER, 4.5, 0.1);
            const mid = along(Math.random());
            kit.burst(mid, 1, RED, 1.2, 0.09);
            for (const far of [0.5, 0.72, 0.94]) {
              const [k, left] = [Math.min(1, far + (Math.random() - 0.5) * 0.24), (Math.random() - 0.5) * STREAM.wide * 1.7];
              if (long >= whole - 0.1) scorch.push({ x: from.x + (to.x - from.x) * k + cos * left, y: foe.y, z: from.z + (to.z - from.z) * k - sin * left, since: now, turn: Math.random() * TAU, wide: 0.28 + Math.random() * 0.3 });
            }
          }
        }
        if (attack === "breath" && at > 0.45 && at < WHEN.breath.from) {
          // Where it begins, and which way it goes from there.
          const side = sideOf(foe);
          const glow = 0.6 + smooth(0.45, WHEN.breath.from, at);
          const start = ahead(foe, 1.5, -2.3 * side);
          const heading = foe.heading - 1.02 * side;
          for (let i = 0; i < 9; i++) {
            const far = 1.5 + i * 1.25;
            quick.box([start.x + Math.sin(heading) * far, foe.y + 0.04, start.z + Math.cos(heading) * far], [STREAM.wide * 1.6, 0.02, 0.75], i % 2 ? EMBER : DULL, glow, [0, heading, 0]);
          }
          for (let i = 1; i < 8; i++) {
            const a = heading + side * i * 0.26;
            const lit = (at * 9) % 8 > i - 1 ? glow : glow * 0.35;
            quick.box([start.x + (foe.x - start.x) * (i / 8) + Math.sin(a) * 7, foe.y + 0.04, start.z + (foe.z - start.z) * (i / 8) + Math.cos(a) * 7], [0.16, 0.02, 0.9], EMBER, lit, [0, a + side * 0.55, 0]);
            quick.box([start.x + (foe.x - start.x) * (i / 8) + Math.sin(a) * 6.3, foe.y + 0.04, start.z + (foe.z - start.z) * (i / 8) + Math.cos(a) * 6.3], [0.16, 0.02, 0.9], EMBER, lit, [0, a - side * 0.55, 0]);
          }
        }
        if (attack === "wave" && at > WHEN.wave.locks && at < WHEN.wave.hits + 1.6) {
          // Gold where the wave has its gap.
          const glow = 0.6 + 0.4 * Math.sin(dream * 9);
          for (let i = 0; i < 6; i++) {
            const p = ahead(foe, 2.6 + i * 1.7, own.gap);
            for (const side of [-1, 1]) quick.box([p.x + Math.cos(foe.heading) * side * 0.28, foe.y + 0.04, p.z - Math.sin(foe.heading) * side * 0.28], [0.72, 0.02, 0.09], GOLD, glow, [0, foe.heading - side * 0.7, 0]);
          }
        }
        if (own.coil) {
          const { x, y, z, turn, t } = own.coil;
          const [dx, dz, sin, cos] = [eye[0] - x, eye[2] - z, Math.sin(turn), Math.cos(turn)];
          // Whoever looks from inside of it sees nothing at all.
          if (!within(t, [dx * cos - dz * sin, eye[1] - y, dx * sin + dz * cos])) log.add({ x, y, z, heading: turn }, { act: "crash", t, time: dream, seed: 1, way: 0, speed: { ahead: 0, left: 0 } });
        }
        if (own.coil) {
          const { x, y, z, turn, t } = own.coil;
          const from = { x, y, z, heading: turn };
          const { locks, over, falls, slides, sinks, gone } = WHEN.coil;
          // The tail whistles over the deck, and grates over the planks as it is drawn off.
          for (const [when, sound, loud, pace] of [[locks + 0.08, "boss-sweep", 1.9, 0.6], [slides, "boss-creak", 1.5, 0.5], [sinks, "boss-slump", 1.8, 0.7]] as const) if (heard < when && t >= when) kit.sound(sound, own.coil, loud, pace);
          heard = t;
          spray += dt;
          if (spray > 0.04) {
            spray = 0;
            // Water runs off the tail while it flies over, and in front of the body while it rolls on.
            if ((t > locks && t < over) || (t > sinks && t < gone)) {
              const [left, up, front] = tailAt(t);
              const p = ahead(from, front, left, up);
              if (up > -0.5) kit.burst([p.x, p.y, p.z], 4, PALE, 1.4, 0.09);
            }
            if (t > slides && t < sinks) for (let i = 0; i < 3; i++) { const p = ahead(from, 0.85, (Math.random() - 0.5) * 13); kit.burst([p.x, y + 0.08, p.z], 2, Math.random() < 0.5 ? FOAM : PALE, 1.9, 0.08); }
          }
          // Foam where its ends go into the water.
          if (t > locks + 0.1 && t < gone) for (const left of [-7.9, 7.9]) { const p = ahead(from, 0, left); if (left < 0 || (t > over - 0.12 && t < sinks + 0.25)) put(things.foam, p.x, level + 0.01, p.z, dream * 0.4 + left, 0.9 + (t > falls ? 0.15 : 0), 1); }
        }
        if (attack === "coil" && at > WHEN.coil.falls && at < 3.45) {
          // Where its body goes into the water it beats foam, most of all as something thicker goes through.
          const side = sideOf(foe);
          const [inTo, outOf] = [ahead(foe, 0.3, 3.8 * side), ahead(foe, 0, 0)];
          oozes += dt * (at < 2.9 ? 1 : 1.8);
          if (oozes > 0.07) {
            oozes = 0;
            for (const one of at < 2.9 ? [inTo, inTo, outOf] : [inTo, outOf, outOf]) {
              const a = Math.random() * TAU;
              kit.burst([one.x + Math.sin(a) * 0.85, level + 0.1, one.z + Math.cos(a) * 0.85], 3, Math.random() < 0.6 ? FOAM : PALE, 2.3, 0.1);
            }
          }
          for (const when of [2.06, 2.64, 3.02]) if (at - dt < when && at >= when) splash({ ...(when > 3 ? outOf : inTo), y: level }, 1.15, 1.25, 0.5);
        }
        if (own.coil && own.coil.t > WHEN.coil.falls - 0.35 && own.coil.t < WHEN.coil.sinks - 0.25) {
          // Gold, as at every leap: whoever it comes at can run at it, and goes over it.
          const { x, y, z, turn } = own.coil;
          const [dx, dz] = [w.hero.x - x, w.hero.z - z];
          const left = Math.max(-FALLEN.hw + 1.5, Math.min(FALLEN.hw - 1.5, dx * Math.cos(turn) - dz * Math.sin(turn)));
          const side = dx * Math.sin(turn) + dz * Math.cos(turn) < 0 ? -1 : 1;
          for (let i = 0; i < 3 && side > 0; i++) {
            const lit = 0.5 + 0.9 * Math.max(0, Math.cos(dream * 9 + i * 1.2));
            const p = ahead({ x, y, z, heading: turn }, side * (FALLEN.hd + 1.45 - i * 0.5), left);
            for (const s of [-1, 1]) quick.box([p.x + Math.cos(turn) * s * 0.3, y + 0.05, p.z - Math.sin(turn) * s * 0.3], [0.76, 0.02, 0.11], GOLD, lit, [0, turn - s * side * 0.7, 0]);
          }
        }
        if (act === "arrive" && since !== null) {
          // The river boils where it will come, wider and wider.
          const boils = smooth(0, 0.8, since) * (1 - smooth(1.3, 2, since));
          if (boils > 0.01) {
            for (let i = 0; i < 3; i++) put(things.foam, foe.x, level + 0.02 * i, foe.z, dream * (i % 2 ? -0.9 : 0.7) + i, boils * (0.7 + i * 0.5) * (1 + 0.08 * Math.sin(dream * 11 + i * 2)), 0.8 + boils);
            if (since < WHEN.arrive.up && Math.random() < dt * 40) {
              const [a, far] = [Math.random() * TAU, Math.random() * 1.7 * boils];
              kit.burst([foe.x + Math.sin(a) * far, level + 0.1, foe.z + Math.cos(a) * far], 3, Math.random() < 0.6 ? FOAM : PALE, 1.5 + since * 2.2, 0.1);
            }
          }
        }
        // From mark to mark it leaks more: embers run out of its mouth and from under its torn scales.
        if (worn > 0.4 && foe.mood !== "rise" && stance.knots[6][1] > 0.5) {
          drops += attack === "breath" ? 0 : dt;
          if (drops > 0.34 / worn) {
            drops = 0;
            const { p, left } = spine.at(Math.random() < 0.5 ? -0.7 : 0.8 + Math.random() * 2.4);
            const from = ahead(foe, p[2] + left[2] * 0.5, p[0] + left[0] * 0.5, p[1] - 0.3);
            kit.burst([from.x, from.y, from.z], worn > 1.4 ? 2 : 1, Math.random() < 0.7 ? EMBER : RED, 0.5, 0.09);
          }
        }
        // Water runs off its neck and jaws after it has been below.
        const wet = attack === "swallow" ? at - WHEN.swallow.bursts : attack === "coil" ? at - WHEN.coil.sinks - 0.2 : attack === "wave" ? at - WHEN.wave.hits - 0.4 : act === "arrive" ? (since! - WHEN.arrive.up - 0.1) * 0.75 : attack === null && foe.mood === "rise" ? foe.t - 0.4 : -1;
        if (wet > 0 && wet < 1.7 && Math.random() < dt * 34 * (1 - wet / 1.7)) {
          const { p, belly } = spine.at(Math.random() * 3.2);
          const from = ahead(foe, p[2] + belly[2] * 0.45, p[0] + (Math.random() - 0.5) * 0.8, p[1] - 0.3);
          kit.burst([from.x, from.y, from.z], 2, Math.random() < 0.4 ? FOAM : PALE, 0.5, 0.075);
        }
        // Its shadow goes along under the planks, body and all.
        if (attack === "swallow" && at > WHEN.swallow.under - 0.1 && at < WHEN.swallow.bursts) {
          if (!wake.length || Math.hypot(wake[0]!.x - foe.x, wake[0]!.z - foe.z) > 0.28) wake.unshift({ x: foe.x, y: foe.y, z: foe.z });
          wake.length = Math.min(wake.length, 13);
          const deep = smooth(WHEN.swallow.under - 0.1, 1.5, at);
          const near = smooth(WHEN.swallow.locks, WHEN.swallow.bursts, at);
          wake.forEach((spot, i) => put(things.blot, spot.x, spot.y + 0.016 + i * 0.0007, spot.z, i, (0.95 - i * 0.055) * deep * (1 + (i === 0 ? near * 0.6 : 0)), 1));
          if (Math.random() < dt * 9) kit.burst([foe.x + (Math.random() - 0.5) * 1.6, foe.y + 0.05, foe.z + (Math.random() - 0.5) * 1.6], 3, PALE, 1.6 + near * 2, 0.07);
        } else wake = [];
        hole = own.hole && { ...own.hole };
      } else {
        wake = [];
        if (hole) hole.left += dt * 0.35;
        if (dying) showDying(dying, dt, dream);
      }
      // The deck of a dream mends itself: the planks lie down again once nothing holds them up.
      if (hole) {
        const lies = smooth(0, 0.6, hole.left);
        if (lies < 1) put(things.wreck, hole.x, hole.y, hole.z, hole.x, smooth(0, 0.08, hole.t) * (1 - 0.45 * lies * lies) + 0.001, smooth(0, 0.08, hole.t) * (1 - lies) + 0.001);
        else hole = null;
      }
      for (const one of scorch) {
        const left = 1 - (now - one.since) / 1.6;
        if (left <= 0) continue;
        const wide = one.wide * smooth(0, 0.06, 1 - left) * (0.45 + 0.55 * smooth(0, 0.5, left));
        put(left > 0.55 ? things.hot : things.cold, one.x, one.y + 0.022, one.z, one.turn, wide, 1);
      }
      scorch = scorch.filter(({ since }) => now - since < 1.6 && now >= since).slice(-88);
      for (const one of splashes) {
        const u = Math.min(1, Math.max(0, now - one.since) / one.lasts);
        // Up at once, then the jets fall back into the water and their points go on alone as drops.
        const high = Math.max(0.02, (u < 0.3 ? 1 - (1 - u / 0.3) ** 2 : 1 - ((u - 0.3) / 0.7) ** 1.6)) * one.high;
        const wide = one.wide * (0.62 + 0.55 * Math.sqrt(u));
        if (u < 0.88) put(things.crown, one.x, one.y - 0.05, one.z, one.turn, wide, high);
        if (u > 0.42) put(things.beads, one.x, one.y + one.high * (0.3 * (u - 0.42) - 1.3 * (u - 0.42) ** 2), one.z, one.turn, wide * (1 + 0.35 * (u - 0.42)), one.high * (1 - 0.35 * (u - 0.42)));
        put(things.foam, one.x, one.y, one.z, one.turn + u, one.wide * (0.6 + 1.1 * u), 1.4 * (1 - u) + 0.05);
      }
      splashes = splashes.filter(({ since, lasts }) => now - since < lasts && now >= since);
      for (const thing of Object.values(things)) thing.show();
      log.show();
    },
    happen(event, w) {
      now = w.time;
      const foe = boss(w);
      if (foe) last.water = foe.own.water;
      if (event.kind === "rise" && event.who === "leviathan" && foe && !foe.own.shown) {
        // Nothing yet but the river, that begins to boil.
        kit.sound("boss-creak", event, 2.4, 0.42);
        kit.sound("boss-slump", event, 1.8, 0.5);
        kit.shake(0.7);
        return true;
      }
      if ((event.kind === "rise" && event.who === "leviathan") || (event.kind === "own" && event.what === "leviathan-up")) {
        const at = { x: event.x, y: event.y - (foe?.own.water ?? 0), z: event.z };
        if (event.kind === "own") {
          splash(at, 2.5, 2.5, 0.8);
          kit.shake(2.4);
        }
        splash(at, 1.8, 1.6, 0.55);
        splash(at, 1.15, 1.5, 0.45);
        kit.sound("boss-rise", at, 2.2, 0.72);
        kit.sound("angel-land", at, 1.4, 0.8);
        kit.shake(1.4);
        return true;
      }
      if (event.kind === "fall" && event.who === "leviathan") {
        dying = { x: event.x, y: event.y, z: event.z, heading: event.heading, way: event.way, water: last.water, t: 0 };
        splash({ x: event.x, y: event.y - last.water, z: event.z }, 1.6, 1.2, 0.6);
        return false;
      }
      if (event.kind === "bolt" && event.bolt === "leviathan-spit") {
        if (event.what === "thrown") kit.sound("boss-tangled", event, 1.5, 1.35);
        else {
          kit.burst([event.x, event.y, event.z], 12, event.what === "broken" ? GOLD : EMBER, 4, 0.1);
          kit.sound(event.what === "broken" ? "weak" : "phone-blast", event, 1.1, event.what === "broken" ? 1 : 1.3);
        }
        return true;
      }
      if (event.kind === "zone" && event.zone.startsWith("leviathan")) return true;
      if (event.kind !== "attack" || event.who !== "leviathan" || !foe) return false;
      const { attack, blow } = event;
      const at = { x: event.x, y: event.y, z: event.z };
      const low = { ...at, y: at.y - foe.own.water };
      if (!blow) {
        kit.sound(attack === "dive" || attack === "swallow" ? "boss-slump" : "boss-creak", at, 2, attack === "wave" || attack === "coil" ? 0.6 : 0.75);
        if (attack === "rage") {
          kit.sound("boss-snap", at, 2.2, 0.6);
          const { p } = spineOf(stanceAt("idle", 0, foe.way)).at(0);
          const head = ahead(foe, p[2], p[0], p[1] + 0.6);
          kit.burst([head.x, head.y, head.z], 26, hex("#4a5750"), 6, 0.14);
          kit.burst([head.x, head.y, head.z], 14, EMBER, 4, 0.1);
          kit.shake(1.2);
        }
        if (attack === "bite") kit.sound("windup", at, 1.6, 0.7);
        if (attack === "breath" || attack === "spit") kit.sound("sight-in", at, 1.2, 0.55);
        if (attack === "dive" || attack === "swallow") splash(low, 1.6, 1.3);
        return true;
      }
      if (attack === "arrive" || attack === "rage") {
        // It roars: water flies off all of it, and spray from between its teeth.
        const [sin, cos] = [Math.sin(foe.heading), Math.cos(foe.heading)];
        for (let i = 1; i < 6; i++) kit.burst([at.x - sin * (1.4 + i * 0.1), at.y - i * 0.55, at.z - cos * (1.4 + i * 0.1)], 7, i % 2 ? FOAM : attack === "rage" ? EMBER : PALE, 3 + i * 0.7, 0.1);
        kit.sound("boss-up", at, 2.6, attack === "rage" ? 0.72 : 0.6);
        kit.sound("pursuer-charge", at, 2.6, attack === "rage" ? 0.62 : 0.48);
        kit.shake(attack === "rage" ? 1.8 : 2.2);
      } else if (attack === "bite") {
        kit.sound("teeth-bite", at, 2.4, 0.55);
        kit.sound("pursuer-slam", at, 2, 0.8);
        kit.burst([at.x, at.y + 0.2, at.z], 26, hex("#aab2cc"), 6, 0.14);
        kit.shake(1.6);
      } else if (attack === "breath") {
        kit.sound("pursuer-charge", at, 2.6, 0.6);
        kit.sound("phone-blast", at, 1.6, 0.55);
        kit.shake(0.8);
      } else if (attack === "wave") {
        const side = sideOf(foe);
        for (const [far, wide, high] of [[1.6, 0.9, 1], [3.4, 1.2, 1.5], [5.2, 1.1, 1.6]] as const) splash({ ...ahead(foe, 0.4 + far * 0.3, far * side), y: low.y }, wide, high, 0.55);
        kit.sound("angel-land", at, 2.2, 0.62);
        kit.sound("boss-sweep", at, 1.8, 0.6);
        kit.shake(1.8);
      } else if (attack === "spit") kit.sound("boss-snare", at, 1.8, 0.7);
      else if (attack === "coil") {
        const { x, y, z, turn } = foe.own.coil ?? { ...at, turn: foe.heading };
        for (const left of [-7.9, 7.9]) splash({ ...ahead({ x, y, z, heading: turn }, 0, left), y: low.y }, 1.4, 1.6);
        splash({ ...ahead(foe, 0.3, 3.8 * sideOf(foe)), y: low.y }, 1.3, 1.6);
        // On the planks only what was pressed out from under it, low and to both sides.
        for (let left = -6.5; left <= 6.5; left += 1.3) for (const front of [-1, 1]) { const p = ahead({ x, y, z, heading: turn }, front, left); kit.burst([p.x, y + 0.12, p.z], 3, PALE, 2.6, 0.09); }
        kit.sound("angel-land", at, 2.4, 0.55);
        kit.sound("pursuer-slam", at, 2, 0.6);
        kit.shake(2.2);
      } else if (attack === "swallow") {
        splash(at, 1.9, 1.2, 0.5);
        kit.burst([at.x, at.y + 0.5, at.z], 40, hex("#5a4636"), 9, 0.22);
        kit.sound("boss-snap", at, 2.4, 0.65);
        kit.sound("angel-land", at, 2, 0.8);
        kit.shake(2.4);
      }
      return true;
    },
  };
};
