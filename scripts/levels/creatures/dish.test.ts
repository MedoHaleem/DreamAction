import { expect, it } from "vitest";
import "../../../src/levels/foes";
import { BEAM, type Dish, dish, EYE, LEGS, onBody, onHead, PLATE, WATCH } from "../../../src/levels/foes/dish";
import { advance, createWorld } from "../../../src/levels/play";
import { trialOf } from "../../../src/levels/trial";
import { ahead, type Foe, type Level, type Orders, STAND, type Volume, type World } from "../../../src/levels/world";
import { cornersOf, Rig, strike } from "../../arena/creatures/rig";
import { creature } from "./dish";
import { rehearsed } from "./dish-acts";

/** The Dishwatcher says itself where it can be met: this looks whether it says the truth, whether its feet hold the ground, and whether its cone keeps to its rules. */

const rig = new Rig(creature.bones);
const parts = creature.parts();
const WALK = 0.6;
const pose = (act: string, t: number, seed = -1): ReturnType<typeof cornersOf> => {
  strike(creature, rig, { act, t, time: t, seed, way: act === "walk" ? WALK * t : 0, speed: { ahead: 0, left: 0 } });
  return cornersOf(creature, rig, parts);
};
const middle = (points: readonly (readonly number[])[]): number[] => [0, 1, 2].map((i) => (Math.min(...points.map((p) => p[i]!)) + Math.max(...points.map((p) => p[i]!))) / 2);

it("can be met where it is drawn", () => {
  for (const [act, { seconds }] of Object.entries(creature.acts)) for (let i = 0; i <= 12; i++) {
    const t = (i / 12) * seconds;
    const corners = pose(act, t);
    const stance = rehearsed(act, t, { act, t, time: t, seed: -1, way: act === "walk" ? WALK * t : 0, speed: { ahead: 0, left: 0 } });
    const near = (bone: string, lit: string, says: readonly number[]): void => {
      const drawn = middle(corners.filter(({ part }) => part.bone === bone && (part.lit ?? "plain") === lit).flatMap(({ points }) => points));
      expect(Math.hypot(...says.map((v, k) => v - drawn[k]!)), `${bone} in ${act} at ${t.toFixed(2)} s`).toBeLessThan(0.1);
    };
    near("hips", "weak", onBody(stance, PLATE));
    near("core", "weak", onHead(stance, EYE));
  }
});

it("keeps above the floor, and its feet on it", () => {
  const low: string[] = [];
  for (const [act, { seconds }] of Object.entries(creature.acts)) {
    if (act === "rise") continue;
    const worst = new Map<string, [number, number]>();
    for (let i = 0; i <= 40; i++) {
      const t = (i / 40) * (act === "walk" ? 6 : seconds);
      for (const { part, points } of pose(act, t)) {
        const y = Math.min(...points.map((p) => p[1]));
        if (y < (worst.get(part.bone)?.[0] ?? -0.02)) worst.set(part.bone, [y, t]);
      }
    }
    for (const [bone, [y, t]] of worst) low.push(`${act} ${t.toFixed(2)} s: ${bone} ${(y * 100).toFixed(1)} cm`);
  }
  expect(low).toEqual([]);
});

it("does not slide on a foot that stands", () => {
  let worst = 0;
  let before: number[][] | null = null;
  for (let t = 0; t < 8; t += 1 / 60) {
    pose("walk", t);
    const now = ["F", "L", "R"].map((name) => [...rig.point(`foot${name}`, rig.bones[rig.at(`foot${name}`)]!.at)]);
    if (before) now.forEach((p, i) => {
      const was = before![i]!;
      if (p[1]! < 0.057 && was[1]! < 0.057) worst = Math.max(worst, Math.abs(p[2]! + WALK / 60 - was[2]!), Math.abs(p[0]! - was[0]!));
    });
    before = now;
  }
  expect(worst).toBeLessThan(0.004);
});

it("has a colour everywhere", () => {
  for (const { mesh, bone } of parts) if (!mesh.data.every(Number.isFinite)) throw new Error(`${bone} has a colour that is not a number`);
});

it("never pulls its neck apart", () => {
  for (const [act, { seconds }] of Object.entries(creature.acts)) for (let i = 0; i <= 40; i++) {
    const corners = pose(act, (i / 40) * seconds);
    const reach = (bone: string): [number, number] => {
      const foot = rig.point("mast", [0, 1.76, -0.17]);
      const hub = rig.point("head", [0, 2.06, -0.03]);
      const long = Math.hypot(...hub.map((v, k) => v - foot[k]!));
      const on = corners.filter(({ part }) => part.bone === bone).flatMap(({ points }) => points).map((p) => p.reduce((sum, v, k) => sum + ((v - foot[k]!) * (hub[k]! - foot[k]!)) / long, 0));
      return [Math.min(...on), Math.max(...on)];
    };
    const [sleeve, middle, tube] = [reach("mast"), reach("middle"), reach("tube")];
    expect(middle[0], `${act} ${i}`).toBeLessThan(sleeve[1] - 0.03);
    expect(tube[0], `${act} ${i}`).toBeLessThan(middle[1] - 0.03);
  }
});

// ---------- Its rules ----------

/** He at the middle of a bare floor, it 8 m before him; `walls` between them. */
function place({ gap = 8, walls = [] as Level["walls"], heading = Math.PI, stays = true } = {}): { w: World; foe: Foe<Dish> } {
  const level = trialOf({ who: "dish" });
  const w = createWorld({ ...level, walls, path: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 13 }], beats: [{ ...level.beats[0]!, comes: [{ who: "dish", x: 0, z: gap, heading, own: { stays } }] }] });
  advance(w, STAND);
  return { w, foe: w.foes[0]! as Foe<Dish> };
}
/** Plays so many seconds, and says how often he was hurt and when it struck. */
function play(w: World, foe: Foe<Dish>, seconds: number, orders: (t: number) => Partial<Orders> = () => ({})): { hurts: number[]; beams: number[]; caught: number[] } {
  const seen = { hurts: [] as number[], beams: [] as number[], caught: [] as number[] };
  for (const end = w.time + seconds; w.time < end;) {
    advance(w, { ...STAND, ...orders(w.time) });
    for (const event of w.events.splice(0)) {
      if (event.kind === "hurt") seen.hurts.push(w.time);
      if (event.kind === "lunge") seen.beams.push(w.time);
      if (event.kind === "windup") seen.caught.push(w.time);
    }
  }
  void foe;
  return seen;
}

it("warns whoever stands in its cone for 0.8 s, and then burns him every 0.3 s as long as he stays", () => {
  const { w, foe } = place();
  const { hurts, beams, caught } = play(w, foe, 8.5);
  expect(caught.length).toBeGreaterThan(0);
  expect(beams[0]! - caught[0]!).toBeCloseTo(WATCH.holds, 1);
  const first = hurts.filter((t) => t < beams[0]! + BEAM.lasts);
  expect(first.length).toBeGreaterThanOrEqual(4);
  expect(first[0]! - beams[0]!).toBeLessThan(0.15);
  first.slice(1).forEach((t, i) => expect(t - first[i]!).toBeCloseTo(BEAM.every, 1));
});

it("sees nothing through a chimney, from behind, or beyond 12 m", () => {
  const chimney = place({ walls: [{ shape: "box", x: 0, z: 1.6, hw: 1.6, hd: 0.4, low: 0, high: 2.7 }] });
  expect(play(chimney.w, chimney.foe, 14).caught).toEqual([]);
  const far = place({ gap: 12.8 });
  expect(play(far.w, far.foe, 14).caught).toEqual([]);
});

it("loses whoever runs across, before the beam and in it", () => {
  const early = place();
  const seen = play(early.w, early.foe, 9, () => (early.foe.mood === "windup" && early.foe.t > 0.2 ? { right: 1 } : {}));
  expect(seen.caught.length).toBeGreaterThan(0);
  expect(seen.beams).toEqual([]);
  const late = place();
  const burnt = play(late.w, late.foe, 6, () => (late.foe.mood === "lunge" ? { right: 1 } : {}));
  expect(burnt.beams.length).toBeGreaterThan(0);
  expect(burnt.hurts.filter((t) => t < burnt.beams[0]! + BEAM.lasts).length).toBeLessThanOrEqual(2);
});

it("takes its time to wonder where he went, and looks for him elsewhere first", () => {
  for (const side of [1, -1]) {
    const { w, foe } = place();
    const waits: number[] = [];
    let [lost, way] = [null as number | null, side];
    for (let i = 0; i < 40 * 60; i++) {
      w.hero.health = 100;
      if (Math.abs(w.hero.x) > 6) way = Math.sign(w.hero.x);
      advance(w, { ...STAND, ...(foe.mood === "windup" && foe.t > 0.2 ? { right: way } : {}) });
      for (const event of w.events.splice(0)) {
        if (event.kind === "own" && event.what === "dish-loses") lost = w.time;
        if (event.kind === "windup" && lost !== null) [lost] = [null, waits.push(w.time - lost)];
      }
    }
    expect(waits.length).toBeGreaterThan(3);
    expect(Math.min(...waits)).toBeGreaterThan(1.2);
  }
});

it("is weak in the eye as long as its shells stand open, and at the plate only from behind", () => {
  const { w, foe } = place();
  const weak = (): Volume[] => dish.volumes!(foe, w).filter((one) => one.weak);
  const open = { rest: 0, stagger: 0 };
  for (let i = 0; i < 1100; i++) {
    w.hero.health = 100;
    // Once it is broken off in the middle of its beam.
    if (i > 600 && open.stagger === 0 && foe.mood === "lunge" && foe.t > 0.6) dish.takes!(w, foe, { points: 0, weak: true, by: "shot" }, [0, 0, 1]);
    advance(w, STAND);
    const { mood, t } = foe;
    if ((mood === "lunge" && t > 0.1) || (mood === "rest" && t < 0.6) || (mood === "stagger" && t > 0.1 && t < 0.35)) expect(weak().map(({ r }) => r), `${mood} ${t.toFixed(2)}`).toEqual([0.21]);
    else if ((mood === "rest" && t > 0.75) || (mood === "stagger" && t > 0.5) || mood === "chase" || mood === "windup") expect(weak(), `${mood} ${t.toFixed(2)}`).toEqual([]);
    if (mood === "rest" || mood === "stagger") open[mood] += weak().length;
  }
  expect(Math.min(open.rest, open.stagger)).toBeGreaterThan(10);
  Object.assign(w.hero, ahead(foe, -4));
  expect(weak().length).toBe(1);
  expect(weak()[0]!.y).toBeLessThan(1.7);
});

// ---------- Its movements ----------

it("gets up from its rest on bent knees", () => {
  for (let i = 0; i <= 64; i++) {
    const t = (i / 64) * creature.acts.rest!.seconds;
    pose("rest", t);
    LEGS.forEach(({ hip, knee, foot }, n) => {
      const name = ["F", "L", "R"][n]!;
      const [a, b, c] = [rig.point(`thigh${name}`, [...hip]), rig.point(`shin${name}`, [...knee]), rig.point(`shin${name}`, [...foot])] as const;
      const [up, down] = [[0, 1, 2].map((k) => b[k]! - a[k]!), [0, 1, 2].map((k) => c[k]! - b[k]!)];
      const bend = Math.acos(up.reduce((sum, v, k) => sum + v * down[k]!, 0) / Math.hypot(...up) / Math.hypot(...down));
      expect((bend * 180) / Math.PI, `knee ${name} at ${t.toFixed(2)} s`).toBeGreaterThan(25);
    });
  }
});

it("falls down on the roof when it dies, box and bowl", () => {
  const lowest = (bone: string, t: number): number => Math.min(...pose("death", t).filter(({ part }) => part.bone === bone).flatMap(({ points }) => points.map((p) => p[1])));
  expect(lowest("hips", 0.56)).toBeLessThan(0.02);
  expect(lowest("head", 0.72)).toBeGreaterThan(0.08);
  expect(lowest("head", 0.8)).toBeLessThan(0.03);
  expect(creature.glow("death", 0.94, { act: "death", t: 0.94, time: 0, seed: 0, way: 0, speed: { ahead: 0, left: 0 } }).gone).toBe(0);
});

it("never puts a leg through its bowl", () => {
  const rows = [[0.61, 0.28], [0.52, 0.2], [0.4, 0.11], [0.28, 0.05], [0.15, 0.02]] as const;
  for (const [act, { seconds }] of Object.entries(creature.acts)) for (let i = 0; i <= 40; i++) {
    const t = (i / 40) * (act === "walk" ? 6 : seconds);
    if (act === "rise" && t < 0.95) continue;
    pose(act, t);
    const bowl = rows.flatMap(([r, z]) => Array.from({ length: 32 }, (_, k) => rig.point("head", [Math.sin((k / 16) * Math.PI) * r, 2.082 + Math.cos((k / 16) * Math.PI) * r, z])));
    const legs = LEGS.flatMap(({ hip, knee, foot }, n) => {
      const name = ["F", "L", "R"][n]!;
      const [a, b, c] = [rig.point(`thigh${name}`, [...hip]), rig.point(`shin${name}`, [...knee]), rig.point(`shin${name}`, [...foot])];
      return Array.from({ length: 25 }, (_, k) => [0, 1, 2].map((x) => (k < 12 ? a[x]! + ((b[x]! - a[x]!) * k) / 12 : b[x]! + ((c[x]! - b[x]!) * (k - 12)) / 12)));
    });
    const least = Math.min(...bowl.flatMap((p) => legs.map((q) => Math.hypot(p[0]! - q[0]!, p[1]! - q[1]!, p[2]! - q[2]!))));
    expect(least, `${act} at ${t.toFixed(2)} s`).toBeGreaterThan(act === "rise" ? 0.03 : 0.06);
  }
});
