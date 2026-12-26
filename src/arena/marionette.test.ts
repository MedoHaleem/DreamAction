import { describe, expect, it } from "vitest";
import { lookOf, type Orders, STEP } from "./banisher";
import { advance, type Block, createBossFight, type Fight } from "./fight";
import { KINDS } from "./kinds";
import { FLOOR, POSTS } from "./place";
import { attack, bossOf, isAloft } from "./marionette";
import { type Attack, ATTACK_NAMES, ATTACKS, BOSS, handAt, SLUMP, slumpAt } from "./marionette-acts";
import { SPELLS } from "./cards";

const orders = (f: Fight, own: Partial<Orders> = {}): Orders => {
  const block = bossOf(f);
  const { yaw = block ? Math.atan2(block.x - f.hero.x, block.z - f.hero.z) : 0, pitch = 0 } = own;
  const [x, y, z] = lookOf(yaw, pitch);
  const eye = [f.hero.x - x * 3 - Math.cos(yaw) * 0.55, 1.6 - y * 3, f.hero.z - z * 3 + Math.sin(yaw) * 0.55] as const;
  return { ahead: 0, right: 0, yaw, pitch, eye, aim: false, fire: false, dodge: false, reload: false, ...own };
};
const run = (f: Fight, seconds: number, own: Partial<Orders> = {}): void => {
  for (let i = 0; i < Math.round(seconds / STEP); i++) advance(f, orders(f, own));
};
/** He stands `far` in front of it, and it is ready. */
const ready = (far: number): [Fight, Block] => {
  const f = createBossFight(3);
  const block = bossOf(f)!;
  run(f, KINDS.marionette.rise + 0.05);
  Object.assign(block, { x: 0, z: 0, heading: 0, mood: "chase", t: -99 });
  Object.assign(f.hero, { x: 0, z: far, health: 100 });
  f.events.length = 0;
  return [f, block];
};
const lost = (f: Fight): number => 100 - f.hero.health;
const heard = (f: Fight, what: string): number => f.events.filter((event) => event.kind === "boss" && event.what === what).length;
/** The whole of one attack; `move` says what he does at each second of it. */
const through = (name: Attack, far: number, move: (at: number) => Partial<Orders> = () => ({})): Fight => {
  const [f, block] = ready(far);
  attack(f, block, name);
  while (block.attack === name || f.boss!.lanes.length || f.boss!.snare) advance(f, orders(f, move(block.at ?? 9)));
  return f;
};

describe("the Marionette's six attacks", () => {
  it("are six, each with a warning of at least 0.7 s", () => {
    expect(ATTACK_NAMES).toHaveLength(6);
    for (const [name, far] of [["sweep", 3], ["drop", 6], ["hand", 6], ["strings", 6], ["snare", 7], ["whirl", 3]] as const) {
      const [f, block] = ready(far);
      attack(f, block, name);
      let at = 0;
      while (lost(f) === 0 && at < 4) [at] = [at + STEP, advance(f, orders(f))];
      expect(at, name).toBeGreaterThan(0.7);
      expect(lost(f), `${name} hits whoever stands still`).toBeGreaterThan(0);
    }
  });

  it("sweep: reaches him in front, not behind it nor further away, and a dodge goes through it", () => {
    expect(lost(through("sweep", 3.5))).toBe(ATTACKS.sweep.damage);
    expect(lost(through("sweep", 5.4))).toBe(0);
    expect(lost(through("sweep", 3.5, (at) => ({ dodge: at > 0.95 })))).toBe(0);
    const [f, block] = ready(-3);
    // It has turned away from him and no longer follows.
    Object.assign(block, { attack: "sweep", at: 0.75, mood: "windup" });
    run(f, 1);
    expect(lost(f)).toBe(0);
  });

  it("drop: is out of reach up there, follows him, and misses whoever leaves the ring in time", () => {
    const [f, block] = ready(6);
    attack(f, block, "drop");
    run(f, 1.2);
    expect(isAloft(block)).toBe(true);
    const { health } = block;
    run(f, 0.3, { fire: true, pitch: -0.2 });
    expect(block.health).toBe(health);
    expect(lost(through("drop", 6))).toBe(ATTACKS.drop.damage);
    expect(lost(through("drop", 6, (at) => ({ right: at > 1.5 && at < 2 ? 1 : 0, dodge: at > 1.7 })))).toBe(0);
  });

  it("hand: flies straight, waits and comes back, and a tall post stops it", () => {
    expect(handAt(0.5, 11)).toBeNull();
    expect(handAt(1.3, 11)).toBe(11);
    expect(lost(through("hand", 8))).toBeGreaterThanOrEqual(ATTACKS.hand.damage);
    expect(lost(through("hand", 8, (at) => ({ right: at > 0.76 && at < 1.2 ? 1 : 0 })))).toBe(0);
    const post = POSTS.find(({ h }) => h > 2)!;
    const [f, block] = ready(8);
    const out = Math.hypot(post.x, post.z);
    const [ux, uz] = [post.x / out, post.z / out];
    Object.assign(block, { x: post.x - ux * 4, z: post.z - uz * 4 });
    Object.assign(f.hero, { x: post.x + ux * 2, z: post.z + uz * 2 });
    attack(f, block, "hand");
    run(f, 2.5);
    expect(f.boss!.reach).toBeLessThan(4);
    expect(lost(f)).toBe(0);
  });

  it("strings: three rows fall where a line warned, and there is room between them", () => {
    const f = through("strings", 7);
    expect(heard(f, "lane")).toBe(3);
    expect(lost(f)).toBeGreaterThan(0);
    // He runs on past each of them, and then the other way.
    expect(lost(through("strings", 7, (at) => ({ ahead: at < 0.3 ? 0 : -1, right: at < 1.2 ? 0.4 : -1 })))).toBeLessThan(3 * ATTACKS.strings.damage);
  });

  it("snare: drags him in and locks his cards; a dodge tears it, and only the drag", () => {
    const [f, block] = ready(8);
    attack(f, block, "snare");
    while (f.hero.tangled === 0) advance(f, orders(f));
    run(f, 0.8);
    expect(Math.hypot(f.hero.x - block.x, f.hero.z - block.z)).toBeLessThan(5.5);
    run(f, STEP, { cast: "sight" });
    expect(f.sight).toBeNull();
    expect(f.events.some((event) => event.kind === "fizzle" && event.why === "bound")).toBe(true);
    f.hero.dodgeWait = 0;
    run(f, STEP, { dodge: true });
    expect(f.hero.tangled).toBe(0);
    expect(f.hero.bound).toBeGreaterThan(0);
    expect(heard(f, "free")).toBe(1);
    expect(lost(through("snare", 8, (at) => ({ dodge: at > 1.2, right: 1 })))).toBe(0);
  });

  it("whirl: comes after him, tires itself out, and winds itself around a post for longer", () => {
    const [f, one] = ready(3);
    // In the open: he runs in front of it, away from the posts.
    Object.assign(one, { z: -5 });
    f.hero.z = -2;
    attack(f, one, "whirl");
    while (one.attack) advance(f, orders(f));
    expect(lost(f)).toBeGreaterThan(0);
    expect(bossOf(f)).toMatchObject({ mood: "stagger", rests: BOSS.slack.whirl });
    const post = POSTS[0]!;
    const [g, block] = ready(5);
    const out = Math.hypot(post.x, post.z);
    Object.assign(block, { x: (post.x / out) * (out - 2.6), z: (post.z / out) * (out - 2.6) });
    Object.assign(g.hero, { x: (post.x / out) * (out + 3), z: (post.z / out) * (out + 3) });
    attack(g, block, "whirl");
    while (block.attack) advance(g, orders(g));
    expect(heard(g, "tangled")).toBe(1);
    expect(block.rests).toBe(BOSS.slack.post);
  });
});

describe("the fight with it", () => {
  it("shows all six within a minute and a half, never one twice running, and keeps everybody on the floor", () => {
    const f = createBossFight(5);
    const block = bossOf(f)!;
    block.health = KINDS.marionette.health * 0.6;
    const seen: Attack[] = [];
    for (let i = 0; i < 90 / STEP; i++) {
      f.hero.health = 100;
      const before = block.attack;
      run(f, STEP, { right: Math.sin(i / 200), ahead: Math.cos(i / 130), dodge: i % 90 === 0 });
      if (block.attack && block.attack !== before) seen.push(block.attack);
      expect(Math.hypot(block.x, block.z)).toBeLessThan(FLOOR);
      expect(Math.hypot(f.hero.x, f.hero.z)).toBeLessThan(FLOOR);
    }
    expect(new Set(seen).size).toBe(6);
    seen.forEach((name, i) => expect(name).not.toBe(seen[i - 1]));
    expect(f.blocks).toHaveLength(1);
  });

  it("has three parts, and hangs slack between them", () => {
    const [f, block] = ready(6);
    block.health = KINDS.marionette.health * 0.69;
    f.hero.health = 50;
    run(f, STEP);
    expect(f.boss!.phase).toBe(1);
    expect(block).toMatchObject({ mood: "stagger", rests: BOSS.slack.snap });
    expect(f.hero.health).toBe(50 + BOSS.heals);
    expect(slumpAt({ ...block, t: 2 })).toBe(2);
    expect(slumpAt({ ...block, t: BOSS.slack.snap })).toBe(SLUMP.seconds);
    run(f, BOSS.slack.snap + 0.1);
    expect(block.mood).not.toBe("stagger");
  });

  it("gives way to the angel, and to Embrace only while it hangs slack", () => {
    const [f, block] = ready(5);
    run(f, STEP, { cast: "embrace" });
    expect(f.embrace).toBeNull();
    run(f, STEP, { cast: "angel" });
    run(f, SPELLS.angel.lands + 0.05);
    expect(block.health).toBe(KINDS.marionette.health - SPELLS.angel.damage * BOSS.angel);
    expect(block.mood).toBe("stagger");
    f.hero.lucidity = 3;
    run(f, STEP, { cast: "embrace" });
    expect(f.embrace).not.toBeNull();
    const { health } = block;
    run(f, SPELLS.embrace.bursts + 0.05);
    expect(block.health).toBe(health - BOSS.embrace);
    expect(block.mood).toBe("stagger");
  });

  it("is won when its health is gone, a moment after it fell", () => {
    const [f, block] = ready(4);
    block.health = 1;
    f.hero.lucidity = 3;
    run(f, STEP, { cast: "angel" });
    run(f, 1.2);
    expect(f.won).not.toBeNull();
    expect(f.over).toBe(false);
    run(f, BOSS.ends);
    expect(f.over).toBe(true);
    expect(f.events.some(({ kind }) => kind === "won")).toBe(true);
    expect(f.events.some(({ kind }) => kind === "over")).toBe(false);
  });

  it("goes the same way for the same seed", () => {
    const play = (): string => {
      const f = createBossFight(9);
      run(f, 40, { right: 1 });
      return JSON.stringify([f.hero, f.blocks, f.boss]);
    };
    expect(play()).toBe(play());
  });
});
