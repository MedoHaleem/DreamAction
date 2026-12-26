import { BOSS, isAloft, slump } from "./marionette";
import { type Block, divePaceOf, type Fight, fell, heal, type Hero, inSight, KINDS, lookOf, mood, type Orders, settle, STEP, TUNE } from "./fight";

/**
 * The six cards he plays in a fight. Shots fill Lucidity, up to three stars, and a card spends it.
 * Nothing here is drawn: `scripts/arena/spells/` does that, from the same seconds.
 */

export const SPELL_NAMES = ["sight", "embrace", "angel", "stand", "blanket", "collapse"] as const;
export type Spell = (typeof SPELL_NAMES)[number];

/** Metres, seconds, points and stars. */
export const SPELLS = {
  stars: 3,
  /** What a point of damage gives, at the body and at the weak spot, and the most that one shot can. */
  gain: { body: 0.012, weak: 0.015, most: 0.8 },
  /** His hand is up for this long, and no second card is played meanwhile. */
  hand: 0.55,
  /** Lucid Sight: everything but him goes at `pace`. `enter` and `leave` are how long the change takes. */
  sight: { cost: 1, lasts: 5, pace: 0.22, enter: 0.3, leave: 0.6 },
  /** Embrace: two arms of starlight close around one nightmare, and it is gone, whatever it had left. */
  embrace: { cost: 2, reach: 9, wide: 0.45, closes: 0.6, bursts: 1.25, lasts: 2.2, heals: 15 },
  /** Guardian Angel: called, she falls out of the sky, lands with a blow, stands, and rises again. */
  angel: { cost: 3, lands: 0.95, lasts: 3, radius: 5, core: 2.2, damage: 60, edge: 30, push: 9, near: 2.5, far: 11 },
  /** Stand Tall: shockwave around him that clears rings, hurts and throws nightmares back, and slumps the Marionette. */
  stand: { cost: 1, lasts: 1.2, radius: 6.5, damage: 18, push: 11 },
  /** Weighted Blanket: heals, frees him from snare, halves incoming damage, slows nearby nightmares, and boosts reload. */
  blanket: { cost: 2, lasts: 6.0, radius: 3.5, heals: 10, armor: 0.5, auraSlow: 0.55, reloadBoost: 1.3 },
  /** Collapse: draws nightmares and rings inward before imploding; refunds Lucidity on multi-kill. */
  collapse: { cost: 3, lasts: 3.2, pulls: 2.2, radius: 5.5, core: 2.0, dps: 12, pullSpeed: 4.5, damage: 48, edge: 22, push: 7, near: 2.5, far: 11, refundOnMultiKill: 0.5 },
} as const;

/** Upgraded spell tuning values used by `paceOf`, `slowOf`, and level card execution. */
export const UPGRADED_SPELLS = {
  sight: { ...SPELLS.sight, lasts: 9, pace: 0.14, weakBonus: 1.35, reloadBoost: 1.4 },
  embrace: { ...SPELLS.embrace, heals: 30, novaRadius: 6, novaDamage: 32, extraRange: 8, bossBonus: 60 },
  angel: { ...SPELLS.angel, radius: 6.5, core: 3.0, damage: 80, edge: 45, push: 11, chainCount: 6, chainFirstRange: 18, chainHopRange: 9, chainDamage: 38, chainBossDamage: 55, chainBoltClear: 1.6 },
  stand: { ...SPELLS.stand, radius: 9.5, damage: 32, push: 13, secondAt: 0.28, secondDamage: 16, secondPush: 9, sanctuaryLasts: 4, sanctuaryRadius: 5, sanctuaryCoolScale: 0.65 },
  blanket: { ...SPELLS.blanket, lasts: 9.0, radius: 5.5, heals: 25, armor: 0.35, auraSlow: 0.32, reloadBoost: 1.6, pulseEvery: 1.5, pulseDamage: 12, pulsePush: 7 },
  collapse: { ...SPELLS.collapse, lasts: 3.8, radius: 8.5, core: 3.0, dps: 20, pullSpeed: 7.0, damage: 72, edge: 36, push: 9, aftershockDelay: 0.35, aftershockRadius: 9, aftershockDamage: 32, aftershockPush: 8, refundOnMultiKill: 1.0 },
} as const;

/** A card at work: seconds since it was played, and where. */
export interface Cast {
  t: number;
  x: number;
  z: number;
  /** Which way he looked when he played it. */
  heading: number;
  /** Whether this cast was empowered by its section upgrade. */
  upgraded?: boolean;
  /** Optional override duration / pace / aura values when upgraded. */
  lasts?: number;
  pace?: number;
  radius?: number;
  auraSlow?: number;
}
export interface Hug extends Cast {
  id: number;
  who: Block["kind"];
}
export interface Collapse extends Cast {
  kills: number;
}

const smooth = (a: number, b: number, v: number): number => {
  const k = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return k * k * (3 - 2 * k);
};

/** How fast time goes for everything but him: 1, or less while Lucid Sight or a shootdodge lasts. */
export function paceOf(
  { sight, hero, upgrades }: { sight: Fight["sight"]; hero?: Pick<Hero, "diving">; upgrades?: ReadonlySet<string> },
  upgraded?: boolean,
): number {
  const isUp = upgraded ?? sight?.upgraded ?? upgrades?.has("sight") ?? false;
  const lasts = sight?.lasts ?? (isUp ? UPGRADED_SPELLS.sight.lasts : SPELLS.sight.lasts);
  const pace = sight?.pace ?? (isUp ? UPGRADED_SPELLS.sight.pace : SPELLS.sight.pace);
  const { enter, leave } = SPELLS.sight;
  const sightPace = sight ? 1 - (1 - pace) * Math.min(smooth(0, enter, sight.t), 1 - smooth(lasts - leave, lasts, sight.t)) : 1;
  return Math.min(sightPace, divePaceOf(hero?.diving));
}

/** Multiplier on one nightmare's pace from the Weighted Blanket aura (multiplicative with `paceOf`). */
export function slowOf(
  { hero, blanket, upgrades }: Pick<Fight, "hero" | "blanket"> & { upgrades?: ReadonlySet<string> },
  at: { x: number; z: number },
  upgraded?: boolean,
): number {
  if (!blanket) return 1;
  const isUp = upgraded ?? blanket.upgraded ?? upgrades?.has("blanket") ?? false;
  const radius = blanket.radius ?? (isUp ? UPGRADED_SPELLS.blanket.radius : SPELLS.blanket.radius);
  const auraSlow = blanket.auraSlow ?? (isUp ? UPGRADED_SPELLS.blanket.auraSlow : SPELLS.blanket.auraSlow);
  return Math.hypot(at.x - hero.x, at.z - hero.z) <= radius ? auraSlow : 1;
}

/** The one nearest to the crosshair, if any is near enough to it and in plain sight. */
function wanted(f: Fight, yaw: number, reach: number, wide: number, grasp = false): Block | null {
  const { hero } = f;
  let [best, least]: [Block | null, number] = [null, wide];
  for (const block of f.blocks) {
    if (block.mood === "rise" || block.mood === "held" || isAloft(block)) continue;
    // Arms only close around the Marionette while it hangs slack.
    if (grasp && block.kind === "marionette" && block.mood !== "stagger") continue;
    const [dx, dz] = [block.x - hero.x, block.z - hero.z];
    const far = Math.hypot(dx, dz);
    const turn = Math.atan2(dx, dz) - yaw;
    const off = Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn)));
    // Up close a body fills the picture, and need not stand in the middle of it.
    const seems = off - Math.atan2(KINDS[block.kind].radius, far);
    if (far > reach || seems >= least || !inSight(hero, block)) continue;
    [best, least] = [block, seems];
  }
  return best;
}

/** Where the angel or collapse comes down: on the one he looks at, or where the crosshair meets the floor. */
export function landing(f: Fight, { yaw, pitch, eye }: Pick<Orders, "yaw" | "pitch" | "eye">): { x: number; z: number } {
  const { hero } = f;
  const { near, far } = SPELLS.angel;
  const block = wanted(f, yaw, far, 0.2);
  const [wx, wy, wz] = lookOf(yaw, pitch);
  const down = wy < -0.02 ? eye[1] / -wy : Infinity;
  const at = block ?? { x: eye[0] + wx * Math.min(down, 60), z: eye[2] + wz * Math.min(down, 60) };
  const [dx, dz] = [at.x - hero.x, at.z - hero.z];
  const gap = Math.hypot(dx, dz) || 1;
  const go = block ? gap : Math.max(near, Math.min(far, gap));
  const spot = { x: hero.x + (dx / gap) * go, z: hero.z + (dz / gap) * go };
  const out = Math.hypot(spot.x, spot.z);
  const most = TUNE.floor - 1.5;
  return out > most ? { x: (spot.x * most) / out, z: (spot.z * most) / out } : spot;
}

/** Plays a card, if he can pay for it and it has something to do. */
export function cast(f: Fight, spell: Spell, orders: Orders): boolean {
  const { hero } = f;
  if (hero.casting || hero.dodging !== null) return false;
  const no = (why: "lucidity" | "target" | "busy" | "bound"): boolean => {
    f.events.push({ kind: "fizzle", spell, why });
    return false;
  };
  if (hero.bound > 0 && spell !== "blanket") return no("bound");
  if (f[spell]) return no("busy");
  if (hero.lucidity < SPELLS[spell].cost - 1e-6) return no("lucidity");
  const own = { t: 0, x: hero.x, z: hero.z, heading: orders.yaw };
  if (spell === "sight") f.sight = own;
  if (spell === "angel") f.angel = { ...own, ...landing(f, orders) };
  if (spell === "stand") f.stand = own;
  if (spell === "blanket") f.blanket = own;
  if (spell === "collapse") f.collapse = { ...own, ...landing(f, orders), kills: 0 };
  if (spell === "embrace") {
    const block = wanted(f, orders.yaw, SPELLS.embrace.reach, SPELLS.embrace.wide, true);
    if (!block) return no("target");
    f.embrace = { ...own, x: block.x, z: block.z, id: block.id, who: block.kind };
    mood(block, "held");
    [block.kx, block.kz, block.pace] = [0, 0, { ahead: 0, left: 0 }];
  }
  hero.lucidity = Math.max(0, hero.lucidity - SPELLS[spell].cost);
  hero.casting = { spell, t: 0 };
  const { x, z } = f[spell]!;
  f.events.push({ kind: "cast", spell, x, z });
  if (spell === "stand") standBurst(f, own);
  if (spell === "blanket") {
    heal(f, SPELLS.blanket.heals);
    if (hero.tangled > 0) f.events.push({ kind: "boss", what: "free", blow: false, x: hero.x, z: hero.z });
    hero.bound = 0;
    hero.tangled = 0;
  }
  return true;
}

function standBurst(f: Fight, { x, z, heading }: Cast): void {
  const { radius, damage, push } = SPELLS.stand;
  f.rings = f.rings.filter((ring) => Math.hypot(ring.x - x, ring.z - z) > radius);
  for (const block of [...f.blocks]) {
    const [dx, dz] = [block.x - x, block.z - z];
    const far = Math.hypot(dx, dz);
    if (block.mood === "rise" || block.mood === "held" || isAloft(block) || far > radius + KINDS[block.kind].radius) continue;
    const boss = block.kind === "marionette";
    block.health -= damage * (boss ? BOSS.stand : 1);
    if (block.health <= 0) {
      fell(f, block, false, "stand");
      continue;
    }
    if (boss) {
      slump(f, block, BOSS.slack.stand);
      continue;
    }
    const nx = far > 1e-6 ? dx / far : Math.sin(heading);
    const nz = far > 1e-6 ? dz / far : Math.cos(heading);
    const k = push * (block.kind === "pursuer" ? 0.35 : 1);
    [block.kx, block.kz] = [nx * k, nz * k];
    mood(block, "stagger");
  }
}

function land(f: Fight, { x, z }: Cast): void {
  const { radius, core, damage, edge, push } = SPELLS.angel;
  f.events.push({ kind: "land", x, z });
  f.rings = f.rings.filter((ring) => Math.hypot(ring.x - x, ring.z - z) > radius);
  for (const block of [...f.blocks]) {
    const [dx, dz] = [block.x - x, block.z - z];
    const far = Math.hypot(dx, dz);
    if (block.mood === "rise" || block.mood === "held" || isAloft(block) || far > radius + KINDS[block.kind].radius) continue;
    const boss = block.kind === "marionette";
    block.health -= (damage + (edge - damage) * smooth(core, radius, far)) * (boss ? BOSS.angel : 1);
    if (block.health <= 0) {
      fell(f, block, false, "angel");
      continue;
    }
    if (boss) {
      slump(f, block, BOSS.slack.angel);
      continue;
    }
    const k = (push * (block.kind === "pursuer" ? 0.35 : 1)) / (far || 1);
    [block.kx, block.kz] = [dx * k, dz * k];
    // Nothing stands up to that, not even the Pursuer in his charge.
    mood(block, "stagger");
  }
}

function pullCollapse(f: Fight, collapse: Collapse): void {
  const { hero } = f;
  const { radius, dps, pullSpeed } = SPELLS.collapse;
  const { x, z } = collapse;
  f.rings = f.rings.filter((ring) => Math.hypot(ring.x - x, ring.z - z) > radius);
  for (const block of [...f.blocks]) {
    if (block.mood === "rise" || block.mood === "held" || isAloft(block)) continue;
    const [dx, dz] = [x - block.x, z - block.z];
    const far = Math.hypot(dx, dz);
    if (far > radius + KINDS[block.kind].radius) continue;
    if (far > 0.15) {
      const speed = block.kind === "marionette" ? pullSpeed * 0.25 : pullSpeed;
      const step = Math.min(far, speed * STEP);
      block.x += (dx / far) * step;
      block.z += (dz / far) * step;
      const [hx, hz] = [block.x - hero.x, block.z - hero.z];
      const hGap = Math.hypot(hx, hz);
      const minHero = TUNE.hero.radius + KINDS[block.kind].radius;
      if (hGap < minHero) {
        const k = minHero / (hGap || 1);
        block.x = hero.x + (hGap ? hx * k : minHero);
        block.z = hero.z + hz * k;
      }
      settle(block, KINDS[block.kind].radius);
    }
    block.health -= dps * STEP;
    if (block.health <= 0) {
      fell(f, block, false, "collapse");
      collapse.kills++;
    }
  }
}

function burstCollapse(f: Fight, collapse: Collapse): void {
  const { hero } = f;
  const { radius, core, damage, edge, push, refundOnMultiKill } = SPELLS.collapse;
  const { x, z, heading } = collapse;
  f.events.push({ kind: "collapse-burst", x, z });
  f.rings = f.rings.filter((ring) => Math.hypot(ring.x - x, ring.z - z) > radius);
  for (const block of [...f.blocks]) {
    const [dx, dz] = [block.x - x, block.z - z];
    const far = Math.hypot(dx, dz);
    if (block.mood === "rise" || block.mood === "held" || isAloft(block) || far > radius + KINDS[block.kind].radius) continue;
    const boss = block.kind === "marionette";
    block.health -= (damage + (edge - damage) * smooth(core, radius, far)) * (boss ? BOSS.collapse : 1);
    if (block.health <= 0) {
      fell(f, block, false, "collapse");
      collapse.kills++;
      continue;
    }
    if (boss) {
      slump(f, block, BOSS.slack.collapse);
      continue;
    }
    const nx = far > 1e-6 ? dx / far : Math.sin(heading);
    const nz = far > 1e-6 ? dz / far : Math.cos(heading);
    const k = push * (block.kind === "pursuer" ? 0.35 : 1);
    [block.kx, block.kz] = [nx * k, nz * k];
    mood(block, "stagger");
  }
  if (collapse.kills >= 2) {
    hero.lucidity = Math.min(SPELLS.stars, hero.lucidity + refundOnMultiKill);
  }
}

/** One step of whatever is at work. These run on his own time, also while Lucid Sight holds the rest back. */
export function moveSpells(f: Fight): void {
  const { hero } = f;
  if (hero.casting && (hero.casting.t += STEP) >= SPELLS.hand) hero.casting = null;
  const passes = (one: Cast, at: number): boolean => one.t < at && one.t + STEP >= at;
  const { sight, embrace, angel, stand, blanket, collapse } = f;
  if (sight) {
    if (passes(sight, SPELLS.sight.lasts - SPELLS.sight.leave)) f.events.push({ kind: "sight-ends" });
    if ((sight.t += STEP) >= SPELLS.sight.lasts) f.sight = null;
  }
  if (angel) {
    if (passes(angel, SPELLS.angel.lands)) land(f, angel);
    if ((angel.t += STEP) >= SPELLS.angel.lasts) f.angel = null;
  }
  if (stand) {
    if ((stand.t += STEP) >= SPELLS.stand.lasts) f.stand = null;
  }
  if (blanket) {
    blanket.x = hero.x;
    blanket.z = hero.z;
    if (passes(blanket, SPELLS.blanket.lasts - 0.5)) f.events.push({ kind: "blanket-ends" });
    if ((blanket.t += STEP) >= SPELLS.blanket.lasts) f.blanket = null;
  }
  if (collapse) {
    if (collapse.t < SPELLS.collapse.pulls) pullCollapse(f, collapse);
    if (passes(collapse, SPELLS.collapse.pulls)) burstCollapse(f, collapse);
    if ((collapse.t += STEP) >= SPELLS.collapse.lasts) f.collapse = null;
  }
  if (embrace) {
    if (passes(embrace, SPELLS.embrace.closes)) f.events.push({ kind: "closed", x: embrace.x, z: embrace.z });
    if (passes(embrace, SPELLS.embrace.bursts)) {
      const block = f.blocks.find(({ id }) => id === embrace.id);
      if (block && block.kind === "marionette" && block.health > BOSS.embrace) {
        // Too much of it is left: it is let go, and pulled up again.
        block.health -= BOSS.embrace;
        slump(f, block, 1.8);
        block.t = 0.6;
        f.events.push({ kind: "boss", what: "embraced", blow: true, x: block.x, z: block.z });
        heal(f, SPELLS.embrace.heals);
      } else if (block) {
        fell(f, block, false, "embrace");
        heal(f, SPELLS.embrace.heals);
      }
    }
    if ((embrace.t += STEP) >= SPELLS.embrace.lasts) f.embrace = null;
  }
}
