import * as THREE from "three";
import { FURNACE as T } from "../../../src/levels/meets/train";
import { PaintMesh, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { odd } from "../../arena/midnight/scene-strokes";
import { iron, lump, plain } from "../creatures/stoker-forge";
import { type Flat, shine } from "../places/train-brush";
import { piece } from "../places/train-outside";
import type { Kit, Thing } from "../things";
import { smooth } from "./camera";
import { createDoors, FRONT } from "./train-door";
import { createHands } from "./train-hands";
import { tallAt } from "./train-stoker";

/** What the scene is built of: the doors and the hands, the eyes behind them, the hole that the fire burns into the wall, and the coal that flies and jumps. */

// ---------- Eyes and fire ----------

/** How far the eyes behind the door are open, 0..1: slowly up, one blink, and then narrow. */
const eyesAt = (t: number): number => {
  if (t < T.eyes || t >= T.grips) return 0;
  const since = t - T.eyes;
  const opens = 0.32 * smooth(0, 0.35, since) + 0.68 * smooth(0.4, 0.85, since);
  return opens * (1 - 0.55 * smooth(T.finds, T.finds + 0.12, t));
};
/** The hole in the wall, 0..1 of its size: it eats its way outwards with the burst, and shrinks behind his back. */
export const holeAt = (t: number): number => (t < T.bursts || t >= T.roars + 0.42 ? 0 : 0.42 + 0.58 * smooth(T.bursts + 0.05, T.looms - 0.15, t) - 0.2 * smooth(T.comes, T.over, t) - 0.5 * smooth(T.roars + 0.02, T.roars + 0.4, t));

/** Where his eyes are while he stands black in the fire, and how far they are open: a flicker first, then both. */
function headAt(t: number): { at: Vec3; open: number } | null {
  if (t < T.opens || t >= T.comes) return null;
  const since = t - T.opens;
  return { at: [0, 2.72 * tallAt(t), 277.6], open: 0.5 * smooth(0, 0.05, since) * (1 - smooth(0.07, 0.13, since)) + smooth(0.2, 0.3, since) };
}

/** While he stands in the fire light and air take six sevenths of everything; what burns is made so much brighter. */
const LOUD = 7.35;
const HOLE = 34;
/** Its edge: an arch with teeth, `out` times as wide as the white heart. */
const edge = (out: number, seed: number): Flat[] => Array.from({ length: HOLE + 1 }, (_, i): Flat => {
  const angle = (i / HOLE) * Math.PI;
  const wild = out * (0.93 + 0.14 * odd(i, seed) + (i % 3 === 1 ? 0.07 : 0));
  return [Math.cos(angle) * 2.85 * wild, Math.max(0, Math.sin(angle)) ** 0.7 * 4.95 * wild];
});

// ---------- Coal ----------

const HEAPS = [[-2.7, 263.6], [2.7, 268.4], [-2.7, 273.2]] as const;
/** Pieces that fly out of the furnace, and pieces that jump on their heaps when he comes down. */
function coalAt(i: number, t: number): { at: Vec3; size: number } | null {
  if (i < 26) {
    if (t >= T.looms) return null;
    const since = t - T.bursts - 0.05 * odd(i, 3);
    const [x, y, fast] = [(odd(i, 1) - 0.5) * 9, 2.5 + 6 * odd(i, 2), 11 + 17 * odd(i, 4)];
    const at: Vec3 = [x * since, 1.3 + y * since - 7.5 * since * since, 279 - fast * since];
    return since < 0 || at[1] < -3 ? null : { at, size: (0.4 + 0.5 * odd(i, 5)) * smooth(261.5, 268, at[2]) };
  }
  const [x, z] = HEAPS[i % 3]!;
  const [turn, r] = [odd(i, 6) * 6.28, 0.25 + 0.6 * odd(i, 7)];
  const hits = [[T.lands, 1], [T.steps[0], 0.6], [T.steps[1], 0.6], [T.roars, 0.9]] as const;
  const hop = Math.max(...hits.map(([at, much]) => (t < at ? 0 : much * (2.2 + 1.9 * odd(i, 8)) * (t - at) - 5.5 * (t - at) ** 2)));
  return hop <= 0 ? null : { at: [x + Math.sin(turn) * r * (1 + hop * 0.5), 1.35 - 0.55 * r + hop, z + Math.cos(turn) * r * (1 + hop * 0.5)], size: 0.6 + 0.5 * odd(i, 9) };
}
const PIECES = 64;

export function createIron(kit: Kit): { show(t: number): void; hide(): void } {
  const [doors, hands] = [createDoors(kit), createHands(kit)];
  // It stands before the wall like a sheet of light. Three layers: ember, amber, and the white heart.
  const [hole, blazing] = [1, LOUD].map((loud) => piece(kit, (b) => {
    const f = b.in({ turn: Math.PI });
    for (const [out, z, seed, one] of [[1.16, 0, 3, shine("#c62d14", 1.15 * loud)], [1.07, 0.03, 5, shine("#ff7d22", 1.7 * loud)], [0.97, 0.06, 8, shine("#ffe9b0", 3.2 * loud)]] as const) {
      const rim = edge(out, seed);
      for (let i = 0; i < HOLE; i++) f.tri([0, 0, z], [...rim[i]!, z], [...rim[i + 1]!, z], one);
    }
  })) as [Thing, Thing];
  // Smoke, black against the glow, stands beside the wall and the car while he does: nothing else is to be seen.
  const banks = piece(kit, (b) => {
    for (const [color, high, z] of [["#2a0b14", 1.5, 276.4], ["#12060d", 0, 276.2]] as const) for (const s of [1, -1]) {
      let from = 5;
      for (let i = 0; i < 9; i++) {
        const wide = 1.1 + 1.5 * odd(i, 24 + s);
        const top = high + 1 + 2.6 * odd(i, 27 + s) + 0.22 * i;
        const f = b.in({ x: s * (from + wide / 2), z, turn: Math.PI });
        const round = Array.from({ length: 9 }, (_, n): Flat => [Math.cos((n / 8) * Math.PI) * wide * (0.8 + 0.15 * odd(n, i)), top + Math.sin((n / 8) * Math.PI) * wide * 0.75]);
        for (let n = 0; n < 8; n++) f.quad([round[n]![0], -9, 0], [round[n]![0], round[n]![1], 0], [round[n + 1]![0], round[n + 1]![1], 0], [round[n + 1]![0], -9, 0], shine(color, 1));
        from += wide * 0.8;
      }
    }
    for (let i = 0; i < 14; i++) b.quad([-5, -4, 234 + i * 3], [-5, 1.5 + 0.9 * odd(i, 33), 234 + i * 3], [-5, 1.5 + 0.9 * odd(i + 1, 33), 237 + i * 3], [-5, -4, 237 + i * 3], shine("#12060d", 1));
  });
  // The light that the hole throws over the plates, in steps from white to ember, and the shadows in it.
  const lane = piece(kit, (b) => {
    const strip = (x0: number, x1: number, z0: number, z1: number, wide0: number, wide1: number, y: number, one: ReturnType<typeof shine>): void =>
      b.quad([x0 - wide0, y, z0], [x0 + wide0, y, z0], [x1 + wide1, y, z1], [x1 - wide1, y, z1], one);
    const steps = [["#ffd890", 2], ["#ffa83e", 1.6], ["#ff7a22", 1.25], ["#e4491a", 1], ["#9c2612", 0.8], ["#5a1512", 0.6]] as const;
    steps.forEach(([color, glow], i) => {
      for (let n = 0; n < 12; n++) {
        const at = (k: number): number => ((k / 12) * 2 - 1) * 4.1;
        const end = 278.9 - 3.1 * (i + 1) + 1.6 * odd(n, i + 20);
        strip(at(n + 0.5), at(n + 0.5), i ? 278.9 - 3.1 * i + 1.6 * odd(n, i + 19) : 278.9, end, 0.345, 0.345, 0.02, shine(color, glow * LOUD));
      }
    });
    const night = shine("#0a0509", 1);
    // His legs throw theirs to both sides; the lane between them is where the small one stands.
    for (const s of [1, -1]) strip(s * 2.5, s * 3.1, 278.4, 260, 1.75, 1.7, 0.028, night);
    strip(0, 0, 265.7, 256, 0.17, 0.5, 0.034, night);
  });
  // The same pair looks through the iron, and out of the black shape in the fire.
  const [eyes, glare] = [1, LOUD].map((loud) => piece(kit, (b) => {
    const f = b.in({ turn: Math.PI });
    for (const s of [1, -1] as const) for (const [r, z, one] of [[1.35, 0, shine("#a81c10", loud)], [1, 0.012, shine("#ff5a1e", 1.8 * loud)], [0.55, 0.024, shine("#fff0c0", 3 * loud)]] as const) {
      // Long, slanting inwards and down, like the slits of a visor.
      const p = (x: number, y: number): Vec3 => [s * (0.42 + x * 0.27 * r), y * 0.085 * r + 0.085 * x, z];
      const four = [p(-1, -0.7), p(0.8, -1), p(1, 0.7), p(-0.8, 0.5)] as const;
      f.quad(...((s > 0 ? four : [...four].reverse()) as [Vec3, Vec3, Vec3, Vec3]), one);
    }
  })) as [Thing, Thing];
  const black = new PaintMesh();
  lump(black, [0, 0, 0], 0.2, 41, iron({ light: -0.2, rust: 0 }), { mesh: black, coat: (at, facing) => ({ ...plain("#ff5a22")(at, facing), glow: 1.7 }), share: 0.4 });
  const coals = kit.thing(black, PIECES);
  const own = [hole, blazing, banks, lane, eyes, glare, coals];
  const [m, turn] = [new THREE.Matrix4(), new THREE.Quaternion()];
  const clear = (): void => {
    doors.clear();
    hands.clear();
    for (const one of own) one.clear();
  };
  const done = (): void => {
    for (const one of [...doors.all, ...hands.all, ...own]) one.show();
  };
  return {
    show(t) {
      clear();
      doors.show(t);
      hands.show(t);
      const [open, wide] = [eyesAt(t), holeAt(t)];
      // They look about, and stop at him.
      const looks = 0.05 * Math.sin((t - T.eyes) * 5) * (1 - smooth(T.finds - 0.3, T.finds, t));
      if (open > 0.01) eyes.put(m.makeScale(1, open, 1).setPosition(looks, 2.12, FRONT - 0.09));
      const wakes = headAt(t);
      if (wakes) glare.put(m.makeScale(0.5, 0.95 * wakes.open, 1).setPosition(...wakes.at));
      if (wide > 0) {
        const lick = 1 + 0.012 * Math.sin(t * 31) + 0.01 * Math.sin(t * 47);
        (t >= T.looms && t < T.comes ? blazing : hole).put(m.makeScale(wide * lick, wide * (2 - lick) * (1 + 0.015 * Math.sin(t * 23)), 1).setPosition(0, 0, 279.24));
      }
      if (t >= T.looms && t < T.comes) for (const one of [banks, lane]) one.put(m.identity());
      for (let i = 0; i < PIECES; i++) {
        const one = coalAt(i, t);
        if (one) coals.put(m.compose(new THREE.Vector3(...one.at), turn.setFromEuler(new THREE.Euler(t * (4 + 6 * odd(i, 10)), i, t * 5 * odd(i, 11))), new THREE.Vector3(one.size, one.size, one.size)));
      }
      done();
    },
    hide() {
      clear();
      done();
    },
  };
}
