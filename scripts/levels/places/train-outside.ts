import * as THREE from "three";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import { createHerd } from "../../arena/creatures/herd";
import type { Moment } from "../../arena/creatures/rig";
import type { Kit, Thing } from "../things";
import { Brush, curl, deco, type Flat, INK, look, shine } from "./train-brush";
import { CAR, SIDES } from "./train-cars";
import { bracket } from "./train-furniture";

/** What runs past the train: the viaduct and its rails, gantries, the tunnel, and the land below when the clouds open. */

const STILL: Moment = { act: "idle", t: 0, time: 0, seed: 0, way: 0, speed: { ahead: 0, left: 0 } };
/** What moves is lit more by its shader than what stands still; this makes the same paint look the same. */
export const GAIN = 0.6;
export const moving = (build: (b: Brush) => void): Brush => {
  const b = new Brush(undefined, undefined, GAIN);
  build(b);
  return b;
};
export const piece = (kit: Kit, build: (b: Brush) => void, most = 1): Thing => kit.thing(moving(build).mesh, most);
/** The same without the dark line around it, for what is large and far. */
export function backdrop(kit: Kit, build: (b: Brush) => void, most = 1): Thing {
  const { mesh } = moving(build);
  const herd = createHerd(kit.view, {
    name: "backdrop", height: 40, shadow: 0, bones: [{ name: "all", at: [0, 0, 0] }], parts: () => [{ bone: "all", mesh, thick: 0 }], acts: { idle: { seconds: 1, loops: true } }, pose: () => {}, glow: () => ({ weak: 1, threat: 1, gone: 0 }),
  }, most);
  const place = new THREE.Matrix4();
  return { clear: herd.clear, put: (at, flash) => herd.put(at, STILL, flash), at: (x, y, z, heading = 0, scale = 1) => herd.put(place.makeRotationY(heading).scale(new THREE.Vector3(scale, scale, scale)).setPosition(x, y, z), STILL), show: herd.show, triangles: herd.triangles };
}

// ---------- The viaduct ----------

/** One arch of the viaduct, with the rails and sleepers on it. */
export const SPAN = 13;
const DECK = { half: 7.1, y: -1.95 } as const;
export function span(b: Brush, { half: x = DECK.half, sides = SIDES, rails = [-5.35, -2.3, 2.3, 5.35] }: { half?: number; sides?: readonly (1 | -1)[]; rails?: readonly number[] } = {}): void {
  const [l, y] = [SPAN, DECK.y];
  const [r, spring] = [4.6, y - 1.1 - 4.6];
  b.quad([-x, y, l / 2], [x, y, l / 2], [x, y, -l / 2], [-x, y, -l / 2], INK.stoneDeep);
  for (const s of sides) {
    b.box(s * (x - 0.2), y, 0, 0.55, 0.3, l, INK.stone, "bns");
    b.box(s * (x - 0.2), y + 0.3, 0, 0.7, 0.1, l, INK.stoneLight, "ns");
    b.box(s * (x + 0.02), y - 0.5, 0, 0.3, 0.32, l, INK.stoneLight, "ns");
    for (let i = 0; i < 9; i++) b.box(s * (x + 0.02), y - 0.8, -l / 2 + ((i + 0.5) * l) / 9, 0.24, 0.32, 0.45, INK.stone, "t");
    const f = b.in({ x: s * (x - 0.05), turn: (s * Math.PI) / 2 });
    const arch = Array.from({ length: 13 }, (_, i): Flat => [Math.cos((i / 12) * Math.PI) * r, spring + Math.sin((i / 12) * Math.PI) * r]);
    for (let i = 0; i < 12; i++) {
      const [p, q] = [arch[i]!, arch[i + 1]!];
      f.quad([q[0], q[1], 0], [p[0], p[1], 0], [p[0], y - 0.5, 0], [q[0], y - 0.5, 0], INK.stoneDeep);
      // Wedge stones around the arch, light and dark by turns.
      const out = 1.13;
      f.quad([q[0], q[1], 0.05], [p[0], p[1], 0.05], [p[0] * out, spring + (p[1] - spring) * out, 0.05], [q[0] * out, spring + (q[1] - spring) * out, 0.05], i % 2 ? INK.stone : INK.stoneLight);
    }
    for (const e of SIDES) {
      const m = (e * (l / 2 + r)) / 2;
      f.quad([m - (l / 2 - r) / 2, -40, 0], [m + (l / 2 - r) / 2, -40, 0], [m + (l / 2 - r) / 2, y - 0.5, 0], [m - (l / 2 - r) / 2, y - 0.5, 0], INK.stoneDeep);
    }
    f.box(l / 2 - 0.0, -40, 0.12, 1.5, 40 + y - 0.6, 0.3, INK.stone, "nb");
    f.box(l / 2 - 0.0, spring - 0.25, 0.16, 1.9, 0.3, 0.42, INK.stoneLight, "n");
  }
  for (let i = 0; i < 12; i++) {
    const [a0, a1] = [(i / 12) * Math.PI, ((i + 1) / 12) * Math.PI];
    const at = (a: number, s: number): Vec3 => [s * x, spring + Math.sin(a) * r, Math.cos(a) * r];
    b.quad(at(a0, 1), at(a1, 1), at(a1, -1), at(a0, -1), INK.stoneDeep);
  }
  for (const e of SIDES) b.quad(...((e > 0 ? [[x, -40, r], [x, spring, r], [-x, spring, r], [-x, -40, r]] : [[-x, -40, -r], [-x, spring, -r], [x, spring, -r], [x, -40, -r]]) as [Vec3, Vec3, Vec3, Vec3]), INK.stoneDeep);
  for (let i = 0; i < 10; i++) b.slab(0, y, -l / 2 + ((i + 0.5) * l) / 10, x * 1.63, 0.2, 0.55, 0.04, i % 3 ? INK.planksDeep : INK.planks, INK.planks);
  for (const at of rails) {
    b.box(at, y + 0.2, 0, 0.13, 0.17, l, INK.iron, "bns");
    b.box(at, y + 0.36, 0, 0.17, 0.05, l, INK.steel, "bns");
  }
}

/** The bridge over the river: two iron girders under the rails, bracing between them, and nothing else. Between the girders one looks down to the water. */
export function girder(b: Brush): void {
  const [l, y] = [SPAN, DECK.y];
  for (const s of SIDES) {
    const x = s * 3.75;
    b.box(x, y + 0.02, 0, 0.62, 0.12, l, INK.ironLight, "ns");
    b.box(x, y - 2.3, 0, 0.62, 0.14, l, INK.ironLight, "ns");
    b.box(x, y - 2.2, 0, 0.12, 2.25, l, INK.iron, "nstb");
    b.box(x, y + 0.14, 0, 0.13, 0.17, l, INK.steel, "bns");
    for (let i = 0; i < 10; i++) {
      const z = -l / 2 + ((i + 0.5) * l) / 10;
      b.box(x, y - 2.16, z, 0.46, 2.18, 0.08, INK.iron, "tb");
      if (i % 2) for (const e of SIDES) b.lathe(x + e * 0.24, y + 0.14, z, [[0.05, 0], [0.03, 0.03], [0, 0.04]], INK.steel, 5);
    }
  }
  for (const z of [-l / 4, l / 4]) {
    b.box(0, y - 0.3, z, 7, 0.3, 0.26, INK.iron, "ew");
    b.box(0, y - 2.1, z, 7, 0.18, 0.2, INK.iron, "ew");
    for (const s of SIDES) b.bar([s * 3.5, y - 2, z], [s * -3.5, y - 2, z + l / 2], 0.075, INK.iron, 4);
  }
}
/** An iron tower that carries the bridge, down to the bank. */
export function tower(b: Brush): void {
  const [y0, y1] = [LAND.y, DECK.y - 2.3];
  const at = (s: number, e: number, k: number): Vec3 => [s * (3.9 + 4.4 * (1 - k)), y0 + (y1 - y0) * k, e * (1.1 + 2.2 * (1 - k))];
  for (const s of SIDES) for (const e of SIDES) b.bar(at(s, e, 0), at(s, e, 1), 0.3, INK.iron, 5);
  for (let i = 0; i < 6; i++) {
    const [k, n] = [i / 6, (i + 1) / 6];
    for (const e of SIDES) {
      b.bar(at(-1, e, k), at(1, e, n), 0.12, INK.ironLight, 4);
      b.bar(at(1, e, k), at(-1, e, n), 0.12, INK.ironLight, 4);
      b.bar(at(-1, e, n), at(1, e, n), 0.16, INK.iron, 4);
    }
    for (const s of SIDES) b.bar(at(s, -1, k), at(s, 1, n), 0.12, INK.ironLight, 4);
  }
  b.box(0, y0, 0, 19, 2.2, 8, INK.stone, "b");
}

/** An iron gate over the whole viaduct, like the one in the concept: two worked pillars, a beam and a walk on top. */
export function portal(b: Brush, x = 7.9): void {
  const [y, low] = [11.2, DECK.y - 0.6];
  for (const s of SIDES) {
    b.slab(s * x, low, 0, 1.25, 1.5, 1.25, 0.08, INK.stone, INK.stoneLight);
    b.slab(s * x, low + 1.5, 0, 0.95, y - low - 1.5, 0.95, 0.07, INK.iron, INK.ironLight);
    for (const turn of [0, Math.PI]) {
      const f = b.in({ x: s * x, turn }).in({ z: 0.48 });
      for (let i = 0; i < 6; i++) {
        const v = low + 2.4 + i * 1.75;
        f.wire(curl(0, v, 0.3, 1.5, i % 2 ? 0 : Math.PI, i % 2 ? 1 : -1, 14).map(([p, q]): Vec3 => [p, q, 0.02]), 0.045, INK.ironLight, 4);
        f.wire([[-0.3, v - 0.5, 0.02], [0, v - 0.86, 0.02], [0.3, v - 0.5, 0.02]], 0.04, INK.ironLight, 4);
      }
    }
    b.lathe(s * x, y + 1.35, 0, [[0.5, 0], [0.55, 0.16], [0.2, 0.3], [0.26, 0.55], [0.12, 0.95], [0.03, 1.9], [0, 1.95]], INK.iron, 8);
    for (const z of [-0.36, 0.36]) bracket(b.in({ x: s * (x - 0.45), y: y - 0.02, z }), 4.4, 3.4, -s as 1 | -1, INK.iron, 0.12);
  }
  b.slab(0, y, 0, x * 2 + 1.6, 1.3, 1.05, 0.08, INK.iron, INK.ironLight);
  for (const turn of [0, Math.PI]) {
    const f = b.in({ turn }).in({ y: y + 0.65, z: 0.54 });
    for (let i = -5; i <= 5; i++) {
      if (i === 0) continue;
      f.wire(curl(i * 1.45, 0, 0.42, 1.6, i % 2 ? 0 : Math.PI, i > 0 ? 1 : -1, 14).map(([p, q]): Vec3 => [p, q, 0.02]), 0.05, INK.ironLight, 4);
    }
    f.in({ nod: Math.PI / 2 }).lathe(0, -0.05, 0, [[0.55, 0], [0.55, 0.12], [0.42, 0.16], [0, 0.1]], INK.ironLight, 14);
  }
  for (const z of [-0.42, 0.42]) {
    b.bar([-x, y + 2.35, z], [x, y + 2.35, z], 0.06, INK.iron, 5);
    b.bar([-x, y + 1.85, z], [x, y + 1.85, z], 0.035, INK.iron, 4);
    for (let i = 0; i <= 10; i++) b.bar([-x + (i * 2 * x) / 10, y + 1.3, z], [-x + (i * 2 * x) / 10, y + 2.35, z], 0.045, INK.iron, 4);
  }
}
/** Poles that carry wires beside the line. */
export function pole(b: Brush): void {
  b.bar([0, DECK.y - 3, 0], [0, 7.4, 0], 0.13, INK.woodDeep, 6);
  for (const y of [6.9, 6.1]) {
    b.box(0, y, 0, 1.9, 0.13, 0.13, INK.woodDeep);
    for (const x of [-0.85, -0.35, 0.35, 0.85]) b.lathe(x, y + 0.13, 0, [[0.03, 0], [0.07, 0.06], [0.03, 0.12], [0.06, 0.17], [0, 0.2]], INK.linenShade, 6);
  }
}
export const POLE = { every: 26, x: 9.4 } as const;
export function wires(b: Brush): void {
  for (const y of [7.1, 6.3]) for (const x of [-0.85, 0.85]) b.wire(Array.from({ length: 7 }, (_, i): Vec3 => [x, y - 0.9 * 4 * (i / 6) * (1 - i / 6), -POLE.every / 2 + (i * POLE.every) / 6]), 0.022, INK.ironDeep, 3);
}

// ---------- The tunnel ----------

export const RING = 6;
export function ring(b: Brush): void {
  const [x, spring] = [7.6, 3.4];
  const profile: Flat[] = [[x, -6], [x, 0], [x, spring], ...Array.from({ length: 11 }, (_, i): Flat => [Math.cos(((i + 1) / 12) * Math.PI) * x, spring + Math.sin(((i + 1) / 12) * Math.PI) * x]), [-x, spring], [-x, 0], [-x, -6]];
  for (let i = 0; i < profile.length - 1; i++) {
    const [p, q] = [profile[i]!, profile[i + 1]!];
    for (const k of [0, 1]) {
      const [z0, z1] = [-RING / 2 + k * (RING / 2) + 0.35 * (1 - k), k * (RING / 2)];
      b.quad([p[0], p[1], z1], [q[0], q[1], z1], [q[0], q[1], z0], [p[0], p[1], z0], (i + k) % 3 === 0 ? INK.stone : INK.stoneDeep);
    }
    const [pi, qi] = [p, q].map(([px, py]): Flat => [px * 0.94, py > spring ? spring + (py - spring) * 0.94 : py]) as [Flat, Flat];
    const [z0, z1] = [-RING / 2 - 0.35, -RING / 2 + 0.35];
    b.quad([...pi, z1], [...qi, z1], [...qi, z0], [...pi, z0], INK.stoneLight);
    b.quad([...p, z0], [...pi, z0], [...qi, z0], [...q, z0], INK.stone);
    b.quad([...p, z1], [...q, z1], [...qi, z1], [...pi, z1], INK.stone);
  }
}
/** The mouth of the tunnel in its hill, seen from outside, looking against the train. */
export function mouth(b: Brush): void {
  const f = b.in({ turn: Math.PI });
  const [x, spring] = [7.6, 3.4];
  const arch = Array.from({ length: 15 }, (_, i): Flat => [Math.cos((i / 14) * Math.PI) * x, spring + Math.sin((i / 14) * Math.PI) * x]);
  for (let i = 0; i < 14; i++) {
    const [p, q] = [arch[i]!, arch[i + 1]!];
    const far = (v: Flat): Flat => [v[0] * 2.6, spring + (v[1] - spring) * 2.1];
    f.quad([...q, 0], [...p, 0], [...far(p), -3], [...far(q), -3], i % 2 ? INK.stoneDeep : look("#454370"));
    const out = 1.16;
    f.quad([...q, 0.15], [...p, 0.15], [p[0] * out, spring + (p[1] - spring) * out, 0.15], [q[0] * out, spring + (q[1] - spring) * out, 0.15], i % 2 ? INK.stone : INK.stoneLight);
  }
  for (const s of SIDES) f.quad(...((s > 0 ? [[x, -30, 0], [x * 2.6, -30, -3], [x * 2.6, spring, -3], [x, spring, 0]] : [[-x * 2.6, -30, -3], [-x, -30, 0], [-x, spring, 0], [-x * 2.6, spring, -3]]) as [Vec3, Vec3, Vec3, Vec3]), INK.stoneDeep);
}

// ---------- The land below ----------

export const LAND = { long: 320, y: -40 } as const;
/** How far the river lies to the left of the line at this place. */
const river = (z: number): number => 150 * Math.sin((z / LAND.long) * Math.PI * 2 + 1.25);
const roll = (i: number, k: number): number => {
  const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return v - Math.floor(v);
};
/** Half the width of the river. */
const RIVER = 19;
export function land(b: Brush): void {
  const [l, y] = [LAND.long, LAND.y];
  const fields = ["#28315a", "#38365f", "#232b52", "#453f68", "#2a4058", "#51466a"].map((color) => look(color));
  const [cell, wide] = [32, 360];
  for (let x = -wide; x < wide; x += cell) for (let z = -l / 2; z < l / 2; z += cell) {
    const one = fields[Math.floor(roll(x + 7, z) * 6)]!;
    b.quad([x, y, z + cell], [x + cell, y, z + cell], [x + cell, y, z], [x, y, z], one);
    // Furrows, this way in one field and that way in the next.
    if (roll(x, z + 9) > 0.35) for (let i = 1; i < 8; i++) {
      const [o, furrow] = [i * 4, fields[(Math.floor(roll(x + 7, z) * 6) + 1 + (i % 2)) % 6]!];
      if (roll(x + 1, z) > 0.5) b.quad([x + 1, y + 0.05, z + o + 1.1], [x + cell - 1, y + 0.05, z + o + 1.1], [x + cell - 1, y + 0.05, z + o - 0.4], [x + 1, y + 0.05, z + o - 0.4], furrow);
      else b.quad([x + o - 0.4, y + 0.05, z + cell - 1], [x + o + 1.1, y + 0.05, z + cell - 1], [x + o + 1.1, y + 0.05, z + 1], [x + o - 0.4, y + 0.05, z + 1], furrow);
    }
    if (roll(x, z + 3) > 0.6) for (let i = 0; i < 5; i++) b.lathe(x + (i + roll(i, x)) * (cell / 5), y, z + roll(i, z) * 3, [[1.3, 0], [1.7, 1.1], [0.9, 2.4], [0, 2.8]], look("#27325a"), 5);
  }
  const n = 64;
  const water = [shine("#4a62ac", 0.55), shine("#6d86cc", 0.62), shine("#3a4d92", 0.5), shine("#8fa4de", 0.68)];
  for (let i = 0; i < n; i++) {
    const [z0, z1] = [-l / 2 + (i * l) / n, -l / 2 + ((i + 1) * l) / n];
    for (let k = 0; k < 8; k++) {
      const at = (z: number, o: number): Vec3 => [river(z) - RIVER + (o * RIVER) / 4, y + 0.3, z];
      b.quad(at(z1, k), at(z1, k + 1), at(z0, k + 1), at(z0, k), water[Math.floor(roll(Math.floor((i + roll(k, 41) * 4) / 4), k + 40) * 4)]!);
    }
  }
  const roofs = ["#6a3b4e", "#584068", "#73485a", "#4a3a62"].map((color) => look(color));
  const walls = ["#8a83a8", "#746f9a", "#9c90a8"].map((color) => look(color));
  const [lit, dim] = [shine("#ffc06a", 2.4), shine("#e59a58", 1.5)];
  const house = (x: number, z: number, k: number): void => {
    const [w, d, h] = [4 + roll(k, 1) * 3.5, 5 + roll(k, 2) * 4, 3 + roll(k, 3) * 3.5];
    const g = b.in({ x, y, z, turn: roll(k, 4) * 0.7 - 0.35 + (k % 2 ? Math.PI / 2 : 0) });
    g.box(0, 0, 0, w, h, d, walls[k % 3]!, "bt");
    g.prism([[w / 2 + 0.4, h - 0.2], [0, h + w * 0.55], [-w / 2 - 0.4, h - 0.2]], -d / 2 - 0.3, d / 2 + 0.3, roofs[k % 4]!);
    for (const s of SIDES) {
      for (let i = 0; i < 2; i++) if (roll(k, 5 + i + s) > 0.3) g.box(s * (w / 2), h * 0.35, (i - 0.5) * d * 0.45, 0.14, 1.6, 1.4, i ? lit : dim);
      if (roll(k, 9 + s) > 0.35) g.box(0, h * 0.4, s * (d / 2), 1.5, 1.6, 0.14, lit);
    }
  };
  /** A lamp by the water, the pool of light under it, and its long broken reflection, which reaches over the river towards the line. */
  const quayLamp = (x: number, z: number, way: number, reach: number): void => {
    b.bar([x, y, z], [x, y + 4.4, z], 0.13, INK.ironDeep, 4);
    b.lathe(x, y + 4.3, z, [[0.5, 0], [0.85, 0.6], [0.6, 1.3], [0, 1.6]], lit, 7);
    b.lathe(x, y + 0.08, z, [[3.4, 0], [0, 0.05]], shine("#a8784e", 0.7), 10);
    for (let i = 0; i < 6; i++) {
      const [from, long, half] = [2.6 + (i * reach) / 6, (reach / 6) * (0.62 + 0.3 * roll(i, x)), 0.75 - i * 0.07];
      const zz = z + (roll(i, z) - 0.5) * 0.9;
      const [x0, x1] = [x - way * from, x - way * (from + long)];
      b.quad(...((way > 0 ? [[x1, y + 0.36, zz + half], [x0, y + 0.36, zz + half], [x0, y + 0.36, zz - half], [x1, y + 0.36, zz - half]] : [[x0, y + 0.36, zz + half], [x1, y + 0.36, zz + half], [x1, y + 0.36, zz - half], [x0, y + 0.36, zz - half]]) as [Vec3, Vec3, Vec3, Vec3]), i % 2 ? shine("#e8a850", 1.25) : shine("#ffcf7a", 1.6));
    }
  };
  // Two towns on the banks, each around a church, and farms between them.
  [[-30, 1], [118, -1]].forEach(([z, way], t) => {
    for (let i = -8; i <= 8; i++) {
      const at = z! + i * 7.5;
      if (Math.abs(i) > 0) quayLamp(river(at) + way! * (RIVER + 1.6), at, way!, RIVER * 1.25);
    }
    for (let i = 0; i < 128; i++) {
      const [a, r] = [i * 2.4, 9 + Math.sqrt(i) * 6.4];
      const [hx, hz] = [Math.cos(a) * r, Math.sin(a) * r * 1.15];
      const at = river(z! + hz) + way! * (RIVER + 48) + hx;
      if (Math.abs(at - river(z! + hz)) < RIVER + 7 || Math.abs(at) < 16) continue;
      house(at, z! + hz, i + t * 100);
    }
    const c = b.in({ x: river(z!) + way! * (RIVER + 40), y, z: z! + 6, scale: 1.45 });
    c.box(0, 0, 0, 7, 9, 15, walls[2]!, "b");
    c.prism([[4, 8.8], [0, 14], [-4, 8.8]], -7.8, 7.8, roofs[1]!);
    c.box(0, 0, 9.5, 5, 18, 5, walls[0]!, "b");
    c.lathe(0, 18, 9.5, [[3.7, 0], [2.2, 4], [0.5, 12], [0, 14]], roofs[0]!, 8);
    for (const s of SIDES) for (let i = 0; i < 4; i++) c.box(s * 3.55, 3, -5 + i * 3.4, 0.1, 3.4, 1.1, lit);
    c.box(0, 13, 12.05, 1.8, 1.8, 0.1, lit);
  });
  for (let i = 0; i < 170; i++) {
    const [x, z] = [(roll(i, 21) - 0.5) * wide * 1.9, (roll(i, 22) - 0.5) * l];
    if (Math.abs(x - river(z)) < RIVER + 5 || Math.abs(x) < 14) continue;
    b.lathe(x, y, z, [[2.2, 0], [3 + roll(i, 23) * 2, 2.6], [2, 5.5], [0, 7]], look(i % 2 ? "#26385a" : "#30486a"), 6);
  }
  // A road bridge with lamps over the river.
  for (const z of [-30, 118]) {
    const x = river(z);
    b.box(x, y + 3.4, z, RIVER * 2 + 12, 1.1, 5, INK.stone);
    for (const s of SIDES) b.box(x, y + 4.5, z + s * 2.4, RIVER * 2 + 12, 0.8, 0.3, INK.stoneLight);
    for (let i = -3; i <= 3; i++) {
      const at = x + (i * RIVER) / 3;
      b.box(at, y, z, 1.9, 3.5, 5.6, INK.stoneDeep, "b");
      for (const s of SIDES) {
        b.box(at, y + 5.3, z + s * 2.4, 0.24, 3, 0.24, INK.ironDeep);
        b.lathe(at, y + 8.2, z + s * 2.4, [[0.45, 0], [0.75, 0.5], [0.5, 1.1], [0, 1.4]], lit, 7);
        for (let k = 0; k < 3; k++) b.quad([at - 0.6, y + 0.37, z + s * (4 + k * 3.2) + 1.1], [at + 0.6, y + 0.37, z + s * (4 + k * 3.2) + 1.1], [at + 0.6, y + 0.37, z + s * (4 + k * 3.2) - 1.1], [at - 0.6, y + 0.37, z + s * (4 + k * 3.2) - 1.1], shine("#ffcf7a", 1.4 - k * 0.25));
      }
    }
  }
}

// ---------- Signal masts ----------

/** The pivot of a signal's arm: metres above the roof, or above the tender for the high ones. */
export const PIVOT = { x: 6.4, low: 2.5, high: 4.75 } as const;
export function mast(b: Brush, side: 1 | -1, high: boolean): void {
  const top = high ? PIVOT.high : PIVOT.low;
  const x = side * PIVOT.x;
  const foot = high ? DECK.y : DECK.y - CAR.roof;
  b.slab(x, foot, 0, 0.8, 0.7, 0.8, 0.07, INK.stone, INK.stoneLight);
  for (const dx of [-0.16, 0.16]) for (const dz of [-0.16, 0.16]) b.bar([x + dx * 1.3, foot + 0.7, dz * 1.3], [x + dx, top + 1, dz], 0.045, INK.iron, 5);
  const n = Math.round((top - foot) / 0.9);
  for (let i = 0; i < n; i++) {
    const [y0, y1] = [foot + 0.7 + (i * (top - foot)) / n, foot + 0.7 + ((i + 1) * (top - foot)) / n];
    for (const dz of [-0.17, 0.17]) b.bar([x - 0.18, y0, dz], [x + 0.18, y1, dz], 0.024, INK.ironLight, 4);
    for (const dx of [-0.17, 0.17]) b.bar([x + dx, y0, -0.18], [x + dx, y1, 0.18], 0.024, INK.ironLight, 4);
  }
  b.slab(x, top + 1, 0, 0.62, 0.14, 0.62, 0.04, INK.ironLight, INK.steel);
  b.lathe(x, top + 1.14, 0, [[0.2, 0], [0.24, 0.12], [0.08, 0.22], [0.12, 0.42], [0.02, 0.95], [0, 1]], INK.iron, 8);
  b.slab(x, top - 0.24, 0, 0.55, 0.48, 0.5, 0.06, INK.ironLight, INK.steel);
}
/** The arm itself, from its pivot at the origin towards the lane: a beam, and below it the grille that sweeps over the roof. `reach` is how far off the lane's middle lies. */
export function arm(b: Brush, side: 1 | -1, reach: number, half: number, drop: readonly [number, number]): void {
  const way = -side as 1 | -1;
  const [from, to] = drop;
  b.slab((way * (reach + half)) / 2, -0.11, 0, reach + half, 0.22, 0.2, 0.04, INK.iron, INK.ironLight);
  b.bar([0, 0.75, 0], [way * reach * 0.8, 0.1, 0], 0.035, INK.ironLight, 5);
  const c = b.in({ x: way * reach });
  for (const s of SIDES) c.slab(s * (half - 0.07), from, 0, 0.14, -from - 0.05, 0.14, 0.03, INK.iron, INK.ironLight);
  c.slab(0, from, 0, half * 2, 0.13, 0.16, 0.03, INK.iron, INK.ironLight);
  c.slab(0, to - 0.08, 0, half * 2, 0.1, 0.14, 0.03, INK.iron, INK.ironLight);
  const [mid, high] = [(from + to) / 2, (to - from) / 2];
  for (const s of SIDES) {
    c.wire(curl(s * half * 0.62, mid + high * 0.35, high * 0.42, 1.5, s > 0 ? 0 : Math.PI, s, 14).map(([x, y]): Vec3 => [x, y, 0]), 0.036, INK.ironLight, 5);
    c.wire(curl(s * half * 0.62, mid - high * 0.45, high * 0.36, 1.5, s > 0 ? 0 : Math.PI, -s as 1 | -1, 14).map(([x, y]): Vec3 => [x, y, 0]), 0.036, INK.ironLight, 5);
    // Points at its lower edge, so that nobody takes it for a gate.
    for (const x of [0.25, 0.6, 0.92]) c.lathe(s * half * x, from - 0.17, 0, [[0, 0], [0.05, 0.17]], INK.steel, 5);
  }
  for (const turn of [0, Math.PI]) {
    const f = c.in({ y: mid, turn, nod: 0 }).in({ z: 0.08, nod: Math.PI / 2 });
    f.lathe(0, -0.06, 0, [[0.42, 0], [0.42, 0.1], [0.34, 0.13]], INK.ironLight, 14);
  }
}
export const armLight = (b: Brush, side: 1 | -1, reach: number, drop: readonly [number, number]): void => {
  for (const turn of [0, Math.PI]) b.in({ x: -side * reach, y: (drop[0] + drop[1]) / 2, turn }).in({ z: 0.1, nod: Math.PI / 2 }).lathe(0, 0, 0, [[0.34, 0], [0.26, 0.09], [0, 0.13]], shine("#ff4a22", 1.8), 14);
};

/** Letters nobody can read, and a clock without hands: what hangs over the platform. */
export function sign(b: Brush): void {
  b.slab(0, 0, 0, 2.6, 0.62, 0.12, 0.04, INK.body, INK.gilt);
  for (const turn of [0, Math.PI]) deco(b.in({ y: 0.31, turn }).in({ z: 0.06 }), 2.2, 0.4, INK.linen, 2, 0.035);
}
