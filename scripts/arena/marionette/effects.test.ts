import { describe, expect, it } from "vitest";
import { HERO, type Orders, STEP } from "../../../src/arena/banisher";
import { advance, type Block, createBossFight, type Fight } from "../../../src/arena/fight";
import { KINDS } from "../../../src/arena/kinds";
import { FLOOR, POSTS } from "../../../src/arena/place";
import { attack, slump } from "../../../src/arena/marionette";
import { type Attack, ATTACK_NAMES, ATTACKS, BOSS, handAt } from "../../../src/arena/marionette-acts";
import { marionette } from "../creatures/marionette";
import { Rig, strike } from "../creatures/rig";
import { Brush, MATTER, SIZE, type Spot, STRING, type Strokes, type V, WOOD } from "./brush";
import { closingAt, drop, shockAt } from "./drop";
import { type BossScene, trianglesOf } from "./effects";
import { hand, reachOf } from "./hand";
import { fistAt, forearmAt, WRIST } from "./joints";
import { rise, SNAPPED, snapped } from "./moods";
import { acrossFloor, needles, pointAt } from "./needles";
import { brew, DRIES, facing, paint, remember, shines } from "./picture";
import { snare, throwOf } from "./snare";
import { filledTo, mowsAt, sweep } from "./sweep";
import { postOf, whirl } from "./whirl";

const STAY: Orders = { ahead: 0, right: 0, yaw: 0, pitch: 0, eye: [0, 1.6, -9], aim: false, fire: false, dodge: false, reload: false };
interface Mark { points: V[]; wide: number; lies: boolean; kind: number; seed: number }
const read = ({ data, count }: Strokes): Mark[] => Array.from({ length: count }, (_, n) => {
  const i = n * SIZE;
  const [a, b, c] = [0, 4, 8].map((at): V => [data[i + at]!, data[i + at + 1]!, data[i + at + 2]!]) as [V, V, V];
  // The bend itself is no point of the stroke; its middle is.
  const middle = a.map((v, k) => v / 4 + b[k]! / 2 + c[k]! / 4) as V;
  return { points: [a, middle, c], wide: data[i + 3]!, lies: data[i + 13] === 1, kind: data[i + 15]!, seed: data[i + 11]! };
});
const marks = (draw: (to: Brush) => void): Mark[] => {
  const brush = new Brush();
  draw(brush);
  return [...read(brush.dabs), ...read(brush.longs)];
};
const lying = (list: readonly Mark[]): Mark[] => list.filter(({ lies }) => lies);
const moments = (from: number, to: number, step = 0.05): number[] => Array.from({ length: Math.floor((to - from) / step + 1e-6) + 1 }, (_, i) => from + i * step);
/** A point as metres ahead of a place and to its left. */
const own = ({ x, z, heading }: Spot, [px, , pz]: V): { ahead: number; left: number; r: number; turn: number } => {
  const [dx, dz, sin, cos] = [px - x, pz - z, Math.sin(heading), Math.cos(heading)];
  const [ahead, left] = [dx * sin + dz * cos, dx * cos - dz * sin];
  return { ahead, left, r: Math.hypot(ahead, left), turn: Math.atan2(left, ahead) };
};
const SPOT: Spot = { x: 1.5, z: -2, heading: 2.2 };
const HERO = { x: 0, z: -6, tangled: 0, bound: 0 };

/** A fight that stands ready, with it at 0, 0 and him `away` metres before it. */
function ready(away = 6): { f: Fight; block: Block } {
  const f = createBossFight(3);
  const block = f.blocks[0]!;
  Object.assign(block, { x: 0, z: 0, was: { x: 0, z: 0 }, heading: Math.PI, mood: "chase", t: -99 });
  Object.assign(f.hero, { x: 0, z: -away, was: { x: 0, z: -away } });
  return { f, block };
}
const sceneOf = (f: Fight, clock: number): BossScene => {
  const block = f.blocks.find(({ kind }) => kind === "marionette") ?? null;
  const at = block ?? f.boss!.target;
  return { boss: f.boss!, block, at: { x: at.x, z: at.z }, hero: { x: f.hero.x, z: f.hero.z, tangled: f.hero.tangled, bound: f.hero.bound }, palm: [at.x + 0.5, 1.9, at.z], k: 1, eye: [f.hero.x, 1.9, f.hero.z - 3], clock, dt: STEP };
};

describe("the Marionette's warnings and blows", () => {
  it("sweep: the fan is all of what the arm mows, and nothing else", () => {
    const { from, to, reach, blow } = ATTACKS.sweep;
    for (const at of moments(0.1, 1.4)) for (const { points } of lying(marks((brush) => sweep(brush, SPOT, at))).filter(({ kind, seed }) => kind !== WOOD && (seed < 1150 || seed > 1200))) for (const p of points) {
      const { r, turn } = own(SPOT, p);
      expect(r).toBeLessThan(reach + 0.01);
      expect(turn).toBeLessThan(from + 0.03);
      expect(turn).toBeGreaterThan(to - 0.03);
    }
    // Full when the arm sets off: from any place in it the next stroke is near.
    const full = lying(marks((brush) => sweep(brush, SPOT, blow[0]))).flatMap(({ points }) => points.map((p) => own(SPOT, p)));
    for (let r = 1; r <= reach - 0.1; r += 0.4) for (let turn = to + 0.05; turn < from; turn += 0.2) {
      const near = Math.min(...full.map((p) => Math.hypot(p.r * Math.sin(p.turn) - r * Math.sin(turn), p.r * Math.cos(p.turn) - r * Math.cos(turn))));
      expect(near).toBeLessThan(0.5);
    }
    expect(filledTo(blow[0])).toBe(to);
    expect([mowsAt(from), mowsAt(to)]).toEqual(blow);
  });

  it("drop: the ring is as wide as the blow, and the other one reaches it as it lands", () => {
    const { up, lands, radius } = ATTACKS.drop;
    const target = { x: 3, z: 1 };
    const middle: Spot = { ...target, heading: 0 };
    for (const at of moments(up + 0.12, lands - 0.02)) {
      const ring = lying(marks((brush) => drop(brush, SPOT, target, at))).filter(({ seed }) => seed >= 100 && seed < 196);
      expect(ring).toHaveLength(96);
      const far = ring.flatMap(({ points }) => points.map((p) => own(middle, p).r));
      expect(Math.max(...far)).toBeLessThan(radius);
      expect(Math.max(...far)).toBeGreaterThan(radius - 0.12);
    }
    expect(closingAt(lands)).toBeCloseTo(radius, 6);
    expect(closingAt(lands - 0.1)).toBeGreaterThan(radius + 0.2);
    expect(shockAt(lands)).toBe(0);
    expect(shockAt(lands + 0.5)).toBe(radius);
    for (const at of moments(lands + 0.11, ATTACKS.drop.seconds)) for (const { points, kind } of marks((brush) => drop(brush, SPOT, target, at)))
      if (kind < MATTER) for (const p of points) expect(own(middle, p).r).toBeLessThan(radius + 0.02);
  });

  it("hand: the lane is as long as the rules let it fly, wherever it stands, and as wide as it hits", () => {
    for (let i = 0; i < 40; i++) {
      const { f, block } = ready();
      Object.assign(block, { x: Math.sin(i * 2.4) * (i % 9), z: Math.cos(i * 2.4) * (i % 9) });
      Object.assign(f.hero, { x: Math.sin(i * 1.3) * 11, z: Math.cos(i * 1.3) * 11 });
      attack(f, block, "hand");
      let before = 0;
      while ((block.at ?? 0) < ATTACKS.hand.out[0]) {
        before = reachOf(block);
        advance(f, STAY);
      }
      expect(before).toBeCloseTo(f.boss!.reach, 6);
    }
    const wrist: V = [0, 2.6, 0];
    for (const at of moments(0.1, 2.1)) {
      const far = handAt(at, 8);
      for (const { points, lies, kind } of marks((brush) => hand(brush, SPOT, at, 8, wrist))) for (const p of points) {
        const { ahead, left } = own(SPOT, p);
        if (lies || kind !== STRING) expect(ahead).toBeLessThan(8 + ATTACKS.hand.radius + 0.02);
        if (lies) expect(Math.abs(left)).toBeLessThan(ATTACKS.hand.radius + 0.01);
      }
      // The string ends in the hand.
      const string = marks((brush) => hand(brush, SPOT, at, 8, wrist)).filter(({ kind }) => kind === STRING);
      expect(string.length > 0).toBe(far !== null);
      if (far !== null) expect(own(SPOT, string.at(-1)!.points[2]!).ahead).toBeCloseTo(far - WRIST.back, 1);
    }
  });

  it("strings: they are in the floor when they hurt, and the seam is as wide and as long as the row", () => {
    const { falls, stays, wide } = ATTACKS.strings;
    for (const t of [falls, falls + 0.06, falls + 0.12]) expect(pointAt(t)).toBe(0);
    expect(pointAt(falls - 0.08)).toBeGreaterThan(4);
    expect(pointAt(falls + stays)).toBeGreaterThan(12);
    const lane = { x: 3, z: -5, heading: 0.7, t: 0, struck: false };
    const [from, until] = acrossFloor(lane);
    for (const end of [from, until]) expect(Math.hypot(lane.x + Math.sin(0.7) * end, lane.z + Math.cos(0.7) * end)).toBeCloseTo(FLOOR - 0.3, 5);
    for (const t of moments(0.35, falls + stays)) {
      const list = marks((brush) => needles(brush, { ...lane, t }, [30, 2, 30], 0));
      for (const { points } of list) for (const p of points) if (p[1] < 1) expect(Math.abs(own(lane, p).left)).toBeLessThan(wide + 0.05);
      if (t > falls) continue;
      const along = lying(list).flatMap(({ points }) => points.map((p) => own(lane, p).ahead));
      expect(Math.min(...along)).toBeLessThan(from + 0.3);
      expect(Math.max(...along)).toBeGreaterThan(until - 0.4);
    }
  });

  it("snare: the thread ends where the noose will, and the noose is drawn where it is", () => {
    for (let i = 0; i < 24; i++) {
      const { f, block } = ready();
      Object.assign(block, { x: Math.sin(i) * 3, z: Math.cos(i) * 3 });
      Object.assign(f.hero, { x: Math.sin(i * 2.1) * 10, z: Math.cos(i * 2.1) * 10 });
      attack(f, block, "snare");
      while (!f.boss!.snare) advance(f, STAY);
      const far = throwOf(block);
      // Out of its way, so that only a post or its length ends it.
      Object.assign(f.hero, { x: 40, z: 40 });
      let last = 0;
      for (; f.boss!.snare; advance(f, STAY)) last = f.boss!.snare.far;
      expect(Math.abs(last - far)).toBeLessThan(0.35);
    }
    const noose = { x: 2, z: 5, was: { x: 2, z: 5 }, heading: 0, far: 5, caught: false };
    const loop = marks((brush) => snare(brush, SPOT, null, [0, 2, 0], noose, HERO, 1, 0)).filter(({ kind, seed }) => kind === STRING && seed < 202).flatMap(({ points }) => points);
    const [left, right] = [Math.min(...loop.map(([x]) => x)), Math.max(...loop.map(([x]) => x))];
    expect((left + right) / 2).toBeCloseTo(2, 1);
    expect(right - left).toBeGreaterThan(ATTACKS.snare.radius * 1.85);
    expect(right - left).toBeLessThan(ATTACKS.snare.radius * 2.15);
  });

  it("whirl: the wind goes as far as it hurts", () => {
    for (const at of moments(0.6, 3.2)) {
      const far = marks((brush) => whirl(brush, SPOT, at)).flatMap(({ points }) => points.map((p) => own(SPOT, p).r));
      expect(Math.max(...far)).toBeLessThan(ATTACKS.whirl.reach + 0.03);
      expect(Math.max(...far)).toBeGreaterThan(ATTACKS.whirl.reach - 0.15);
    }
    for (const post of POSTS) expect(postOf({ x: post.x + 1, z: post.z })).toBe(post);
  });

  it("leaves nothing behind", () => {
    const none = (draw: (to: Brush) => void): void => expect(marks(draw)).toHaveLength(0);
    none((to) => sweep(to, SPOT, ATTACKS.sweep.seconds));
    none((to) => drop(to, SPOT, SPOT, ATTACKS.drop.seconds));
    none((to) => hand(to, SPOT, ATTACKS.hand.seconds, 9, [0, 2, 0]));
    none((to) => snare(to, SPOT, ATTACKS.snare.seconds, [0, 2, 0], null, HERO, 1, 0));
    none((to) => whirl(to, SPOT, ATTACKS.whirl.seconds));
    none((to) => rise(to, SPOT, KINDS.marionette.rise));
    none((to) => snapped(to, SPOT, SNAPPED));
    const { f, block } = ready();
    none((to) => paint(to, sceneOf(f, 1), remember()));
    slump(f, block, BOSS.slack.post);
    block.t = BOSS.slack.post;
    none((to) => paint(to, sceneOf(f, 1), remember()));
  });

  it("each attack warns at once, long before it hurts", () => {
    for (const name of ATTACK_NAMES) {
      const { f, block } = ready();
      attack(f, block, name);
      const warns = name === "drop" ? ATTACKS.drop.up + 0.1 : name === "strings" ? ATTACKS.strings.marks[0] + 0.1 : 0.12;
      while ((block.at ?? 0) < warns) advance(f, STAY);
      const brush = new Brush();
      paint(brush, sceneOf(f, 1), remember());
      expect(brush.dabs.count + brush.longs.count, name).toBeGreaterThan(20);
      expect(f.hero.health).toBe(100);
    }
  });

  it("nothing pops in or out: between two pictures a stroke only grows or dries by so much, but for the blows themselves", () => {
    const blows: Record<Attack, readonly (readonly [number, number])[]> = {
      sweep: [[0.95, 1.6]], drop: [[0.55, 1.1], [1.6, 2.3]], hand: [[0.95, 1.4], [1.6, 2.2]], strings: [[1.0, 2.6]], snare: [[0.85, 1.3]], whirl: [[0.85, 1.2]],
    };
    for (const name of ATTACK_NAMES) {
      const { f, block } = ready(8);
      attack(f, block, name);
      const memory = remember();
      const brush = new Brush();
      const area = (): number => {
        brush.clear();
        paint(brush, sceneOf(f, f.time), memory);
        return [brush.dabs, brush.longs].flatMap(read).reduce((sum, { points: [a, , c], wide }) => sum + wide * Math.hypot(a[0] - c[0], a[1] - c[1], a[2] - c[2]), 0);
      };
      let [before, most, worst] = [area(), 0, 0];
      const jumps: [number, number][] = [];
      while (block.attack === name) {
        advance(f, STAY);
        f.hero.health = 100;
        const now = area();
        most = Math.max(most, now);
        jumps.push([block.attack ? block.at! : ATTACKS[name].seconds, Math.abs(now - before)]);
        before = now;
      }
      for (const [at, jump] of jumps) if (!blows[name].some(([a, b]) => at >= a && at <= b) && jump > worst) worst = jump;
      expect(worst / most, name).toBeLessThan(0.14);
      expect(before, name).toBeLessThan(most * 0.5);
    }
  });

  it("an attack that is broken off dries up instead of vanishing", () => {
    const { f, block } = ready();
    attack(f, block, "whirl");
    const memory = remember();
    const count = (): number => {
      const brush = new Brush();
      paint(brush, sceneOf(f, f.time), memory);
      return brush.dabs.count;
    };
    while (block.at! < 1.2) advance(f, STAY), count();
    slump(f, block, BOSS.slack.snap);
    advance(f, STAY);
    expect(count()).toBeGreaterThan(150);
    for (let i = 0; i < 60 * (DRIES + 0.05); i++) advance(f, STAY), count();
    expect(memory.cut).toBeNull();
  });

  it("strings: none hangs between his eye and the puppet", () => {
    const eye: V = [0.6, 1.9, -9];
    const lane = { x: 0, z: -6, heading: 0, t: ATTACKS.strings.falls + 0.05, struck: false };
    const strings = marks((brush) => needles(brush, lane, eye, 0, { x: 0, z: 0 })).filter(({ kind, points }) => kind === STRING && points.every(([, y]) => y > 0.9));
    expect(strings.length).toBeGreaterThan(20);
    for (const { points: [[x, , z]] } of strings) if (z > eye[2] && z < 0) expect(Math.abs(x - eye[0] * (z / eye[2]))).toBeGreaterThan(0.12);
  });

  it("its strings end where the finished puppet's hands are", () => {
    const rig = new Rig(marionette.bones);
    const wrist = marionette.bones.find(({ name }) => name === "handR")!.at;
    for (const t of [1, 1.3, 1.8]) {
      strike(marionette, rig, { act: "hand", t, time: t, seed: 0, way: 0, speed: { ahead: 0, left: 0 }, reach: ATTACKS.hand.reach });
      const [left, up, ahead] = rig.point("handR", wrist);
      expect(Math.hypot(left, up - WRIST.up, ahead - (handAt(t, ATTACKS.hand.reach)! - WRIST.back)), `flying wrist at ${t}`).toBeLessThan(0.1);
      expect(forearmAt(t)[2], `the arm at ${t}`).toBeGreaterThan(1.5);
    }
    // While it hauls, the string runs through its right fist, which is before its breast.
    for (const t of [1.2, 1.3, 1.4, 1.5]) {
      const [left, up, ahead] = fistAt(t);
      expect(Math.abs(left), `fist at ${t}`).toBeLessThan(0.75);
      expect(up).toBeGreaterThan(1.3);
      expect(ahead).toBeGreaterThan(0.25);
    }
  });

  it("knows which way he looks from where the camera stands", () => {
    for (const yaw of [0, 1.2, -2.6]) {
      const eye: V = [-Math.cos(yaw) * 0.62 - Math.sin(yaw) * 3, 1.9, Math.sin(yaw) * 0.62 - Math.cos(yaw) * 3];
      const is = facing({ hero: { x: 0, z: 0, tangled: 0, bound: 0 }, eye });
      expect(Math.cos(is - yaw)).toBeGreaterThan(0.999);
    }
  });

  it("the storm gathers with every part of the fight, and its light goes with its blows", () => {
    const { f, block } = ready();
    const memory = remember();
    const much = [0, 1, 2].map((phase) => {
      f.boss!.phase = phase as 0 | 1 | 2;
      for (let i = 0; i < 400; i++) brew(sceneOf(f, i * STEP), memory);
      return memory.storm.much;
    });
    expect(much[1]!).toBeGreaterThan(much[0]! + 0.2);
    expect(much[2]!).toBeGreaterThan(much[1]! + 0.2);
    expect(shines(sceneOf(f, 1))).toHaveLength(0);
    for (const name of ATTACK_NAMES) {
      attack(f, block, name);
      let most = 0;
      while (block.attack === name) {
        advance(f, STAY);
        f.hero.health = 100;
        for (const { power, half, x, z } of shines(sceneOf(f, f.time))) {
          for (const v of [power, half, x, z]) expect(Number.isFinite(v)).toBe(true);
          most = Math.max(most, power);
        }
      }
      expect(most, name).toBeGreaterThan(0.12);
      Object.assign(block, { mood: "chase", t: -99, x: 0, z: 0, was: { x: 0, z: 0 } });
    }
  });

  it("whole fights fit into its strokes and its time, and every number is one", () => {
    const brush = new Brush();
    expect(trianglesOf(brush)).toBeLessThan(30_000);
    let [dabs, longs, spent, pictures] = [0, 0, 0, 0];
    const seen = new Set<Attack | "rise" | "slump">();
    for (const seed of [1, 2, 3]) {
      const f = createBossFight(seed);
      const memory = remember();
      for (let i = 0; i < 60 * 70; i++) {
        advance(f, { ...STAY, yaw: i / 200, ahead: Math.sin(i / 90), right: Math.cos(i / 70), dodge: i % 130 === 0 });
        Object.assign(f.hero, { health: 100 });
        const block = f.blocks[0];
        if (block && block.mood !== "rise" && i % 900 === 0) block.health -= 300;
        if (block) seen.add(block.attack ?? (block.mood === "stagger" ? "slump" : "rise"));
        const before = performance.now();
        brush.clear();
        paint(brush, sceneOf(f, i * STEP), memory);
        spent += performance.now() - before;
        pictures++;
        [dabs, longs] = [Math.max(dabs, brush.dabs.count), Math.max(longs, brush.longs.count)];
        for (const { data, count } of [brush.dabs, brush.longs]) for (let n = 0; n < count * SIZE; n++) if (!Number.isFinite(data[n])) throw new Error(`stroke ${n / SIZE} of ${block?.attack} at ${block?.at}`);
      }
    }
    console.info(`most dabs ${dabs}, most long strokes ${longs}, ${(spent / pictures).toFixed(3)} ms a picture`);
    expect([...seen]).toHaveLength(ATTACK_NAMES.length + 2);
    expect(dabs).toBeLessThan(brush.dabs.most);
    expect(longs).toBeLessThan(brush.longs.most);
    expect(spent / pictures).toBeLessThan(1);
  });
});
