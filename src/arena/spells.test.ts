import { describe, expect, it } from "vitest";
import { HERO, lookOf, type Orders, STEP } from "./banisher";
import { paceOf, slowOf, type Spell, SPELLS } from "./cards";
import { type Kind, KINDS, PURSUER } from "./kinds";
import { FLOOR, POSTS } from "./place";
import { advance, type Block, createBossFight, createFight, type Fight, TUNE } from "./fight";
import { attack, bossOf } from "./marionette";
import { WEAPONS } from "./weapons";

const orders = (f: Fight, own: Partial<Orders> = {}): Orders => {
  const { yaw = 0, pitch = 0.05 } = own;
  const [x, y, z] = lookOf(yaw, pitch);
  const eye = [f.hero.x - x * 3 - Math.cos(yaw) * 0.55, 1.6 - y * 3, f.hero.z - z * 3 + Math.sin(yaw) * 0.55] as const;
  return { ahead: 0, right: 0, yaw, pitch, eye, aim: false, fire: false, dodge: false, reload: false, ...own };
};
/** The turn that brings something straight ahead of him under the crosshair, which looks past his right shoulder. */
const past = (far: number): number => Math.asin(0.55 / (far + 3));
const run = (f: Fight, seconds: number, own: Partial<Orders> = {}): void => {
  for (let i = 0; i < Math.round(seconds / STEP); i++) advance(f, orders(f, own));
};
const quiet = (): Fight => ({ ...createFight(), nextRise: Infinity });
const place = (f: Fight, kind: Kind, x: number, z: number, own: Partial<Block> = {}): Block => {
  const block: Block = { id: f.ids++, x, z, was: { x, z }, heading: Math.PI, health: KINDS[kind].health, mood: "rest", t: 0, kx: 0, kz: 0, side: 1, struck: false, kind, slams: false, rests: Infinity, way: 0, pace: { ahead: 0, left: 0 }, ...own };
  f.blocks.push(block);
  return block;
};
const play = (f: Fight, spell: Spell, own: Partial<Orders> = {}): void => advance(f, orders(f, { ...own, cast: spell }));
const kinds = (f: Fight): string[] => f.events.map(({ kind }) => kind);

describe("Lucidity", () => {
  it("pays for a card, and is filled by shots that hit, faster at the weak spot", () => {
    const f = quiet();
    play(f, "angel", { pitch: 0.3 });
    expect(f.hero.lucidity).toBe(0);
    run(f, 1);
    play(f, "sight");
    expect(f.sight).toBeNull();
    expect(f.events.at(-1)).toEqual({ kind: "fizzle", spell: "sight", why: "lucidity" });
    place(f, "block", 0, 5, { health: 999 });
    advance(f, orders(f, { fire: true, pitch: 0.12, yaw: past(5) }));
    expect(f.hero.lucidity).toBeGreaterThan(0);
    run(f, 60, { fire: true, pitch: 0.12, yaw: past(5) });
    expect(f.hero.lucidity).toBeLessThanOrEqual(SPELLS.stars);
  });

  it("is not lost on a card with nothing to do, nor on one that is still at work", () => {
    const f = quiet();
    play(f, "embrace");
    expect(f.hero.lucidity).toBe(SPELLS.stars);
    expect(kinds(f)).toEqual(["fizzle"]);
    play(f, "sight");
    run(f, 1);
    play(f, "sight");
    expect(f.hero.lucidity).toBe(SPELLS.stars - SPELLS.sight.cost);
  });
});

describe("Lucid Sight", () => {
  it("holds the nightmares and their rings back, but not him", () => {
    const f = quiet();
    const g = quiet();
    for (const one of [f, g]) {
      place(one, "intruder", 0, 9, { mood: "chase" });
      one.rings.push({ x: 5, z: 5, was: { x: 5, z: 5 }, heading: 0, t: 0 });
    }
    play(f, "sight");
    advance(g, orders(g));
    run(f, 1, { ahead: -1 });
    run(g, 1, { ahead: -1 });
    expect(f.hero.z).toBeCloseTo(g.hero.z, 5);
    const [slow, usual] = [9 - f.blocks[0]!.z, 9 - g.blocks[0]!.z];
    expect(slow / usual).toBeGreaterThan(0.2);
    expect(slow / usual).toBeLessThan(0.45);
    expect(f.rings[0]!.z - 5).toBeLessThan((g.rings[0]!.z - 5) * 0.45);
  });

  it("comes and goes softly, and then time runs as before", () => {
    const f = quiet();
    play(f, "sight");
    let before = 1;
    for (let i = 0; i < (SPELLS.sight.lasts + 0.5) / STEP; i++) {
      advance(f, orders(f));
      expect(Math.abs(paceOf(f) - before)).toBeLessThan(0.08);
      before = paceOf(f);
    }
    expect(f.sight).toBeNull();
    expect(paceOf(f)).toBe(1);
    expect(kinds(f).filter((kind) => kind === "sight-ends")).toHaveLength(1);
  });

  it("gives him time to walk out of a slam", () => {
    const f = quiet();
    place(f, "pursuer", 0, 1.6, { mood: "windup", slams: true });
    play(f, "sight");
    run(f, 3, { ahead: -1 });
    expect(f.hero.health).toBe(HERO.health);
  });
});

describe("the Guardian Angel", () => {
  const F = { yaw: 0, pitch: 0.3 };
  it("lands where he looks and hurts all around, most in the middle", () => {
    const f = quiet();
    const middle = place(f, "pursuer", 0, 8);
    const edge = place(f, "pursuer", 4.6, 8);
    const out = place(f, "pursuer", -7, 8);
    place(f, "intruder", 1, 8.5);
    play(f, "angel", F);
    expect(f.angel).toMatchObject({ x: 0, z: 8 });
    run(f, SPELLS.angel.lands - 0.05);
    expect(middle.health).toBe(200);
    run(f, 0.1);
    expect(kinds(f)).toContain("land");
    expect(middle.health).toBe(200 - SPELLS.angel.damage);
    expect(edge.health).toBeLessThan(200);
    expect(edge.health).toBeGreaterThan(middle.health);
    expect(out.health).toBe(200);
    expect(middle.mood).toBe("stagger");
    expect(f.events.find(({ kind }) => kind === "fall")).toMatchObject({ who: "intruder", by: "angel" });
    expect(f.hero.health).toBe(100);
  });

  it("comes down on the floor and within reach, wherever he looks", () => {
    for (const yaw of [0, 1, 2, 3, 4, 5]) {
      for (const pitch of [-0.7, 0, 0.1, 0.9]) {
        const f = quiet();
        Object.assign(f.hero, { x: 9, z: 6 });
        play(f, "angel", { yaw, pitch });
        expect(Math.hypot(f.angel!.x, f.angel!.z)).toBeLessThanOrEqual(FLOOR - 1.49);
        expect(Math.hypot(f.angel!.x - f.hero.x, f.angel!.z - f.hero.z)).toBeLessThanOrEqual(SPELLS.angel.far + 0.01);
      }
    }
  });
});

describe("Embrace", () => {
  it("holds the one he looks at, takes it whatever health it has, and heals him", () => {
    const f = quiet();
    f.hero.health = 50;
    const boss = place(f, "pursuer", 0.4, 6, { mood: "windup", t: 0.5 });
    const other = place(f, "intruder", 4, 6);
    play(f, "embrace");
    expect(boss.mood).toBe("held");
    const { x, z } = boss;
    run(f, 0.5, { fire: true });
    expect([boss.x, boss.z, boss.health]).toEqual([x, z, 200]);
    run(f, SPELLS.embrace.bursts);
    expect(f.blocks).toEqual([other]);
    expect(f.hero.health).toBe(50 + SPELLS.embrace.heals);
    expect(f.events.find(({ kind }) => kind === "fall")).toMatchObject({ who: "pursuer", by: "embrace" });
    run(f, 1);
    expect(f.embrace).toBeNull();
  });

  it("does not reach behind him, too far, or through a tall post", () => {
    const post = POSTS.find(({ h }) => h > 2)!;
    const far = Math.hypot(post.x, post.z);
    for (const [x, z, yaw] of [[0, -4, 0], [0, SPELLS.embrace.reach + 1, 0], [(post.x / far) * (far + 1.2), (post.z / far) * (far + 1.2), Math.atan2(post.x, post.z)]] as const) {
      const f = quiet();
      if (yaw) Object.assign(f.hero, { x: post.x * 0.6, z: post.z * 0.6 });
      place(f, "intruder", x, z);
      play(f, "embrace", { yaw });
      expect(f.embrace).toBeNull();
    }
  });
});

describe("what the review found", () => {
  it("can be copied in the middle and goes on the same way", () => {
    const f = createFight(3, true);
    run(f, 0.5);
    f.hero.lucidity = 3;
    play(f, "angel");
    const copy = structuredClone(f);
    run(f, 6, { fire: true });
    run(copy, 6, { fire: true });
    expect(copy).toEqual(f);
  });

  it("lets a shot hit whoever stands right against him", () => {
    for (const [kind, gap] of [["intruder", 0.66], ["pursuer", 0.89], ["phone", 0.76]] as const) {
      const f = quiet();
      place(f, kind, 0, gap, { health: 999, mood: "chase" });
      advance(f, orders(f, { fire: true, pitch: kind === "phone" ? -0.02 : 0.1, yaw: past(gap) }));
      const shot = f.events.find((event) => event.kind === "shot");
      expect(shot, kind).toMatchObject({ id: 0 });
    }
  });

  it("lets the Intruder reach him from anywhere it leaps from, without ending inside him", () => {
    for (let gap = 1.3; gap <= KINDS.intruder.near; gap += 0.1) {
      const f = quiet();
      const block = place(f, "intruder", 0, gap, { mood: "windup", rests: TUNE.block.rest });
      run(f, KINDS.intruder.windup + KINDS.intruder.lunge + 0.1);
      expect(f.hero.health, `from ${gap}`).toBe(HERO.health - KINDS.intruder.damage);
      expect(Math.hypot(block.x - f.hero.x, block.z - f.hero.z)).toBeGreaterThan(1.2);
    }
  });

  it("lets him dodge the slam when the fists come down, either way he steps", () => {
    for (const right of [-1, 0, 1]) {
      for (const gap of [1, 1.6, 2.2, 2.9]) {
        const f = quiet();
        const block = place(f, "pursuer", 0, gap, { mood: "windup", slams: true });
        while (block.mood === "windup") run(f, STEP);
        run(f, STEP, { right, dodge: true });
        run(f, 0.4);
        expect(f.hero.health, `${right} from ${gap}`).toBe(HERO.health);
      }
    }
  });

  it("does not slam through a tall post", () => {
    const post = POSTS.find(({ h }) => h > 2)!;
    const out = Math.hypot(post.x, post.z);
    const [sx, sz] = [post.x / out, post.z / out];
    const f = quiet();
    Object.assign(f.hero, { x: sx * (out - 0.9), z: sz * (out - 0.9) });
    place(f, "pursuer", sx * (out + 1.12), sz * (out + 1.12), { mood: "windup", slams: true, t: PURSUER.raise - 0.1, heading: Math.atan2(-sx, -sz) });
    run(f, 0.6);
    expect(f.hero.health).toBe(HERO.health);
  });
});

describe("Stand Tall", () => {
  it("clears nearby rings, hurts, pushes, and staggers nightmares within radius", () => {
    const f = quiet();
    const near = place(f, "intruder", 0, 3, { mood: "windup" });
    const fragile = place(f, "teeth", 2, 2, { mood: "chase" });
    const far = place(f, "intruder", 0, 9, { mood: "windup" });
    f.rings.push({ x: 0, z: 4, was: { x: 0, z: 4 }, heading: Math.PI, t: 0 });
    f.rings.push({ x: 0, z: 10, was: { x: 0, z: 10 }, heading: 0, t: 0 });

    play(f, "stand");
    expect(f.stand).not.toBeNull();
    expect(f.hero.lucidity).toBe(SPELLS.stars - SPELLS.stand.cost);
    expect(f.rings).toHaveLength(1);
    expect(f.rings[0]!.z).toBeGreaterThan(9);
    expect(near.health).toBe(KINDS.intruder.health - SPELLS.stand.damage);
    expect(near.mood).toBe("stagger");
    expect(near.kz).toBeGreaterThan(0);
    expect(f.blocks).not.toContain(fragile);
    expect(f.events.find((e) => e.kind === "fall")).toMatchObject({ who: "teeth", by: "stand" });
    expect(far.health).toBe(KINDS.intruder.health);
    expect(far.mood).toBe("windup");

    run(f, SPELLS.stand.lasts + 0.05);
    expect(f.stand).toBeNull();
  });

  it("deals 1.5x damage to the Marionette and slumps her for 2.4 s", () => {
    const f = createBossFight(2);
    const boss = bossOf(f)!;
    run(f, KINDS.marionette.rise + 0.05);
    Object.assign(boss, { x: 0, z: 4, mood: "chase", t: 0, health: KINDS.marionette.health });
    Object.assign(f.hero, { x: 0, z: 0, lucidity: 3 });

    play(f, "stand");
    expect(boss.health).toBeCloseTo(KINDS.marionette.health - SPELLS.stand.damage * 1.5, 5);
    expect(boss.mood).toBe("stagger");
    expect(boss.rests).toBe(2.4);
  });
});

describe("Weighted Blanket", () => {
  it("can be cast while bound, frees hero from Marionette snare, heals, and follows hero", () => {
    const f = createBossFight(3);
    const boss = bossOf(f)!;
    run(f, KINDS.marionette.rise + 0.05);
    Object.assign(boss, { x: 0, z: 7, heading: Math.PI, mood: "chase", t: -99 });
    Object.assign(f.hero, { x: 0, z: 0, health: 60, lucidity: 3 });
    attack(f, boss, "snare");
    while (f.hero.bound === 0) advance(f, orders(f));
    const hpAfterSnare = f.hero.health;
    expect(f.hero.bound).toBeGreaterThan(0);

    play(f, "blanket");
    expect(f.blanket).not.toBeNull();
    expect(f.hero.bound).toBe(0);
    expect(f.hero.tangled).toBe(0);
    expect(f.hero.health).toBe(hpAfterSnare + SPELLS.blanket.heals);
    expect(f.hero.lucidity).toBe(SPELLS.stars - SPELLS.blanket.cost);

    // Follows hero movement.
    run(f, 0.5, { ahead: 1 });
    expect(f.blanket!.x).toBeCloseTo(f.hero.x, 5);
    expect(f.blanket!.z).toBeCloseTo(f.hero.z, 5);
  });

  it("halves incoming damage, slows nearby nightmares (multiplicative with Sight), boosts reload, and emits blanket-ends", () => {
    // 1) Halves incoming damage.
    const f = quiet();
    play(f, "blanket");
    f.rings.push({ x: 0, z: 0.2, was: { x: 0, z: 0.2 }, heading: Math.PI, t: 0 });
    run(f, 0.1);
    expect(f.hero.health).toBe(HERO.health - KINDS.phone.damage * SPELLS.blanket.armor);

    // 2) Slows nightmares inside radius, not outside, and multiplies with paceOf.
    const a = quiet();
    const b = quiet();
    const insideA = place(a, "intruder", 0, 3.3, { mood: "chase" });
    const insideB = place(b, "intruder", 0, 3.3, { mood: "chase" });
    const outsideA = place(a, "intruder", 0, 7, { mood: "chase" });
    const outsideB = place(b, "intruder", 0, 7, { mood: "chase" });
    play(a, "blanket");
    advance(b, orders(b));
    expect(slowOf(a, insideA)).toBe(SPELLS.blanket.auraSlow);
    expect(slowOf(a, outsideA)).toBe(1);
    run(a, 0.2);
    run(b, 0.2);
    const movedA = 3.3 - insideA.z;
    const movedB = 3.3 - insideB.z;
    expect(movedA / movedB).toBeCloseTo(SPELLS.blanket.auraSlow, 2);
    expect(7 - outsideA.z).toBeCloseTo(7 - outsideB.z, 3);

    // Multiplicative with Lucid Sight.
    a.hero.lucidity = 3;
    run(a, SPELLS.hand + 0.05);
    play(a, "sight");
    run(a, 0.35);
    expect(paceOf(a) * slowOf(a, { x: a.hero.x, z: a.hero.z + 1 })).toBeCloseTo(SPELLS.sight.pace * SPELLS.blanket.auraSlow, 3);

    // 3) Reloads faster while blanket is active.
    const rBlanket = quiet();
    const rPlain = quiet();
    for (const one of [rBlanket, rPlain]) {
      one.hero.shots = 1;
      advance(one, orders(one, { reload: true }));
    }
    play(rBlanket, "blanket");
    advance(rPlain, orders(rPlain));
    run(rBlanket, WEAPONS.lamplighter.reload / SPELLS.blanket.reloadBoost + 0.05);
    run(rPlain, WEAPONS.lamplighter.reload / SPELLS.blanket.reloadBoost + 0.05);
    expect(rBlanket.hero.shots).toBe(WEAPONS.lamplighter.shots);
    expect(rPlain.hero.shots).toBe(1);

    // 4) Emits blanket-ends near lasts - 0.5 and clears at lasts.
    const e = quiet();
    play(e, "blanket");
    run(e, SPELLS.blanket.lasts - 0.6);
    expect(kinds(e)).not.toContain("blanket-ends");
    run(e, 0.2);
    expect(kinds(e).filter((k) => k === "blanket-ends")).toHaveLength(1);
    run(e, 0.5);
    expect(e.blanket).toBeNull();
  });
});

describe("Collapse", () => {
  const F = { yaw: 0, pitch: 0.3 };

  it("pulls nightmares inward, destroys rings, deals DPS, then implodes with outward push and stagger", () => {
    const f = quiet();
    const center = place(f, "pursuer", 0, 8);
    const outer = place(f, "pursuer", 4.5, 8);
    const far = place(f, "pursuer", -9, 8);
    f.rings.push({ x: 1, z: 8, was: { x: 1, z: 8 }, heading: 0, t: 0 });

    play(f, "collapse", F);
    expect(f.collapse).toMatchObject({ x: 0, z: 8 });
    expect(f.hero.lucidity).toBe(0);

    // During pull phase: pulls outer inward, clears ring, deals DPS.
    run(f, 1.0);
    expect(f.rings).toHaveLength(0);
    expect(Math.hypot(outer.x - 0, outer.z - 8)).toBeLessThan(2.5);
    expect(center.health).toBeLessThan(KINDS.pursuer.health);
    expect(far.health).toBe(KINDS.pursuer.health);

    // Reach implosion at 2.2 s.
    const hpBeforeBurst = center.health;
    run(f, SPELLS.collapse.pulls - 1.0 + 0.05);
    expect(kinds(f)).toContain("collapse-burst");
    expect(hpBeforeBurst - center.health).toBeGreaterThanOrEqual(SPELLS.collapse.damage);
    expect(center.mood).toBe("stagger");
    expect(outer.mood).toBe("stagger");
    expect(far.health).toBe(KINDS.pursuer.health);

    run(f, SPELLS.collapse.lasts - SPELLS.collapse.pulls + 0.1);
    expect(f.collapse).toBeNull();
  });

  it("refunds 0.5 Lucidity on 2+ kills and not on fewer kills", () => {
    const f = quiet();
    place(f, "intruder", 0, 8);
    place(f, "intruder", 1.5, 8);
    play(f, "collapse", F);
    expect(f.hero.lucidity).toBe(0);
    run(f, SPELLS.collapse.pulls + 0.05);
    expect(f.blocks).toHaveLength(0);
    expect(f.hero.lucidity).toBeCloseTo(SPELLS.collapse.refundOnMultiKill, 5);
    expect(f.events.filter((e) => e.kind === "fall" && e.by === "collapse")).toHaveLength(2);

    // Only 1 kill -> no refund.
    const g = quiet();
    place(g, "intruder", 0, 8);
    play(g, "collapse", F);
    run(g, SPELLS.collapse.pulls + 0.05);
    expect(g.blocks).toHaveLength(0);
    expect(g.hero.lucidity).toBe(0);
  });

  it("tugs the Marionette gently, deals 1.8x implosion damage, and slumps her for 3.5 s", () => {
    const f = createBossFight(4);
    const boss = bossOf(f)!;
    run(f, KINDS.marionette.rise + 0.05);
    Object.assign(boss, { x: 3.0, z: 8, mood: "stagger", rests: 10, t: 0, health: KINDS.marionette.health });
    Object.assign(f.hero, { x: 0, z: 0, lucidity: 3 });

    play(f, "collapse", { yaw: 0, pitch: 0.25 });
    const cx = f.collapse!.x;
    const cz = f.collapse!.z;
    const startDist = Math.hypot(boss.x - cx, boss.z - cz);
    run(f, 1.0);
    expect(Math.hypot(boss.x - cx, boss.z - cz)).toBeLessThan(startDist);
    const hpBeforeBurst = boss.health;
    run(f, SPELLS.collapse.pulls - 1.0 + 0.05);
    expect(hpBeforeBurst - boss.health).toBeGreaterThan(SPELLS.collapse.edge * 1.8);
    expect(boss.mood).toBe("stagger");
    expect(boss.rests).toBe(3.5);
  });

  it("stays deterministic across structuredClone for stand, blanket, and collapse", () => {
    const f = createFight(11, true);
    run(f, 0.4);
    place(f, "intruder", 0, 5, { mood: "chase" });
    place(f, "intruder", 2, 7, { mood: "chase" });
    f.hero.lucidity = 3;
    play(f, "collapse", F);
    run(f, 0.8);
    f.hero.lucidity = 3;
    play(f, "blanket");
    run(f, 0.7);
    f.hero.lucidity = 3;
    play(f, "stand");
    const copy = structuredClone(f);
    run(f, 4.5, { ahead: 0.4, fire: true });
    run(copy, 4.5, { ahead: 0.4, fire: true });
    expect(copy).toEqual(f);
  });
});
