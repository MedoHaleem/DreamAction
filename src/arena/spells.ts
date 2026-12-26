import { isAloft, slump } from "./marionette";
import { HERO, lookOf, type Orders, smooth, STEP } from "./banisher";
import { type Cast, type Spell, SPELLS } from "./cards";
import { KINDS } from "./kinds";
import { BOSS } from "./marionette-acts";
import { FLOOR } from "./place";
import { type Block, fell, type Fight, heal, inSight, mood, settle } from "./fight";

/**
 * The six cards at work in the arena; what each costs and does is in `cards.ts`. Shots fill Lucidity, up to three stars, and a card spends it.
 * Nothing here is drawn: `scripts/arena/spells/` does that, from the same seconds.
 */

export interface Hug extends Cast {
  id: number;
  who: Block["kind"];
}
export interface Collapse extends Cast {
  kills: number;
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
  const most = FLOOR - 1.5;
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
      const minHero = HERO.radius + KINDS[block.kind].radius;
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
