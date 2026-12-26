import { describe, expect, it } from "vitest";
import { lookOf, type Orders, STEP } from "./banisher";
import { advance, type Block, createBossFight, createFight, type Fight } from "./fight";
import { type Kind, KINDS } from "./kinds";
import { POSTS } from "./place";
import { bossOf } from "./marionette";
import { BOSS } from "./marionette-acts";
import { SPELLS } from "./cards";
import { SWITCH, WEAPON_NAMES, WEAPONS } from "./weapons";

const orders = (f: Fight, own: Partial<Orders> = {}): Orders => {
  const { yaw = 0, pitch = 0.05 } = own;
  const [x, y, z] = lookOf(yaw, pitch);
  const eye = [f.hero.x - x * 3 - Math.cos(yaw) * 0.55, 1.6 - y * 3, f.hero.z - z * 3 + Math.sin(yaw) * 0.55] as const;
  return { ahead: 0, right: 0, yaw, pitch, eye, aim: false, fire: false, dodge: false, reload: false, ...own };
};
/** Turns so that something straight ahead of him lies under the crosshair, which looks past his right shoulder. */
const past = (far: number): Partial<Orders> => ({ yaw: Math.asin(0.55 / (far + 3)), pitch: 0.11 });
const run = (f: Fight, seconds: number, own: Partial<Orders> = {}): void => {
  for (let i = 0; i < Math.round(seconds / STEP); i++) advance(f, orders(f, own));
};
const quiet = (): Fight => ({ ...createFight(), nextRise: Infinity });
const place = (f: Fight, kind: Kind, z: number, own: Partial<Block> = {}): Block => {
  const block: Block = { id: f.ids++, x: 0, z, was: { x: 0, z }, heading: Math.PI, health: 999, mood: "rest", t: 0, kx: 0, kz: 0, side: 1, struck: false, kind, slams: false, rests: Infinity, way: 0, pace: { ahead: 0, left: 0 }, ...own };
  f.blocks.push(block);
  return block;
};
const armed = (weapon: (typeof WEAPON_NAMES)[number]): Fight => {
  const f = quiet();
  advance(f, orders(f, { weapon }));
  run(f, SWITCH + 0.02);
  return f;
};
const shots = (f: Fight): number => f.events.filter(({ kind }) => kind === "shot").length;

describe("changing weapons", () => {
  it("takes a moment in which he cannot shoot, and keeps the shots each one had", () => {
    const f = quiet();
    run(f, 0.5, { fire: true });
    const left = f.hero.shots;
    expect(left).toBeLessThan(6);
    advance(f, orders(f, { weapon: "crescent", fire: true }));
    expect(f.hero).toMatchObject({ weapon: "crescent", shots: 2 });
    const before = shots(f);
    run(f, SWITCH - 0.05, { fire: true });
    expect(shots(f)).toBe(before);
    run(f, 0.1, { fire: true });
    expect(shots(f)).toBe(before + 1);
    advance(f, orders(f, { weapon: "lamplighter" }));
    expect(f.hero.shots).toBe(left);
    advance(f, orders(f, { weapon: "crescent" }));
    expect(f.hero.shots).toBe(1);
  });

  it("breaks off loading, and does nothing for the one he already holds", () => {
    const f = quiet();
    run(f, 0.1, { fire: true });
    advance(f, orders(f, { reload: true }));
    advance(f, orders(f, { weapon: "lamplighter" }));
    expect(f.hero.reloading).toBeGreaterThan(0);
    advance(f, orders(f, { weapon: "telescope" }));
    expect(f.hero.reloading).toBe(0);
    advance(f, orders(f, { weapon: "lamplighter" }));
    expect(f.hero.shots).toBe(5);
    expect(f.events.filter(({ kind }) => kind === "switch")).toHaveLength(2);
  });

  it.each(WEAPON_NAMES)("the %s holds its shots and loads them again", (name) => {
    const f = armed(name);
    const { shots: most, every, reload } = WEAPONS[name];
    run(f, most * (every + STEP) + 0.05, { fire: true });
    expect(shots(f)).toBe(most);
    run(f, every + reload + 0.1, { reload: true });
    expect(f.hero.shots).toBe(most);
  });
});

describe("the Crescent", () => {
  const costs = (far: number): number => {
    const f = armed("crescent");
    const block = place(f, "block", far);
    advance(f, orders(f, { ...past(far), fire: true }));
    return 999 - block.health;
  };
  it("is strong up close and weak from afar", () => {
    expect(costs(1.8)).toBeGreaterThanOrEqual(KINDS.intruder.health);
    expect(costs(11)).toBeLessThan(12);
  });

  it("throws back and breaks an attack", () => {
    const f = armed("crescent");
    const block = place(f, "block", 2, { mood: "windup" });
    advance(f, orders(f, { ...past(2), fire: true }));
    expect(block.mood).toBe("stagger");
    run(f, 0.4);
    expect(block.z).toBeGreaterThan(2.4);
  });
});

describe("the Telescope", () => {
  it("goes through all in line, and through the Pursuer's iron, but not through stone", () => {
    const f = armed("telescope");
    const line = [place(f, "block", 4), place(f, "pursuer", 6.5), place(f, "block", 9)];
    advance(f, orders(f, { ...past(4), pitch: 0.09, yaw: 0.06, fire: true }));
    const lost = line.map(({ health }) => 999 - health);
    expect(lost.filter((points) => points >= WEAPONS.telescope.damage).length).toBeGreaterThanOrEqual(2);
    expect(lost[1]).toBeGreaterThanOrEqual(WEAPONS.telescope.damage);
  });

  it("loads the next one by itself", () => {
    const f = armed("telescope");
    run(f, 0.05, { fire: true });
    run(f, WEAPONS.telescope.every + WEAPONS.telescope.reload + 0.1);
    expect(f.hero.shots).toBe(1);
  });
});

describe("the Nightlight", () => {
  it("fires rapidly, fades at range, and stays deterministic when cloned", () => {
    const f = armed("nightlight");
    const close = place(f, "block", 4);
    run(f, 0.5, { ...past(4), fire: true });
    expect(shots(f)).toBeGreaterThanOrEqual(5);
    const closeLost = 999 - close.health;
    expect(closeLost).toBeGreaterThanOrEqual(WEAPONS.nightlight.damage * 4);

    // At 12 m (beyond fades[0]=7), per-hit damage is less than close damage.
    const g = armed("nightlight");
    const far = place(g, "pursuer", 12, { heading: 0 });
    advance(g, orders(g, { ...past(12), pitch: 0.04, fire: true }));
    const farLost = 999 - far.health;
    expect(farLost).toBeGreaterThan(0);
    expect(farLost).toBeLessThan(WEAPONS.nightlight.damage);

    // Deterministic spread across structuredClone.
    const a = armed("nightlight");
    place(a, "block", 5);
    const b = structuredClone(a);
    run(a, 1.5, { ...past(5), fire: true });
    run(b, 1.5, { ...past(5), fire: true });
    expect(b).toEqual(a);
  });
});

describe("the Favorite Toy", () => {
  it("deals direct hit + radial splash that staggers and pushes nearby nightmares", () => {
    const f = armed("toy");
    const target = place(f, "block", 5, { mood: "windup" });
    const near = place(f, "block", 5, { x: 1.0, mood: "windup" });
    const edge = place(f, "block", 5, { x: -2.4, mood: "windup" });
    const far = place(f, "block", 5, { x: 4.5, mood: "windup" });
    advance(f, orders(f, { ...past(5), fire: true }));

    const splash = f.events.find((e) => e.kind === "splash");
    expect(splash).toBeDefined();
    expect(splash).toMatchObject({ kind: "splash", radius: WEAPONS.toy.splash });

    // Direct hit deals exact weapon damage and breaks windup (breaks: 20 <= 22).
    expect(999 - target.health).toBe(WEAPONS.toy.damage);
    expect(target.mood).toBe("stagger");

    // Nearby targets take tapered splash (60% -> 20% of 22), stagger, and get pushed outward.
    const nearDmg = 999 - near.health;
    const edgeDmg = 999 - edge.health;
    expect(nearDmg).toBeGreaterThan(WEAPONS.toy.damage * 0.35);
    expect(nearDmg).toBeLessThanOrEqual(WEAPONS.toy.damage * 0.6);
    expect(edgeDmg).toBeGreaterThanOrEqual(WEAPONS.toy.damage * 0.19);
    expect(edgeDmg).toBeLessThan(nearDmg);
    expect(near.mood).toBe("stagger");
    expect(edge.mood).toBe("stagger");
    expect(near.kx).toBeGreaterThan(0);
    expect(edge.kx).toBeLessThan(0);

    // Outside splash radius is untouched.
    expect(far.health).toBe(999);
    expect(far.mood).toBe("windup");
  });

  it("splashes on floor hits, awards lucidity, and respects Marionette boss resistance", () => {
    const f = armed("toy");
    f.hero.lucidity = 0;
    const near = place(f, "intruder", 4, { x: 0.8, mood: "windup" });
    // Aim down at the floor right in front of the intruder.
    advance(f, orders(f, { yaw: 0.1, pitch: 0.45, fire: true }));
    expect(f.events.some((e) => e.kind === "splash")).toBe(true);
    expect(near.health).toBeLessThan(999);
    expect(near.mood).toBe("stagger");
    expect(f.hero.lucidity).toBeGreaterThan(0);

    // Boss takes splash damage with BOSS.stars lucidity, without being staggered.
    const bf = createBossFight(1);
    const boss = bossOf(bf)!;
    run(bf, KINDS.marionette.rise + 0.05);
    Object.assign(boss, { x: 1.0, z: 4, mood: "chase", t: 0, health: KINDS.marionette.health });
    Object.assign(bf.hero, { x: 0, z: 0, lucidity: 0 });
    advance(bf, orders(bf, { weapon: "toy" }));
    run(bf, SWITCH + 0.02);
    bf.events.length = 0;
    const hpBefore = boss.health;
    advance(bf, orders(bf, { yaw: 0, pitch: 0.42, fire: true }));
    expect(bf.events.some((e) => e.kind === "splash")).toBe(true);
    const bossDmg = hpBefore - boss.health;
    expect(bossDmg).toBeGreaterThan(0);
    expect(boss.mood).not.toBe("stagger");
    expect(bf.hero.lucidity).toBeCloseTo(bossDmg * SPELLS.gain.body * BOSS.stars, 5);
  });
});

describe("the Mirror", () => {
  it("ricochets up to 2 times to nearest in-sight nightmares at 0.7x damage and records bounces", () => {
    const f = armed("mirror");
    f.hero.lucidity = 0;
    const a = place(f, "block", 4, { x: 0 });
    const b = place(f, "block", 4, { x: -2.2 });
    const c = place(f, "block", 4, { x: -4.4 });
    const d = place(f, "block", 4, { x: -6.6 }); // 3rd hop beyond bounces: 2
    advance(f, orders(f, { ...past(4), fire: true }));

    const shot = f.events.find((e) => e.kind === "shot");
    expect(shot && shot.kind === "shot" && shot.bounces).toHaveLength(2);
    if (shot && shot.kind === "shot" && shot.bounces) {
      expect(shot.bounces[0]).toMatchObject({ hit: "block", id: b.id });
      expect(shot.bounces[1]).toMatchObject({ hit: "block", id: c.id });
    }
    const dmgA = 999 - a.health;
    const dmgB = 999 - b.health;
    const dmgC = 999 - c.health;
    expect(dmgA).toBe(WEAPONS.mirror.damage);
    expect(dmgB).toBeCloseTo(dmgA * 0.7, 5);
    expect(dmgC).toBeCloseTo(dmgA * 0.49, 5);
    expect(d.health).toBe(999);
    // Awards Lucidity for primary + bounced hits.
    expect(f.hero.lucidity).toBeCloseTo((dmgA + dmgB + dmgC) * SPELLS.gain.body, 5);
  });

  it("bypasses Pursuer front armor on bounce and skips blocked/distant/rising/held targets", () => {
    const f = armed("mirror");
    const a = place(f, "block", 5, { x: 0 });
    // Pursuer facing straight toward hero/a (heading: Math.PI -> front armor faces -z/hero).
    const pursuer = place(f, "pursuer", 5, { x: 2.2, heading: Math.PI });
    // Rising and held targets right next to a must be ignored.
    const rising = place(f, "block", 5, { x: 1.0, mood: "rise" });
    const held = place(f, "block", 5, { x: -1.0, mood: "held" });
    // Out-of-range target (> 6.5 m from pursuer and a).
    const far = place(f, "block", 5, { x: 10 });
    advance(f, orders(f, { ...past(5), fire: true }));

    expect(999 - a.health).toBe(WEAPONS.mirror.damage);
    // Bounce deals full 0.7x damage, NOT multiplied by PURSUER.front (0.4).
    expect(999 - pursuer.health).toBeCloseTo(WEAPONS.mirror.damage * 0.7, 5);
    expect(rising.health).toBe(999);
    expect(held.health).toBe(999);
    expect(far.health).toBe(999);

    // Does not bounce through a tall post.
    const post = POSTS.find(({ h }) => h > 2)!;
    const out = Math.hypot(post.x, post.z);
    const [ux, uz] = [post.x / out, post.z / out];
    const g = armed("mirror");
    Object.assign(g.hero, { x: post.x - ux * 5, z: post.z - uz * 5 });
    const yaw = Math.atan2(ux, uz);
    const front = place(g, "block", post.z - uz * 1.4, { x: post.x - ux * 1.4 });
    const behind = place(g, "block", post.z + uz * 1.4, { x: post.x + ux * 1.4 });
    advance(g, orders(g, { yaw: yaw + Math.asin(0.55 / (3.6 + 3)), pitch: 0.11, fire: true }));
    expect(999 - front.health).toBeGreaterThan(0);
    expect(behind.health).toBe(999);
  });
});
