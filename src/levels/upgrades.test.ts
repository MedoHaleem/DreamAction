import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, test } from "vitest";
import { paceOf, slowOf, SPELLS, UPGRADED_SPELLS } from "../arena/cards";
import { rollUpgradeChoices, UPGRADE_IDS, type UpgradeId, UPGRADES, WEAPON_UPGRADE_TUNE } from "../arena/upgrades";
import { SWITCH, WEAPON_NAMES, WEAPONS, weaponStats } from "../arena/weapons";
import { BOSS_HUG } from "./cards";
import { weakOf } from "./hits";
import { LEVELS } from "./index";
import { playThrough, SKILLS } from "./pilot";
import { advance, bring, chooseUpgrade, createWorld, grantUpgrade } from "./play";
import { type Level, type Orders, STAND, STEP, type World } from "./world";

const plain = (more: Partial<Level> = {}): Level => ({
  name: "train",
  title: "",
  about: "",
  parts: [
    { name: "a", at: 0, line: "" },
    { name: "b", at: 20, line: "" },
    { name: "c", at: 40, line: "" },
  ],
  path: [
    { x: 0, y: 0, z: 0 },
    { x: 0, y: 0, z: 60 },
  ],
  floors: [{ shape: "box", x: 0, z: 30, hw: 20, hd: 35, y: 0 }],
  walls: [],
  beats: [{ id: "end", part: 2, at: 59, idea: "", until: "now" }],
  ...more,
});

const press = (more: Partial<Orders>): Orders => ({ ...STAND, eye: [0, 1.6, -3], ...more });
const aimWeak = (w: World, foe: World["foes"][number]): Partial<Orders> => {
  const [wx, wy, wz] = weakOf(w, foe);
  const eye: [number, number, number] = [w.hero.x, w.hero.y + 1.6, w.hero.z - 3];
  const dx = wx - eye[0];
  const dy = wy - eye[1];
  const dz = wz - eye[2];
  return { yaw: Math.atan2(dx, dz), pitch: Math.atan2(-dy, Math.hypot(dx, dz)), eye };
};
const run = (w: World, orders: Partial<Orders>, seconds: number): void => {
  for (let i = 0; i < Math.round(seconds / STEP); i++) advance(w, press(orders));
};
const arm = (w: World, weapon: (typeof WEAPON_NAMES)[number]): void => {
  if (w.hero.weapon !== weapon) {
    advance(w, press({ weapon }));
    run(w, {}, SWITCH + 0.05);
  }
};

describe("upgrade definitions and rolling", () => {
  test("defines all 24 upgrades (6 weapons + 18 cards) with existing art files", () => {
    expect(UPGRADE_IDS).toHaveLength(24);
    expect(new Set(UPGRADE_IDS).size).toBe(24);
    const weapons = UPGRADE_IDS.filter((id) => UPGRADES[id].kind === "weapon");
    const spells = UPGRADE_IDS.filter((id) => UPGRADES[id].kind === "spell");
    expect(weapons).toHaveLength(6);
    expect(spells).toHaveLength(18);
    for (const id of UPGRADE_IDS) {
      const def = UPGRADES[id];
      expect(def.id).toBe(id);
      expect(def.target).toBe(id);
      expect(def.name.length).toBeGreaterThan(2);
      expect(def.detail.length).toBeGreaterThan(10);
      expect(def.accent).toMatch(/^#[0-9a-f]{6}$/i);
      const diskPath = resolve("scripts", def.art);
      expect(existsSync(diskPath), `missing art file for ${id}: ${diskPath}`).toBe(true);
    }
  });

  test("rollUpgradeChoices returns distinct un-owned upgrades biased to mix weapons and spells", () => {
    let s = 42;
    const rng = () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
    const owned = new Set<UpgradeId>();
    for (let trial = 0; trial < 20; trial++) {
      const choices = rollUpgradeChoices(owned, rng, 3);
      expect(choices).toHaveLength(3);
      expect(new Set(choices).size).toBe(3);
      expect(choices.some((id) => UPGRADES[id].kind === "weapon")).toBe(true);
      expect(choices.some((id) => UPGRADES[id].kind === "spell")).toBe(true);
    }
    // Excludes owned and shrinks cleanly when fewer than 3 remain.
    const almostAll = new Set<UpgradeId>(UPGRADE_IDS.slice(0, 10));
    const rem = rollUpgradeChoices(almostAll, rng, 3);
    expect(rem).toHaveLength(2);
    expect(rem.every((id) => !almostAll.has(id))).toBe(true);
    expect(rollUpgradeChoices(new Set(UPGRADE_IDS), rng, 3)).toEqual([]);
  });
});

describe("section transition 3-card picker and retry preservation", () => {
  test("advancing to a new part pauses combat, offers 3 choices, and chooseUpgrade resumes", () => {
    const w = createWorld(plain());
    run(w, { ahead: 1 }, 5);
    expect(w.part).toBe(1);
    expect(w.pendingChoices).not.toBeNull();
    expect(w.pendingChoices).toHaveLength(3);
    const offer = w.events.find((e) => e.kind === "upgrade-offer");
    expect(offer && offer.kind === "upgrade-offer" && offer.part).toBe(1);

    // Combat & timers pause while pendingChoices is open.
    const pausedTime = w.time;
    const pausedZ = w.hero.z;
    const foe = bring(w, { who: "intruder", x: 0, z: w.hero.z + 5 }, "end");
    foe.mood = "chase";
    const foeZ = foe.z;
    run(w, { ahead: 1, fire: true }, 1);
    expect(w.time).toBe(pausedTime);
    expect(w.hero.z).toBe(pausedZ);
    expect(foe.z).toBe(foeZ);

    // Invalid choices are rejected.
    const notOffered = UPGRADE_IDS.find((id) => !w.pendingChoices!.includes(id))!;
    expect(chooseUpgrade(w, notOffered)).toBe(false);
    expect(w.pendingChoices).not.toBeNull();

    // Choosing a valid card applies it, clears pendingChoices, emits event, and resumes play.
    const picked = w.pendingChoices![0]!;
    expect(chooseUpgrade(w, picked)).toBe(true);
    expect(w.pendingChoices).toBeNull();
    expect(w.upgrades.has(picked)).toBe(true);
    expect(w.events.some((e) => e.kind === "upgrade-chosen" && e.id === picked)).toBe(true);

    advance(w, press({ ahead: 1 }));
    expect(w.time).toBeGreaterThan(pausedTime);
  });

  test("createWorld lays the cards out again that a closed page left on the table", () => {
    const w = createWorld(plain(), { part: 1, upgrades: ["lamplighter"], choices: ["sight", "toy"] });
    run(w, { ahead: 1 }, 1);
    expect([w.time, w.pendingChoices]).toEqual([0, ["sight", "toy"]]);
    expect(chooseUpgrade(w, "toy")).toBe(true);
    run(w, { ahead: 1 }, 1);
    expect(w.time).toBeGreaterThan(0);
    expect([...w.upgrades]).toEqual(["lamplighter", "toy"]);
    expect(createWorld(plain(), { part: 1, choices: [] }).pendingChoices).toBeNull();
  });

  test("createWorld accepts upgrades for part retries and grantUpgrade refills held weapon mag", () => {
    const w = createWorld(plain(), { part: 1, upgrades: ["lamplighter", "sight"] });
    expect(w.upgrades.has("lamplighter")).toBe(true);
    expect(w.upgrades.has("sight")).toBe(true);
    expect(w.hero.shots).toBe(12);
    expect(w.hero.rounds.lamplighter).toBe(12);

    const w2 = createWorld(plain());
    w2.hero.shots = 2;
    expect(grantUpgrade(w2, "lamplighter")).toBe(true);
    expect(w2.hero.shots).toBe(12);
    expect(w2.hero.rounds.lamplighter).toBe(12);
    expect(grantUpgrade(w2, "lamplighter")).toBe(false);
  });

  test("pilot plays through a full level selecting upgrades at every section transition", () => {
    const offered: number[] = [];
    const chosen: UpgradeId[] = [];
    const report = playThrough(LEVELS.train, {
      skill: SKILLS.good,
      seed: 1,
      upgrades: true,
      watch: (w) => {
        for (const e of w.events) {
          if (e.kind === "upgrade-offer") offered.push(e.part);
          if (e.kind === "upgrade-chosen") chosen.push(e.id);
        }
      },
    });
    expect(report.stuck).toBeNull();
    expect(report.won).toBe(true);
    // Every part after the first offers one, except those that are `plain`.
    const offers = LEVELS.train.parts.flatMap((part, i) => (i > 0 && !part.plain ? [i] : []));
    expect(offers.length).toBeGreaterThanOrEqual(5);
    expect(offered).toEqual(offers);
    expect(chosen).toHaveLength(offers.length);
    expect(new Set(chosen).size).toBe(offers.length);
  });
});

describe("all 6 upgraded weapons", () => {
  test("1. Twin Lamplighters: 12 mag, rapid 0.13s fire, alternating hands, weakspot lantern-flare splash", () => {
    const w = createWorld(plain(), { upgrades: ["lamplighter"] });
    expect(w.hero.shots).toBe(12);
    expect(weaponStats("lamplighter", true).every).toBe(0.13);
    expect(weaponStats("lamplighter", true).reload).toBe(1.25);

    const f1 = bring(w, { who: "intruder", x: 0, z: 5, heading: Math.PI }, "end");
    const f2 = bring(w, { who: "intruder", x: 1.0, z: 5, heading: Math.PI }, "end");
    f1.mood = "rest";
    f2.mood = "rest";
    f1.rests = Infinity;
    f2.rests = Infinity;

    w.events.length = 0;
    advance(w, press({ ...aimWeak(w, f1), fire: true }));
    expect(w.hero.cool).toBeCloseTo(0.13, 5);
    const shot1 = w.events.find((e) => e.kind === "shot");
    expect(shot1 && shot1.kind === "shot" && shot1.hand).toBe("right");
    expect(shot1 && shot1.kind === "shot" && shot1.hit).toBe("weak");
    expect(w.events.some((e) => e.kind === "splash" && e.radius === WEAPON_UPGRADE_TUNE.lamplighter.flareRadius)).toBe(true);
    expect(f2.health).toBeLessThan(40);

    // Wait 0.14s and fire second shot -> left hand!
    run(w, {}, 0.14);
    w.events.length = 0;
    advance(w, press({ ...aimWeak(w, f1), fire: true }));
    const shot2 = w.events.find((e) => e.kind === "shot");
    expect(shot2 && shot2.kind === "shot" && shot2.hand).toBe("left");
  });

  test("2. Eclipse Barrels (Crescent): 4 mag, 14 grains, +25% dmg, close-range piercing wave", () => {
    const w = createWorld(plain(), { upgrades: ["crescent"] });
    arm(w, "crescent");
    expect(w.hero.shots).toBe(4);
    const stats = weaponStats("crescent", true);
    expect(stats.grains).toBe(14);
    expect(stats.damage).toBeCloseTo(WEAPONS.crescent.damage * 1.25, 5);

    const front = bring(w, { who: "pursuer", x: 0, z: 3.0, heading: Math.PI }, "end");
    const behind = bring(w, { who: "pursuer", x: 0, z: 5.2, heading: Math.PI }, "end");
    front.mood = "rest";
    behind.mood = "rest";
    const hpBehind = behind.health;
    advance(w, press({ yaw: 0, pitch: 0.08, fire: true }));
    // Close-range piercing hits the foe standing directly behind the front foe!
    expect(front.health).toBeLessThan(200);
    expect(behind.health).toBeLessThan(hpBehind);
  });

  test("3. Astral Rail-Lance (Telescope): 65 dmg, 2.4x weak, faster reload, constellation resonance", () => {
    const w = createWorld(plain(), { upgrades: ["telescope"] });
    arm(w, "telescope");
    const stats = weaponStats("telescope", true);
    expect(stats.damage).toBe(65);
    expect(stats.weak).toBe(2.4);
    expect(stats.reload).toBe(1.05);

    const a = bring(w, { who: "pursuer", x: 0, z: 5, heading: Math.PI }, "end");
    const b = bring(w, { who: "pursuer", x: 0, z: 8, heading: Math.PI }, "end");
    const nearby = bring(w, { who: "intruder", x: 3.5, z: 5, heading: Math.PI }, "end");
    a.mood = "rest";
    b.mood = "rest";
    nearby.mood = "windup";
    w.events.length = 0;

    advance(w, press({ yaw: 0, pitch: 0.08, fire: true }));
    const shot = w.events.find((e) => e.kind === "shot");
    expect(shot && shot.kind === "shot" && (shot.resonance?.length ?? 0)).toBeGreaterThanOrEqual(2);
    // Nearby foe not on the line still took 22 resonance damage + stagger!
    expect(nearby.health).toBe(40 - WEAPON_UPGRADE_TUNE.telescope.resonanceDamage);
    expect(nearby.mood).toBe("stagger");
    // Pierced foes also took primary + resonance damage.
    expect(200 - a.health).toBeGreaterThanOrEqual(65 + 22);
  });

  test("4. Meteor Shower (Nightlight): 36 mag, 0.075s fire, every 4th shot launches 3-star meteor volley", () => {
    const w = createWorld(plain(), { upgrades: ["nightlight"] });
    arm(w, "nightlight");
    expect(w.hero.shots).toBe(36);
    expect(weaponStats("nightlight", true).every).toBe(0.075);
    expect(weaponStats("nightlight", true).forgive).toBe(0.22);

    const grainCounts: number[] = [];
    for (let s = 0; s < 4; s++) {
      w.events.length = 0;
      advance(w, press({ yaw: 0, pitch: 0.05, fire: true }));
      const shot = w.events.find((e) => e.kind === "shot");
      expect(shot && shot.kind === "shot").toBe(true);
      if (shot && shot.kind === "shot") grainCounts.push(1 + shot.more.length);
      run(w, {}, 0.08);
    }
    expect(grainCounts).toEqual([1, 1, 1, 3]);
  });

  test("5. Clockwork Supernova (Favorite Toy): 4.4m splash, 30 dmg, spawns 3 bouncing clusters that detonate after 0.35s", () => {
    const w = createWorld(plain(), { upgrades: ["toy"] });
    arm(w, "toy");
    const target = bring(w, { who: "pursuer", x: 0, z: 5, heading: Math.PI }, "end");
    const edge = bring(w, { who: "intruder", x: 3.8, z: 5, heading: Math.PI }, "end");
    target.mood = "rest";
    edge.mood = "rest";
    w.events.length = 0;

    advance(w, press({ yaw: 0, pitch: 0.08, fire: true }));
    expect(w.events.some((e) => e.kind === "splash" && e.radius === 4.4)).toBe(true);
    expect(edge.health).toBeLessThan(40); // Hit by wider 4.4m splash!
    expect(w.clusters).toHaveLength(3);

    w.events.length = 0;
    run(w, {}, 0.4);
    expect(w.clusters).toHaveLength(0);
    expect(w.events.filter((e) => e.kind === "cluster")).toHaveLength(3);
    expect(w.events.filter((e) => e.kind === "splash" && e.radius === 2.2)).toHaveLength(3);
  });

  test("6. Kaleidoscope Sovereign (Mirror): up to 5 bounces at 8.5m, 0.82 decay, forks on first bounce", () => {
    const w = createWorld(plain(), { upgrades: ["mirror"] });
    arm(w, "mirror");
    const f0 = bring(w, { who: "intruder", x: 0, z: 5, heading: Math.PI }, "end");
    const f1 = bring(w, { who: "pursuer", x: 3, z: 5, heading: Math.PI }, "end");
    const f2 = bring(w, { who: "pursuer", x: -3.5, z: 5, heading: Math.PI }, "end");
    const f3 = bring(w, { who: "pursuer", x: 7, z: 5, heading: Math.PI }, "end");
    const f4 = bring(w, { who: "pursuer", x: 7, z: 12, heading: Math.PI }, "end");
    const f5 = bring(w, { who: "pursuer", x: 0, z: 12, heading: Math.PI }, "end");
    const f6 = bring(w, { who: "pursuer", x: -7, z: 12, heading: Math.PI }, "end");
    for (const f of [f0, f1, f2, f3, f4, f5, f6]) {
      f.mood = "rest";
      f.rests = Infinity;
    }
    w.events.length = 0;

    advance(w, press({ yaw: 0, pitch: 0.08, fire: true }));
    const shot = w.events.find((e) => e.kind === "shot");
    expect(shot && shot.kind === "shot").toBe(true);
    if (shot && shot.kind === "shot") {
      // 5 chain bounces + 1 fork on the first bounce = 6 total bounce arcs!
      expect(shot.bounces?.length).toBe(6);
      // Both f1 and f2 are hit directly from primary (forked!).
      const fromPrimary = shot.bounces!.filter((b) => b.from[0] === shot.bounces![0]!.from[0] && b.from[2] === shot.bounces![0]!.from[2]);
      expect(fromPrimary.length).toBe(2);
    }
    // Verify 0.82 retention on first bounce.
    const dmg0 = 40 - f0.health;
    const dmg1 = 200 - f1.health;
    expect(dmg1).toBeCloseTo(dmg0 * 0.82, 2);
  });
});

describe("all 6 upgraded abilities", () => {
  test("7. All-Seeing Zenith (Lucid Sight): 9s duration, 0.14 pace, +35% weakspot dmg, 1.4x faster reload", () => {
    const base = createWorld(plain());
    const up = createWorld(plain(), { upgrades: ["sight"] });
    base.hero.lucidity = 3;
    up.hero.lucidity = 3;

    advance(base, press({ cast: "sight" }));
    advance(up, press({ cast: "sight" }));
    run(base, {}, 0.5);
    run(up, {}, 0.5);
    expect(paceOf(base)).toBeCloseTo(0.22, 2);
    expect(paceOf(up)).toBeCloseTo(0.14, 2);

    // At 6s, base Sight has ended while upgraded Sight is still active!
    run(base, {}, 5.5);
    run(up, {}, 5.5);
    expect(base.sight).toBeNull();
    expect(up.sight).not.toBeNull();
    expect(paceOf(up)).toBeCloseTo(0.14, 2);

    // Weakspot shot deals +35% damage during upgraded Sight.
    const f = bring(up, { who: "intruder", x: 0, z: 5, heading: Math.PI }, "end");
    f.mood = "rest";
    f.rests = Infinity;
    advance(up, press({ ...aimWeak(up, f), fire: true }));
    expect(40 - f.health).toBeCloseTo(WEAPONS.lamplighter.damage * WEAPONS.lamplighter.weak * 1.35, 3);

    // Reload runs 1.4x faster during upgraded Sight.
    advance(up, press({ reload: true }));
    const fullReload = WEAPONS.lamplighter.reload;
    run(up, {}, fullReload / 1.4 + 0.05);
    expect(up.hero.reloading).toBe(0);
    expect(up.hero.shots).toBe(WEAPONS.lamplighter.shots);

    // Ends at 9s.
    run(up, {}, 3.2);
    expect(up.sight).toBeNull();
    expect(up.events.some((e) => e.kind === "sight-ends")).toBe(true);
  });

  test("8. Seraph of the Tempest (Guardian Angel): 6.5m 80-dmg slam + chain lightning hitting up to 6 foes OUTSIDE slam radius", () => {
    const w = createWorld(plain(), { upgrades: ["angel"] });
    w.hero.lucidity = 3;
    // Place 1 foe inside slam crater (z=8) and 6 foes outside slam radius (>6.5m from z=8).
    const inside = bring(w, { who: "pursuer", x: 0, z: 8, heading: Math.PI }, "end");
    const outs = [
      bring(w, { who: "intruder", x: 0, z: 16, heading: Math.PI }, "end"),
      bring(w, { who: "intruder", x: 4, z: 18, heading: Math.PI }, "end"),
      bring(w, { who: "intruder", x: 8, z: 19, heading: Math.PI }, "end"),
      bring(w, { who: "intruder", x: 11, z: 22, heading: Math.PI }, "end"),
      bring(w, { who: "intruder", x: 14, z: 25, heading: Math.PI }, "end"),
      bring(w, { who: "intruder", x: 17, z: 28, heading: Math.PI }, "end"),
    ];
    for (const f of [inside, ...outs]) {
      f.mood = "rest";
      f.rests = Infinity;
    }
    // Add an enemy bolt near the first arc to verify lightning clears bolts.
    w.bolts.push({
      id: w.ids++, kind: "ember", by: outs[0]!.id, x: 0, y: 1, z: 12, was: { x: 0, y: 1, z: 12 },
      vx: 0, vy: 0, vz: 0, r: 0.25, damage: 10, t: 0, lasts: 10, weight: 0, homes: 0, health: null, leaves: null, ghost: false, push: 0,
    });

    advance(w, press({ yaw: 0, pitch: 0.25, cast: "angel" }));
    expect(w.angel).not.toBeNull();
    run(w, {}, SPELLS.angel.lands + 0.05);

    expect(inside.health).toBe(200 - UPGRADED_SPELLS.angel.damage);
    expect(w.angel?.chains).toHaveLength(6);
    const chainEvent = w.events.find((e) => e.kind === "angel-chain");
    expect(chainEvent && chainEvent.kind === "angel-chain" && chainEvent.chains).toHaveLength(6);
    // Every outside foe took 38 dmg (intruders 40 -> 2 HP) and was staggered!
    for (const f of outs) {
      expect(f.health).toBe(40 - UPGRADED_SPELLS.angel.chainDamage);
      expect(f.mood).toBe("stagger");
    }
    expect(w.bolts).toHaveLength(0);
  });

  test("9. Astral Chorus (Embrace): heals 30, grabs 2nd nearby non-boss foe, 6m astral nova on burst, +60 boss dmg", () => {
    const w = createWorld(plain(), { upgrades: ["embrace"] });
    w.hero.lucidity = 3;
    w.hero.health = 50;
    const primary = bring(w, { who: "pursuer", x: 0, z: 5, heading: Math.PI }, "end");
    const secondary = bring(w, { who: "intruder", x: 2.5, z: 5.5, heading: Math.PI }, "end");
    const bystander = bring(w, { who: "pursuer", x: -4.5, z: 5, heading: Math.PI }, "end");
    primary.mood = "rest";
    secondary.mood = "rest";
    bystander.mood = "windup";

    advance(w, press({ yaw: 0, pitch: 0.05, cast: "embrace" }));
    expect(w.embrace?.extraId).toBe(secondary.id);
    expect(w.embrace?.extra?.who).toBe("intruder");
    expect(primary.mood).toBe("held");
    expect(secondary.mood).toBe("held");

    run(w, {}, SPELLS.embrace.bursts + 0.05);
    expect(w.foes.includes(primary)).toBe(false);
    expect(w.foes.includes(secondary)).toBe(false);
    expect(w.hero.health).toBe(80); // 50 + 30 HP
    expect(bystander.health).toBe(200 - UPGRADED_SPELLS.embrace.novaDamage);
    expect(bystander.mood).toBe("stagger");

    // Staggered boss takes BOSS_HUG + 60 = 180 damage.
    const bw = createWorld(plain(), { upgrades: ["embrace"] });
    bw.hero.lucidity = 3;
    const boss = bring(bw, { who: "marionette", x: 0, z: 5, heading: Math.PI }, "end");
    boss.mood = "stagger";
    boss.health = 1000;
    advance(bw, press({ yaw: 0, pitch: 0.05, cast: "embrace" }));
    run(bw, {}, SPELLS.embrace.bursts + 0.05);
    expect(boss.health).toBe(1000 - (BOSS_HUG + UPGRADED_SPELLS.embrace.bossBonus));
  });

  test("10. Sovereign Bastion (Stand Tall): 9.5m 32-dmg double shockwave + 4s golden sanctuary ring blocking bolts & speeding fire", () => {
    const w = createWorld(plain(), { upgrades: ["stand"] });
    w.hero.lucidity = 3;
    const farFoe = bring(w, { who: "pursuer", x: 0, z: 8.5, heading: Math.PI }, "end");
    farFoe.mood = "rest";

    advance(w, press({ cast: "stand" }));
    expect(farFoe.health).toBe(200 - UPGRADED_SPELLS.stand.damage);
    expect(w.sanctuary).not.toBeNull();
    expect(w.sanctuary?.radius).toBe(5);
    expect(w.sanctuary?.lasts).toBe(4);

    // Firing inside sanctuary uses 0.65x cooldown (aim away from farFoe).
    advance(w, press({ yaw: Math.PI, fire: true }));
    expect(w.hero.cool).toBeCloseTo(WEAPONS.lamplighter.every * 0.65, 4);

    // Enemy bolt inside sanctuary is destroyed.
    w.bolts.push({
      id: w.ids++, kind: "ember", by: farFoe.id, x: 1, y: 1, z: 1, was: { x: 1, y: 1, z: 1 },
      vx: 0, vy: 0, vz: 0, r: 0.25, damage: 10, t: 0, lasts: 5, weight: 0, homes: 0, health: null, leaves: null, ghost: false, push: 0,
    });
    // Wait for second shockwave (~0.28s).
    run(w, {}, 0.35);
    expect(w.bolts).toHaveLength(0);
    expect(w.events.some((e) => e.kind === "stand-wave")).toBe(true);
    expect(farFoe.health).toBe(200 - UPGRADED_SPELLS.stand.damage - UPGRADED_SPELLS.stand.secondDamage);

    // Sanctuary expires after 4s.
    run(w, {}, 4.0);
    expect(w.sanctuary).toBeNull();
  });

  test("11. Starlit Cocoon (Weighted Blanket): 9s, +25 HP, 5.5m 0.32 slow, 0.35 armor, 1.6x reload, starlight pulse every 1.5s", () => {
    const w = createWorld(plain(), { upgrades: ["blanket"] });
    w.hero.lucidity = 3;
    w.hero.health = 50;
    const foe = bring(w, { who: "pursuer", x: 0, z: 5, heading: Math.PI }, "end");
    foe.mood = "rest";

    advance(w, press({ cast: "blanket" }));
    expect(w.hero.health).toBe(75); // +25 HP
    expect(slowOf(w, { x: 0, z: 5 })).toBe(0.32);

    // Pulses every 1.5s dealing 12 dmg + push.
    run(w, {}, 1.55);
    expect(w.events.some((e) => e.kind === "blanket-pulse" && e.radius === 5.5)).toBe(true);
    expect(w.blanket?.pulseAt).toBeGreaterThan(1.4);
    expect(foe.health).toBe(200 - UPGRADED_SPELLS.blanket.pulseDamage);

    // Still active past 6s, ends at 9s.
    run(w, {}, 5.0);
    expect(w.blanket).not.toBeNull();
    run(w, {}, 2.6);
    expect(w.blanket).toBeNull();
    expect(w.events.some((e) => e.kind === "blanket-ends")).toBe(true);
  });

  test("12. Event Horizon (Collapse): 8.5m radius, stronger pull/dps/burst, 0.35s supernova aftershock, 1.0 Star refund on 2+ kills or boss hit", () => {
    const w = createWorld(plain(), { upgrades: ["collapse"] });
    w.hero.lucidity = 3;
    const f1 = bring(w, { who: "pursuer", x: 0, z: 8, heading: Math.PI }, "end");
    const f2 = bring(w, { who: "intruder", x: 7.5, z: 8, heading: Math.PI }, "end");
    f1.mood = "rest";
    f2.mood = "rest";

    advance(w, press({ yaw: 0, pitch: 0.25, cast: "collapse" }));
    expect(w.hero.lucidity).toBe(0);
    run(w, {}, SPELLS.collapse.pulls + 0.05);
    // Primary burst fired, f2 was pulled in from 7.5m (within 8.5m upgraded radius) and killed.
    const burstsAfterPrimary = w.events.filter((e) => e.kind === "collapse-burst").length;
    expect(burstsAfterPrimary).toBe(1);
    expect(w.foes.includes(f2)).toBe(false);
    const hpAfterPrimary = f1.health;

    // 0.35s later: second supernova shockwave!
    run(w, {}, 0.4);
    expect(w.events.filter((e) => e.kind === "collapse-burst").length).toBe(2);
    expect(f1.health).toBeLessThan(hpAfterPrimary);

    // Boss hit refunds 1.0 full Star even with 0 kills!
    const bw = createWorld(plain(), { upgrades: ["collapse"] });
    bw.hero.lucidity = 3;
    const boss = bring(bw, { who: "marionette", x: 0, z: 8, heading: Math.PI }, "end");
    boss.mood = "rest";
    advance(bw, press({ yaw: 0, pitch: 0.25, cast: "collapse" }));
    run(bw, {}, SPELLS.collapse.pulls + 0.5);
    expect(bw.hero.lucidity).toBeCloseTo(1.0, 4);
  });
});
