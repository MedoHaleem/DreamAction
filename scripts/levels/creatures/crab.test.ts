import { expect, it } from "vitest";
import "../../../src/levels/foes";
import { CAR_BALLS, clawAt, CRAB, crab, type CrabOwn, DOWN, FACE, GUARD, guards } from "../../../src/levels/foes/crab";
import { strike as hit } from "../../../src/levels/hits";
import { bridge } from "../../../src/levels/places/bridge";
import { PART } from "../../../src/levels/places/bridge-plan";
import { createPilot, playThrough, SKILLS, steer } from "../../../src/levels/pilot";
import { advance, createWorld } from "../../../src/levels/play";
import { trialOf } from "../../../src/levels/trial";
import { type Foe, headingTo, moodOf, sees, STAND, turnTo, type World } from "../../../src/levels/world";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import { cornersOf, Rig, strike } from "../../arena/creatures/rig";
import { creature } from "./crab";
import { tells } from "./crab-acts";
import { LEGS, onArm, onLeg } from "./crab-shape";

/** The Crab is where its rules say, keeps to the floor, keeps its feet where they stand, and does what its paragraph in the blueprint promises. */

type Crab = Foe<CrabOwn>;
const rig = new Rig(creature.bones);
const parts = creature.parts();
const pose = (act: string, t: number, way = 0): ReturnType<typeof cornersOf> => {
  strike(creature, rig, { act, t, time: t, seed: 0, way, speed: { ahead: act === "charge" ? CRAB.ram.fast : 0, left: act === "sidle" ? crab.tune.speed : 0 } });
  return cornersOf(creature, rig, parts);
};
const middle = (points: readonly Vec3[]): Vec3 => [0, 1, 2].map((i) => (Math.min(...points.map((p) => p[i]!)) + Math.max(...points.map((p) => p[i]!))) / 2) as unknown as Vec3;
const LIES = ["rise", "wake", "death"];

/** A bare floor with one crab, he at a place; `own` as an arrival would say it. */
function duel(own: Record<string, unknown> = {}, seed = 3, walls: World["level"]["walls"] = []): { w: World; foe: Crab } {
  const level = trialOf({ who: "crab", count: 1 });
  const w = createWorld({ ...level, walls, beats: level.beats.map((beat) => ({ ...beat, comes: beat.comes!.map((one) => ({ ...one, x: 0, z: 0, heading: Math.PI, own })) })) }, { seed });
  [w.hero.x, w.hero.z] = [0, -12];
  while (!w.foes.length && w.time < 10) advance(w, STAND);
  return { w, foe: w.foes[0]! as Crab };
}
const go = (w: World, seconds: number, until: () => boolean = () => false, each: () => void = () => undefined): void => {
  for (const end = w.time + seconds; w.time < end && !until(); ) {
    advance(w, STAND);
    each();
    w.events.length = 0;
  }
};
/** Awake, looking at him, with him so many metres before it. */
function facing(gap: number, more: Partial<CrabOwn> = {}, walls: World["level"]["walls"] = []): { w: World; foe: Crab } {
  const one = duel({}, 3, walls);
  go(one.w, 4, () => one.foe.mood === "chase");
  Object.assign(one.foe, { x: 0, z: 0, heading: Math.PI, t: 1 });
  Object.assign(one.foe.own, { waits: 0, ...more });
  [one.w.hero.x, one.w.hero.z, one.w.hero.health] = [0, -gap, 100];
  return one;
}

it("keeps above the floor in every act", () => {
  const low: string[] = [];
  for (const [act, { seconds }] of Object.entries(creature.acts)) {
    const worst = new Map<string, [number, number]>();
    for (let i = 0; i <= 60; i++) {
      const t = (i / 60) * seconds;
      for (const { part, points } of pose(act, t, t * CRAB.ram.fast)) {
        if (part.bone === "car" && act !== "death" && LIES.includes(act)) continue; // it lies on its sills, and what hangs under them is hidden
        const y = Math.min(...points.map((p) => p[1]));
        if (y < (worst.get(part.bone)?.[0] ?? -0.03)) worst.set(part.bone, [y, t]);
      }
    }
    for (const [bone, [y, t]] of worst) low.push(`${act} ${t.toFixed(2)} s: ${bone} ${(y * 100).toFixed(1)} cm`);
  }
  expect(low).toEqual([]);
});

it("can be met where it is drawn, in every act", () => {
  const { w, foe } = facing(6);
  Object.assign(w.hero, { x: 0, z: 6 });
  const off: string[] = [];
  for (const act of Object.keys(creature.acts)) {
    if (LIES.includes(act)) continue;
    for (let i = 0; i <= 24; i++) {
      const t = (i / 24) * creature.acts[act]!.seconds * 0.999;
      // From the landing on, it has turned round.
      Object.assign(foe, { x: 0, y: 0, z: 0, heading: 0, id: 0, t, pace: { ahead: 0, left: act === "sidle" ? 2 : 0 }, mood: ({ windup: "windup", draw: "windup", snap: "lunge", charge: "lunge", rest: "rest", skid: "rest", stagger: "stagger", flip: "stagger" } as const)[act as "windup"] ?? "chase" });
      Object.assign(foe.own, { ram: ["draw", "charge", "skid"].includes(act), down: act === "flip" ? t : null, winced: act === "flinch" ? t : 9 });
      const doing = crab.doing(foe, w);
      expect(doing.act).toBe(act);
      const corners = pose(act, t, t * CRAB.ram.fast);
      const volumes = crab.volumes!(foe, w);
      const near = (what: string, says: { x: number; y: number; z: number }, drawn: Vec3, by: number): void => {
        const far = Math.hypot(says.x - drawn[0], says.y - drawn[1], says.z - drawn[2]);
        if (far > by) off.push(`${what}, ${act} ${t.toFixed(2)} s: ${far.toFixed(2)} m off, says ${[says.x, says.y, says.z].map((one) => one.toFixed(2))}, drawn ${drawn.map((one) => one.toFixed(2))}`);
      };
      const soft = volumes.filter(({ weak }) => weak);
      // Behind its claws nothing of it is soft.
      const shut = guards(foe);
      // The claws are still on their way in the first and the last moments.
      const leads = !act.endsWith("dle") && act !== "flinch";
      expect([act, soft.length]).toEqual([act, act === "flip" ? 3 : shut ? 0 : 1]);
      near("face", shut ? volumes[0]! : soft[soft.length - 1]!, rig.point("face", FACE[0]), 0.1);
      const tin = volumes.filter(({ worth }) => worth === 0);
      expect(tin.length).toBe(CAR_BALLS.length);
      near("car", { x: 0, y: 0, z: 0, ...Object.fromEntries((["x", "y", "z"] as const).map((key) => [key, tin.reduce((sum, one) => sum + one[key], 0) / tin.length])) }, rig.point("car", [0, 1.22, -0.03]), 0.2);
      if (act === "flip") continue;
      const claw = middle(corners.filter(({ part }) => part.bone === "handR" || part.bone === "thumbR").flatMap(({ points }) => points));
      const [x, y, z] = clawAt(act, t);
      near("claw", { x, y, z }, claw, 0.3);
      if (shut && !leads) near("guard", { x: GUARD[0][0], y: GUARD[0][1], z: GUARD[0][2] }, middle(corners.filter(({ part }) => /^(hand|thumb)/.test(part.bone)).flatMap(({ points }) => points)), 0.25);
    }
  }
  expect(off).toEqual([]);
});

it("does not jump: neither within an act nor from one into the next, and its feet stay where they stand", () => {
  const seen: readonly [string, Vec3][] = [["car", [0, 1.5, 0.9]], ["car", [0, 1.5, -0.9]], ["handR", onArm("R", "wrist")], ["handL", onArm("L", "wrist")], ...LEGS.map((leg): [string, Vec3] => [`tip${leg}`, onLeg(leg, "tip")])];
  const jumps: string[] = [];
  const done = new Set<string>();
  const slides: string[] = [];
  for (const seed of [2, 5]) {
    const w = createWorld(trialOf({ who: "crab", count: 1 }), { seed });
    const pilot = createPilot(w, SKILLS.good, seed);
    let last: Vec3[] | null = null;
    const swung = new Set<string>(LEGS);
    let [act, since, t] = ["", 9, 0];
    let before: { act: string; t: number } | null = null;
    while (!w.over && w.time < 45) {
      w.hero.health = 100;
      const [foe] = w.foes as Crab[];
      if (foe) foe.health = 160;
      advance(w, { ...steer(w, pilot), fire: false });
      w.events.length = 0;
      if (!foe || foe.mood === "rise") continue;
      const doing = crab.doing(foe, w);
      if (doing.act !== act || (doing.t ?? 9) < t - 0.1) [before, act, since, t] = [act ? { act, t } : null, doing.act, 0, 0];
      else since += 1 / 60;
      done.add(act);
      t = doing.t ?? t + 1 / 60;
      strike(creature, rig, { act, t, since, ...(before && { before }), time: w.time, seed: foe.id, way: foe.way, speed: foe.pace, own: tells(foe, w, 1) });
      const [s, c] = [Math.sin(foe.heading), Math.cos(foe.heading)];
      const now = seen.map(([bone, at]): Vec3 => {
        const [x, y, z] = rig.point(bone, at);
        return [foe.x + x * c + z * s, foe.y + y, foe.z - x * s + z * c];
      });
      if (last) LEGS.forEach((leg, i) => {
        const swings = foe.own.feet[leg].from !== null;
        const stood = !swings && !swung.has(leg);
        if (swings) swung.add(leg);
        else swung.delete(leg);
        if (!stood || since <= 0.17 || (act !== "sidle" && act !== "idle")) return;
        const far = Math.hypot(now[4 + i]![0] - last![4 + i]![0], now[4 + i]![2] - last![4 + i]![2]);
        if (far > 0.02) slides.push(`${leg} ${act} ${t.toFixed(2)} s: ${far.toFixed(3)} m, ${foe.x.toFixed(1)} ${foe.z.toFixed(1)}, foot ${foe.own.feet[leg].x.toFixed(2)} ${foe.own.feet[leg].z.toFixed(2)}, drawn ${now[4 + i]!.map((one) => one.toFixed(2))}, pace ${foe.pace.ahead.toFixed(1)} ${foe.pace.left.toFixed(1)}, others ${LEGS.map((one) => foe.own.feet[one].k.toFixed(1))}`);
      });
      if (last) now.forEach((p, i) => {
        const far = Math.hypot(p[0] - last![i]![0], p[1] - last![i]![1], p[2] - last![i]![2]);
        // The claw in its blow, and what is thrown through the air, may be quick; a jump is quicker still.
        if (far > (i < 2 ? 0.33 : i === 2 && act === "snap" ? 0.7 : 0.46)) jumps.push(`${seen[i]![0]} ${act} ${t.toFixed(2)} s: ${far.toFixed(2)} m`);
      });
      last = now;
    }
  }
  expect(jumps).toEqual([]);
  expect(slides).toEqual([]);
  expect([...done]).toEqual(expect.arrayContaining(["sidle", "draw", "charge", "skid", "windup", "snap", "rest"]));
});

it("snaps at whoever is within reach before it, and not behind it or further off", () => {
  for (const [gap, aside, hurts] of [[2.4, 0, true], [2.9, 0, false], [2.4, 0.3, true], [2.4, -0.5, true], [2.4, 0.5, false], [2.4, -0.75, false], [2.4, 1.2, false]] as const) {
    const { w, foe } = facing(2.4);
    go(w, 1, () => foe.mood === "windup");
    expect([foe.mood, foe.own.ram]).toEqual(["windup", false]);
    const from = w.time;
    go(w, 1, () => foe.t > CRAB.snap.tracks + 0.05);
    const way = foe.heading + aside;
    [w.hero.x, w.hero.z] = [foe.x + Math.sin(way) * gap, foe.z + Math.cos(way) * gap];
    go(w, 1, () => foe.mood === "lunge");
    expect(w.time - from).toBeGreaterThan(0.6);
    go(w, 0.3);
    expect([gap, aside, w.hero.health]).toEqual([gap, aside, hurts ? 100 - CRAB.snap.damage : 100]);
  }
});

it("strikes with its claw where it hurts, and nowhere else", () => {
  // How near the claw comes to a man who stands there, over the whole blow.
  const misses = (gap: number, aside: number): number => {
    let least = Infinity;
    for (let t = 0; t <= CRAB.snap.lasts; t += 1 / 60) {
      const steps = CRAB.snap.steps * Math.min(t, CRAB.snap.at + 0.02);
      const [x, z] = [Math.sin(aside) * gap, Math.cos(aside) * gap - steps + CRAB.snap.steps * CRAB.snap.at];
      for (const { part, points } of pose("snap", t)) if (/^(hand|thumb)R/.test(part.bone)) for (const p of points) if (p[1] < 1.8) least = Math.min(least, Math.hypot(p[0] - x, p[2] - z) - 0.32);
    }
    return least;
  };
  const { left, right, reach } = CRAB.snap;
  const off: string[] = [];
  for (const gap of [1.8, reach - 0.05]) for (const aside of [right + 0.02, -0.4, 0, 0.2, left - 0.02]) if (misses(gap, aside) > 0.25) off.push(`${gap} m, ${aside.toFixed(2)}: ${misses(gap, aside).toFixed(2)} m`);
  expect(off).toEqual([]);
});

it("holds its claws before the soft place while it waits, and opens them to strike", () => {
  const { w, foe } = facing(6, { waits: 99 });
  const shot = (points: number, weak: boolean): number => hit(w, foe, { points, weak }, [0, 0, 1]);
  const bare = (): boolean => crab.volumes!(foe, w).some(({ weak }) => weak);
  expect(bare()).toBe(false);
  // The small claw does not cover all of its left side.
  Object.assign(w.hero, { x: foe.x + Math.sin(foe.heading + 0.7) * 3, z: foe.z + Math.cos(foe.heading + 0.7) * 3 });
  expect(bare()).toBe(true);
  Object.assign(w.hero, { x: 0, z: -2.5 });
  go(w, 2, () => foe.mood === "windup" && foe.t > 0.3);
  expect(bare()).toBe(true);
  expect(shot(20, true)).toBe(20);
  go(w, 1, () => foe.mood === "rest");
  expect(bare()).toBe(true);
  // One opening goes only so deep: then it shuts, and is up again sooner.
  expect(shot(90, true)).toBe(CRAB.most - 20);
  expect(bare()).toBe(false);
  const from = w.time;
  go(w, 2, () => foe.mood === "chase");
  expect(w.time - from).toBeLessThan(CRAB.snap.rests * 0.6);
  expect(bare()).toBe(false);
  foe.own.waits = 0;
  w.hero.z = foe.z - 6;
  go(w, 3, () => foe.mood === "lunge");
  expect(bare()).toBe(true);
});

it("alone and met from near by, it lives long enough to show what it can do", () => {
  const [short, lives]: [string[], string[]] = [[], []];
  for (const seed of [1, 2, 3, 4, 5, 6]) {
    const level = trialOf({ who: "crab" });
    const w = createWorld({ ...level, beats: level.beats.map((beat) => ({ ...beat, comes: beat.comes!.map((one) => ({ ...one, x: 0, z: 3 })) })) }, { seed });
    const pilot = createPilot(w, SKILLS.fair, seed);
    let [stood, attacks, was] = [0, 0, ""];
    while (w.won === null && !w.over && w.time < 60) {
      const [foe] = w.foes;
      if (!foe || foe.mood === "rise") Object.assign(w.hero, { x: 0, z: 0 });
      else {
        stood += 1 / 60;
        if (foe.mood === "lunge" && was !== "lunge") attacks++;
        was = foe.mood;
      }
      advance(w, steer(w, pilot));
      w.events.length = 0;
    }
    if (w.over || stood < 6 || stood > 25 || attacks < 2) short.push(`seed ${seed}: ${stood.toFixed(1)} s, ${attacks} attacks, ${w.hero.health} health left`);
    lives.push(`${stood.toFixed(1)} s, ${attacks} attacks, cost ${w.lostHealth}`);
  }
  expect(short, lives.join(" | ")).toEqual([]);
});

it("comes round to whoever hides from it beside the way", () => {
  const { w, foe } = facing(6, {}, [{ shape: "post", x: -8, z: 4, r: 0.6, low: 0, high: 3 }]);
  Object.assign(w.hero, { x: -8.7, z: 4.1 });
  Object.assign(foe, { x: 0, z: 3.5 });
  let [still, longest] = [0, 0];
  expect(sees(w, foe, w.hero)).toBe(false);
  go(w, 15, () => foe.mood === "windup", () => (longest = Math.max(longest, (still = sees(w, foe, w.hero) ? 0 : still + 1 / 60))));
  expect(foe.mood).toBe("windup");
  expect(longest).toBeLessThan(8);
});

it("rams from five metres on after 0.9 s of warning, faster than six metres a second, and catches him on its line", () => {
  for (const gap of [4.5, 7, 9.5]) {
    const { w, foe } = facing(gap);
    go(w, 1, () => foe.mood === "windup");
    expect([gap, foe.own.ram]).toEqual([gap, true]);
    const from = w.time;
    go(w, 2, () => foe.mood === "lunge");
    expect(w.time - from).toBeCloseTo(0.9, 1);
    let fast = 0;
    go(w, 2.5, () => foe.mood === "chase", () => (fast = Math.max(fast, foe.pace.ahead)));
    expect(fast).toBeGreaterThan(6);
    expect([gap, w.hero.health]).toEqual([gap, 100 - CRAB.ram.damage]);
  }
});

it("misses whoever steps off its line, runs for ten metres, and does not fall over where nothing is", () => {
  const { w, foe } = facing(7);
  go(w, 1, () => foe.mood === "windup");
  go(w, 2, () => foe.t > CRAB.ram.locks + 0.1);
  w.hero.x += 2;
  foe.z = 9;
  w.hero.z = 2;
  go(w, 1, () => foe.mood === "lunge");
  const from = foe.z;
  go(w, 3, () => foe.mood === "rest" && foe.t > 0.5);
  expect(w.hero.health).toBe(100);
  expect(foe.own.down).toBeNull();
  expect(from - foe.z).toBeGreaterThan(9.2);
  expect(from - foe.z).toBeLessThan(10.8);
});

const WALL: World["level"]["walls"] = [{ shape: "post", x: 0, z: -9, r: 0.9, low: 0, high: 3 }];
it("is thrown on its back by a wall, lies there for three seconds with its belly up, and takes double there", () => {
  const { w, foe } = facing(6, {}, WALL);
  go(w, 1, () => foe.mood === "windup");
  go(w, 2, () => foe.t > CRAB.ram.locks + 0.1);
  w.hero.x = 3;
  go(w, 3, () => foe.own.down !== null);
  expect(foe.own.down).not.toBeNull();
  go(w, 1);
  const from = w.time;
  const belly = crab.volumes!(foe, w).filter(({ weak }) => weak);
  expect(belly.length).toBe(3);
  for (const { y } of belly) expect(y).toBeGreaterThan(0.8);
  // Neither an angel nor an embrace sets it on its feet.
  for (const mood of ["held", "stagger"] as const) {
    moodOf(foe, mood);
    expect(crab.doing(foe, w).act).toBe("flip");
  }
  const was = foe.health;
  hit(w, foe, { points: 20, weak: true } as never, [0, 0, 1]);
  expect(foe.health).toBe(was - 20);
  go(w, 6, () => foe.own.down === null);
  expect(Math.abs(w.time - from + 1 - DOWN)).toBeLessThan(0.05);
  expect(DOWN - CRAB.flip.lands - CRAB.flip.rolls).toBeCloseTo(3, 5);
  go(w, 1);
  expect(foe.mood).not.toBe("stagger");
});

it("is thrown over as well when a level says that it has met something", () => {
  const { w, foe } = facing(8);
  go(w, 2.5, () => foe.mood === "lunge" && foe.t > 0.3);
  foe.own.met = true;
  go(w, 0.1);
  expect(foe.own.down).not.toBeNull();
});

it("is thrown over by a wall that breaks as it runs into it", () => {
  const { w, foe } = facing(8, {}, [{ shape: "box", x: 0, z: -9, hw: 3, hd: 0.5, low: 0, high: 3, id: "gate" }]);
  go(w, 2.5, () => foe.mood === "lunge");
  w.hero.x = 6;
  go(w, 2, () => foe.z < -6.6);
  expect(foe.own.down).toBeNull();
  w.off.add("gate");
  go(w, 0.1);
  expect(foe.own.down).not.toBeNull();
});

it("breaks the jammed gate of the bridge, and lies on its back behind it", () => {
  let [gate, lay] = [-1, false];
  playThrough(bridge as unknown as World["level"], {
    seed: 1, skill: SKILLS.good, part: PART.sunken, watch: (w) => {
      if (w.events.some((event) => event.kind === "own" && event.what === "gate-broken")) gate = w.time;
      if (gate >= 0 && w.time - gate < 0.3 && w.foes.some((foe) => foe.who === "crab" && (foe as Crab).own.down !== null)) lay = true;
    },
  });
  expect(gate).toBeGreaterThan(0);
  expect(lay).toBe(true);
}, 120_000);

it("turns more slowly than he can run round it, and walks sideways", () => {
  const { w, foe } = facing(7, { waits: 99 });
  let [aside, all, most] = [0, 0, 0];
  let last = foe.heading;
  go(w, 6, undefined, () => {
    if (foe.mood !== "chase" || foe.t < 0.5) return void (last = foe.heading);
    most = Math.max(most, Math.abs(turnTo(last, foe.heading)) * 60);
    last = foe.heading;
    foe.own.waits = 99;
    [aside, all] = [aside + Math.abs(foe.pace.left), all + Math.hypot(foe.pace.left, foe.pace.ahead)];
  });
  expect(most).toBeLessThan(4.8 / 3);
  expect(aside / all).toBeGreaterThan(0.7);
});

it("stands parked where a named wall has just gone, and falls out of the sky elsewhere", () => {
  const fallen = duel();
  expect(crab.doing(fallen.foe, fallen.w).act).toBe("rise");
  const { w, foe } = duel({ parked: true });
  expect(crab.doing(foe, w).act).toBe("wake");
  go(w, 3, () => foe.mood !== "rise");
  expect(foe.own.parked).toBe(false);
});

it("is felled by a fair player, and rams him before that", () => {
  const seen = new Set<string>();
  for (const seed of [1, 2, 3, 4, 5, 6]) {
    const { won, retries, seconds } = playThrough(trialOf({ who: "crab", count: 2 }), { skill: SKILLS.fair, seed, watch: (w) => { for (const foe of w.foes) if (foe.who === "crab") seen.add(crab.doing(foe, w).act); } });
    expect([seed, won, retries < 2]).toEqual([seed, true, true]);
    expect(seconds).toBeGreaterThan(7);
  }
  expect([...seen]).toEqual(expect.arrayContaining(["draw", "charge", "skid"]));
});

it("looks at him, wherever he goes", () => {
  const { w, foe } = facing(6, { waits: 99 });
  go(w, 5, undefined, () => (foe.own.waits = 99));
  expect(Math.abs(turnTo(foe.heading, headingTo(foe, w.hero)))).toBeLessThan(0.3);
});
