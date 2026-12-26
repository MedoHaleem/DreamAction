import { lookOf, type Orders, TUNE, type V3 } from "../arena/fight";
import { type Spell, SPELLS, UPGRADED_SPELLS } from "../arena/spells";
import { tuneOf } from "./bars";
import { FOES } from "./foes";
import { castRay, footing, pushOut, walk } from "./ground";
import { fell, gain, isAloft } from "./hits";
import { type AngelUp, type ChainArc, clamp, type CollapseUp, flatGap, type Foe, heal, moodOf, passes, sees, smooth, type Spot, STEP, turnTo, type World } from "./world";

/** The arena's six cards on a ground with heights. Costs and seconds are the arena's. */

/** What Embrace costs a boss, which it does not finish unless so little is left. */
export const BOSS_HUG = 120;

/** The one nearest to the crosshair, if any is near enough to it and in plain sight. */
function wanted(w: World, yaw: number, reach: number, wide: number, grasp = false): Foe | null {
  const { hero } = w;
  let [best, least]: [Foe | null, number] = [null, wide];
  for (const foe of w.foes) {
    if (foe.mood === "held" || isAloft(foe)) continue;
    if (grasp && FOES[foe.who].boss && foe.mood !== "stagger") continue; // arms only close around a boss that is down
    const far = Math.hypot(foe.x - hero.x, foe.z - hero.z);
    const seems = Math.abs(turnTo(yaw, Math.atan2(foe.x - hero.x, foe.z - hero.z))) - Math.atan2(FOES[foe.who].tune.radius, far);
    if (far > reach || seems >= least || Math.abs(foe.y - hero.y) > 5 || !sees(w, hero, foe)) continue;
    [best, least] = [foe, seems];
  }
  return best;
}

/** Where the angel or collapse comes down: beside the one he looks at, or where the crosshair meets a floor. */
export function landing(w: World, { yaw, pitch, eye }: Pick<Orders, "yaw" | "pitch" | "eye">): Spot {
  const { hero } = w;
  const { near, far } = SPELLS.angel;
  const foe = wanted(w, yaw, far, 0.2);
  const way = lookOf(yaw, pitch);
  const seen = castRay(w, eye, way, 60).far;
  const at = foe ?? { x: eye[0] + way[0] * seen, z: eye[2] + way[2] * seen };
  const gap = Math.hypot(at.x - hero.x, at.z - hero.z) || 1;
  // Back towards him until there is a floor to land on.
  for (let go = foe ? gap : clamp(gap, near, far); go > 0.5; go -= 0.4) {
    const spot = { x: hero.x + ((at.x - hero.x) / gap) * go, y: hero.y, z: hero.z + ((at.z - hero.z) / gap) * go };
    const under = footing(w, spot, 2.5);
    if (under && under.y > hero.y - 5) return { ...spot, y: under.y };
  }
  return { x: hero.x, y: hero.y, z: hero.z };
}

/** Plays a card, if he can pay for it and it has something to do. */
export function cast(w: World, spell: Spell, orders: Orders): boolean {
  const { hero } = w;
  if (hero.casting || hero.dodging !== null || hero.leap) return false;
  const no = (why: "lucidity" | "target" | "busy" | "bound"): boolean => {
    w.events.push({ kind: "fizzle", spell, why });
    return false;
  };
  if (hero.bound > 0 && spell !== "blanket") return no("bound");
  if (w[spell]) return no("busy");
  if (hero.lucidity < SPELLS[spell].cost - 1e-6) return no("lucidity");
  const own = { t: 0, x: hero.x, y: hero.y, z: hero.z, heading: orders.yaw };
  const up = w.upgrades.has(spell);
  if (spell === "sight") {
    w.sight = {
      ...own,
      upgraded: up,
      ...(up ? { lasts: UPGRADED_SPELLS.sight.lasts, pace: UPGRADED_SPELLS.sight.pace } : {}),
    };
  }
  if (spell === "angel") w.angel = { ...own, ...landing(w, orders), upgraded: up };
  if (spell === "stand") w.stand = { ...own, upgraded: up };
  if (spell === "blanket") {
    w.blanket = {
      ...own,
      upgraded: up,
      ...(up
        ? {
            lasts: UPGRADED_SPELLS.blanket.lasts,
            radius: UPGRADED_SPELLS.blanket.radius,
            auraSlow: UPGRADED_SPELLS.blanket.auraSlow,
            pulseAt: 0,
          }
        : {}),
    };
  }
  if (spell === "collapse") {
    w.collapse = {
      ...own,
      ...landing(w, orders),
      kills: 0,
      upgraded: up,
      ...(up ? { lasts: UPGRADED_SPELLS.collapse.lasts } : {}),
    };
  }
  if (spell === "embrace") {
    const foe = wanted(w, orders.yaw, SPELLS.embrace.reach, SPELLS.embrace.wide, true);
    if (!foe) return no("target");
    let extra: Foe | null = null;
    if (up) {
      let bestDist: number = UPGRADED_SPELLS.embrace.extraRange;
      for (const cand of w.foes) {
        if (cand === foe || cand.mood === "held" || isAloft(cand) || FOES[cand.who].boss || Math.abs(cand.y - foe.y) > 5) continue;
        const dist = flatGap(foe, cand);
        if (dist <= bestDist) {
          bestDist = dist;
          extra = cand;
        }
      }
    }
    w.embrace = {
      ...own,
      x: foe.x,
      y: foe.y,
      z: foe.z,
      id: foe.id,
      who: foe.who,
      upgraded: up,
      ...(extra ? { extraId: extra.id, extra: { x: extra.x, y: extra.y, z: extra.z, who: extra.who } } : { extraId: null, extra: null }),
    };
    if (!FOES[foe.who].boss) moodOf(foe, "held");
    Object.assign(foe, { kx: 0, kz: 0, vx: 0, vz: 0, pace: { ahead: 0, left: 0 } });
    if (extra) {
      moodOf(extra, "held");
      Object.assign(extra, { kx: 0, kz: 0, vx: 0, vz: 0, pace: { ahead: 0, left: 0 } });
    }
  }
  hero.lucidity = Math.max(0, hero.lucidity - SPELLS[spell].cost);
  hero.casting = { spell, t: 0 };
  const { x, y, z } = w[spell]!;
  w.events.push({ kind: "cast", spell, x, y, z });
  if (spell === "stand") {
    const tune = up ? UPGRADED_SPELLS.stand : SPELLS.stand;
    standBurst(w, own, tune.radius, tune.damage, tune.push);
    if (up) {
      w.sanctuary = {
        x: hero.x,
        y: hero.y,
        z: hero.z,
        t: 0,
        lasts: UPGRADED_SPELLS.stand.sanctuaryLasts,
        radius: UPGRADED_SPELLS.stand.sanctuaryRadius,
      };
    }
  }
  if (spell === "blanket") {
    heal(w, up ? UPGRADED_SPELLS.blanket.heals : SPELLS.blanket.heals);
    if (hero.snared > 0) w.events.push({ kind: "freed" });
    hero.bound = 0;
    hero.tangled = 0;
    hero.snared = 0;
  }
  return true;
}

function standBurst(w: World, at: Spot & { heading: number }, radius: number, damage: number, push: number): void {
  w.bolts = w.bolts.filter((bolt) => Math.hypot(bolt.x - at.x, bolt.z - at.z) > radius);
  for (const foe of [...w.foes]) {
    const [{ boss, takes }, tune] = [FOES[foe.who], tuneOf(foe)];
    const [dx, dz] = [foe.x - at.x, foe.z - at.z];
    const far = Math.hypot(dx, dz);
    if (foe.mood === "held" || isAloft(foe) || far > radius + tune.radius || Math.abs(foe.y - at.y) > 4) continue;
    const points = damage * (boss ? 1.5 : 1);
    const nx = far > 1e-6 ? dx / far : Math.sin(at.heading);
    const nz = far > 1e-6 ? dz / far : Math.cos(at.heading);
    foe.health -= takes ? Math.max(takes(w, foe, { points, weak: false, by: "stand" }, [nx, 0, nz]), boss ? points * 0.5 : 0) : points;
    if (foe.health <= 0) {
      fell(w, foe, false, "stand");
      continue;
    }
    if (boss) continue;
    if (!tune.rooted) {
      const k = push * (tune.heavy ? 0.35 : 1);
      [foe.kx, foe.kz] = [nx * k, nz * k];
    }
    moodOf(foe, "stagger");
  }
}

function distToSegment(p: V3, a: V3, b: V3): number {
  const [abx, aby, abz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const lenSq = abx * abx + aby * aby + abz * abz;
  if (lenSq < 1e-8) return Math.hypot(p[0] - a[0], p[1] - a[1], p[2] - a[2]);
  const t = clamp(((p[0] - a[0]) * abx + (p[1] - a[1]) * aby + (p[2] - a[2]) * abz) / lenSq, 0, 1);
  return Math.hypot(p[0] - (a[0] + abx * t), p[1] - (a[1] + aby * t), p[2] - (a[2] + abz * t));
}

function land(w: World, at: AngelUp): void {
  const up = Boolean(at.upgraded);
  const { radius, core, damage, edge, push } = up ? UPGRADED_SPELLS.angel : SPELLS.angel;
  w.events.push({ kind: "land", x: at.x, y: at.y, z: at.z });
  w.bolts = w.bolts.filter((bolt) => Math.hypot(bolt.x - at.x, bolt.z - at.z) > radius);
  const slamHit = new Set<number>();
  for (const foe of [...w.foes]) {
    const [{ boss, takes }, tune] = [FOES[foe.who], tuneOf(foe)];
    const [dx, dz] = [foe.x - at.x, foe.z - at.z];
    const far = Math.hypot(dx, dz);
    if (foe.mood === "held" || isAloft(foe) || far > radius + tune.radius || Math.abs(foe.y - at.y) > 4) continue;
    slamHit.add(foe.id);
    const points = (damage + (edge - damage) * smooth(core, radius, far)) * (boss ? 1.6 : 1);
    foe.health -= takes ? Math.max(takes(w, foe, { points, weak: false, by: "angel" }, [dx / (far || 1), 0, dz / (far || 1)]), boss ? points * 0.5 : 0) : points;
    if (foe.health <= 0) {
      fell(w, foe, false, "angel");
      continue;
    }
    if (boss) continue;
    if (!tune.rooted) {
      const k = (push * (tune.heavy ? 0.35 : 1)) / (far || 1);
      [foe.kx, foe.kz] = [dx * k, dz * k];
    }
    moodOf(foe, "stagger");
  }
  if (!up) return;

  // Seraph of the Tempest: chain lightning strikes up to 6 enemies OUTSIDE the slam radius.
  const { chainCount, chainFirstRange, chainHopRange, chainDamage, chainBossDamage, chainBoltClear } = UPGRADED_SPELLS.angel;
  const chains: ChainArc[] = [];
  const struck = new Set<number>(slamHit);
  let curPos: V3 = [at.x, at.y + 1.1, at.z];
  let curSpot: { x: number; z: number } = at;
  for (let hop = 0; hop < chainCount; hop++) {
    const maxRange = hop === 0 ? chainFirstRange : chainHopRange;
    let best: Foe | null = null;
    let bestDist: number = maxRange;
    for (const foe of w.foes) {
      if (struck.has(foe.id) || foe.mood === "held" || isAloft(foe) || Math.abs(foe.y - at.y) > 8) continue;
      if (flatGap(foe, at) <= radius) continue;
      const dist = flatGap(foe, curSpot);
      if (dist <= bestDist) {
        bestDist = dist;
        best = foe;
      }
    }
    if (!best) break;
    struck.add(best.id);
    const [{ boss, takes }, tune] = [FOES[best.who], tuneOf(best)];
    const targetPos: V3 = [best.x, best.y + tune.tall * 0.55, best.z];
    chains.push({ from: curPos, to: targetPos, hop });
    // Clear enemy bolts near the lightning arc.
    const keptBolts = [];
    for (const bolt of w.bolts) {
      if (distToSegment([bolt.x, bolt.y, bolt.z], curPos, targetPos) <= chainBoltClear + bolt.r) {
        w.events.push({ kind: "bolt", bolt: bolt.kind, what: "broken", x: bolt.x, y: bolt.y, z: bolt.z });
      } else {
        keptBolts.push(bolt);
      }
    }
    w.bolts = keptBolts;
    const points = boss ? chainBossDamage : chainDamage;
    const [dx, dz] = [best.x - curSpot.x, best.z - curSpot.z];
    const far = Math.hypot(dx, dz) || 1;
    best.health -= takes ? Math.max(takes(w, best, { points, weak: false, by: "angel", bypasses: true }, [dx / far, 0, dz / far]), boss ? points * 0.5 : 0) : points;
    if (best.health <= 0) {
      fell(w, best, false, "angel");
    } else if (!boss) {
      moodOf(best, "stagger");
    }
    curPos = targetPos;
    curSpot = best;
  }
  at.chains = chains;
  if (chains.length > 0) w.events.push({ kind: "angel-chain", chains });
}

function pullCollapse(w: World, collapse: CollapseUp): void {
  const { hero } = w;
  const { radius, dps, pullSpeed } = collapse.upgraded ? UPGRADED_SPELLS.collapse : SPELLS.collapse;
  w.bolts = w.bolts.filter((bolt) => Math.hypot(bolt.x - collapse.x, bolt.z - collapse.z) > radius);
  for (const foe of [...w.foes]) {
    const [{ boss }, tune] = [FOES[foe.who], tuneOf(foe)];
    if (foe.mood === "held" || isAloft(foe) || Math.abs(foe.y - collapse.y) > 4) continue;
    const [dx, dz] = [collapse.x - foe.x, collapse.z - foe.z];
    const far = Math.hypot(dx, dz);
    if (far > radius + tune.radius) continue;
    if (boss) collapse.bossHit = true;
    if (!tune.rooted && far > 0.15) {
      const speed = boss ? pullSpeed * 0.25 : pullSpeed;
      const step = Math.min(far, speed * STEP);
      const [vx, vz] = [(dx / far) * (step / STEP), (dz / far) * (step / STEP)];
      if (tune.flies) {
        foe.x += vx * STEP;
        foe.z += vz * STEP;
        if (!tune.ghost) pushOut(w, foe, tune.radius, tune.tall);
      } else {
        walk(w, foe, vx, vz, tune.radius, tune.tall, STEP);
      }
      const [hx, hz] = [foe.x - hero.x, foe.z - hero.z];
      const hGap = Math.hypot(hx, hz);
      const minHero = TUNE.hero.radius + tune.radius;
      if (hGap < minHero && Math.abs(foe.y - hero.y) < 1.8) {
        const k = minHero / (hGap || 1);
        foe.x = hero.x + (hGap ? hx * k : minHero);
        foe.z = hero.z + hz * k;
        if (!tune.ghost) pushOut(w, foe, tune.radius, tune.tall);
      }
    }
    foe.health -= dps * STEP;
    if (foe.health <= 0) {
      fell(w, foe, false, "collapse");
      collapse.kills++;
    }
  }
}

function collapseShock(w: World, collapse: CollapseUp, radius: number, core: number, damage: number, edge: number, push: number): void {
  w.events.push({ kind: "collapse-burst", x: collapse.x, y: collapse.y, z: collapse.z });
  w.bolts = w.bolts.filter((bolt) => Math.hypot(bolt.x - collapse.x, bolt.z - collapse.z) > radius);
  for (const foe of [...w.foes]) {
    const [{ boss, takes }, tune] = [FOES[foe.who], tuneOf(foe)];
    const [dx, dz] = [foe.x - collapse.x, foe.z - collapse.z];
    const far = Math.hypot(dx, dz);
    if (foe.mood === "held" || isAloft(foe) || far > radius + tune.radius || Math.abs(foe.y - collapse.y) > 4) continue;
    if (boss) collapse.bossHit = true;
    const points = (damage + (edge - damage) * smooth(core, radius, far)) * (boss ? 1.8 : 1);
    const nx = far > 1e-6 ? dx / far : Math.sin(collapse.heading);
    const nz = far > 1e-6 ? dz / far : Math.cos(collapse.heading);
    foe.health -= takes ? Math.max(takes(w, foe, { points, weak: false, by: "collapse" }, [nx, 0, nz]), boss ? points * 0.5 : 0) : points;
    if (foe.health <= 0) {
      fell(w, foe, false, "collapse");
      collapse.kills++;
      continue;
    }
    if (boss) continue;
    if (!tune.rooted) {
      const k = push * (tune.heavy ? 0.35 : 1);
      [foe.kx, foe.kz] = [nx * k, nz * k];
    }
    moodOf(foe, "stagger");
  }
  const refund = collapse.upgraded ? UPGRADED_SPELLS.collapse.refundOnMultiKill : SPELLS.collapse.refundOnMultiKill;
  const qualifies = collapse.upgraded ? collapse.kills >= 2 || Boolean(collapse.bossHit) : collapse.kills >= 2;
  if (!collapse.refunded && qualifies) {
    collapse.refunded = true;
    gain(w, refund);
  }
}

function burstCollapse(w: World, collapse: CollapseUp): void {
  const { radius, core, damage, edge, push } = collapse.upgraded ? UPGRADED_SPELLS.collapse : SPELLS.collapse;
  collapseShock(w, collapse, radius, core, damage, edge, push);
}

function blanketPulse(w: World): void {
  const { hero } = w;
  const { radius, pulseDamage, pulsePush } = UPGRADED_SPELLS.blanket;
  w.events.push({ kind: "blanket-pulse", x: hero.x, y: hero.y, z: hero.z, radius });
  for (const foe of [...w.foes]) {
    const [{ boss, takes }, tune] = [FOES[foe.who], tuneOf(foe)];
    const [dx, dz] = [foe.x - hero.x, foe.z - hero.z];
    const far = Math.hypot(dx, dz);
    if (foe.mood === "held" || isAloft(foe) || far > radius + tune.radius || Math.abs(foe.y - hero.y) > 4) continue;
    const nx = far > 1e-6 ? dx / far : Math.sin(hero.yaw);
    const nz = far > 1e-6 ? dz / far : Math.cos(hero.yaw);
    foe.health -= takes ? Math.max(takes(w, foe, { points: pulseDamage, weak: false, by: "stand" }, [nx, 0, nz]), boss ? pulseDamage * 0.5 : 0) : pulseDamage;
    if (foe.health <= 0) {
      fell(w, foe, false, "stand");
      continue;
    }
    if (boss) continue;
    if (!tune.rooted) {
      const k = pulsePush * (tune.heavy ? 0.35 : 1);
      [foe.kx, foe.kz] = [nx * k, nz * k];
    }
    if (!tune.heavy) moodOf(foe, "stagger");
  }
}

function embraceNova(w: World, at: Spot, excludeId?: number): void {
  const { novaRadius, novaDamage } = UPGRADED_SPELLS.embrace;
  for (const foe of [...w.foes]) {
    const [{ boss, takes }, tune] = [FOES[foe.who], tuneOf(foe)];
    const [dx, dz] = [foe.x - at.x, foe.z - at.z];
    const far = Math.hypot(dx, dz);
    if (foe.id === excludeId || foe.mood === "held" || isAloft(foe) || far > novaRadius + tune.radius || Math.abs(foe.y - at.y) > 4) continue;
    const nx = far > 1e-6 ? dx / far : 0;
    const nz = far > 1e-6 ? dz / far : 1;
    foe.health -= takes ? Math.max(takes(w, foe, { points: novaDamage, weak: false, by: "stand" }, [nx, 0, nz]), boss ? novaDamage * 0.5 : 0) : novaDamage;
    if (foe.health <= 0) {
      fell(w, foe, false, "embrace");
      continue;
    }
    if (!boss) moodOf(foe, "stagger");
  }
}

/** One step of whatever is at work. These run on his own time, also while Lucid Sight holds the rest back. */
export function moveCards(w: World): void {
  const { hero } = w;
  if (hero.casting && (hero.casting.t += STEP) >= SPELLS.hand) hero.casting = null;
  if (w.sanctuary) {
    const s = w.sanctuary;
    const kept = [];
    for (const bolt of w.bolts) {
      if (Math.hypot(bolt.x - s.x, bolt.z - s.z) <= s.radius + bolt.r && Math.abs(bolt.y - s.y) <= 3.5) {
        w.events.push({ kind: "bolt", bolt: bolt.kind, what: "broken", x: bolt.x, y: bolt.y, z: bolt.z });
      } else {
        kept.push(bolt);
      }
    }
    w.bolts = kept;
    if ((s.t += STEP) >= s.lasts) w.sanctuary = null;
  }
  const { sight, embrace, angel, stand, blanket, collapse } = w;
  if (sight) {
    const lasts = sight.lasts ?? SPELLS.sight.lasts;
    if (passes(sight.t, STEP, lasts - SPELLS.sight.leave)) w.events.push({ kind: "sight-ends" });
    if ((sight.t += STEP) >= lasts) w.sight = null;
  }
  if (angel) {
    if (passes(angel.t, STEP, SPELLS.angel.lands)) land(w, angel);
    if ((angel.t += STEP) >= SPELLS.angel.lasts) w.angel = null;
  }
  if (stand) {
    if (stand.upgraded && !stand.secondWave && passes(stand.t, STEP, UPGRADED_SPELLS.stand.secondAt)) {
      stand.secondWave = true;
      const { radius, secondDamage, secondPush } = UPGRADED_SPELLS.stand;
      w.events.push({ kind: "stand-wave", x: stand.x, y: stand.y, z: stand.z, radius });
      standBurst(w, stand, radius, secondDamage, secondPush);
    }
    if ((stand.t += STEP) >= SPELLS.stand.lasts) w.stand = null;
  }
  if (blanket) {
    const lasts = blanket.lasts ?? SPELLS.blanket.lasts;
    [blanket.x, blanket.y, blanket.z] = [hero.x, hero.y, hero.z];
    if (blanket.upgraded) {
      const every = UPGRADED_SPELLS.blanket.pulseEvery;
      const nextT = blanket.t + STEP;
      if (nextT < lasts && Math.floor(nextT / every) > Math.floor(blanket.t / every)) {
        blanket.pulseAt = nextT;
        blanketPulse(w);
      }
    }
    if (passes(blanket.t, STEP, lasts - 0.5)) w.events.push({ kind: "blanket-ends" });
    if ((blanket.t += STEP) >= lasts) w.blanket = null;
  }
  if (collapse) {
    const lasts = collapse.lasts ?? SPELLS.collapse.lasts;
    if (collapse.t < SPELLS.collapse.pulls) pullCollapse(w, collapse);
    if (passes(collapse.t, STEP, SPELLS.collapse.pulls)) burstCollapse(w, collapse);
    if (collapse.upgraded && !collapse.aftershocked && passes(collapse.t, STEP, SPELLS.collapse.pulls + UPGRADED_SPELLS.collapse.aftershockDelay)) {
      collapse.aftershocked = true;
      const { aftershockRadius, aftershockDamage, aftershockPush } = UPGRADED_SPELLS.collapse;
      collapseShock(w, collapse, aftershockRadius, aftershockRadius * 0.4, aftershockDamage, aftershockDamage * 0.6, aftershockPush);
    }
    if ((collapse.t += STEP) >= lasts) w.collapse = null;
  }
  if (!embrace) return;
  const foe = w.foes.find(({ id }) => id === embrace.id);
  const extra = embrace.extraId != null ? w.foes.find(({ id }) => id === embrace.extraId) : undefined;
  if (foe && FOES[foe.who].boss) [embrace.x, embrace.y, embrace.z] = [foe.x, foe.y, foe.z];
  if (extra && embrace.extra) [embrace.extra.x, embrace.extra.y, embrace.extra.z] = [extra.x, extra.y, extra.z];
  if (passes(embrace.t, STEP, SPELLS.embrace.closes)) w.events.push({ kind: "closed", x: embrace.x, y: embrace.y, z: embrace.z });
  if (passes(embrace.t, STEP, SPELLS.embrace.bursts)) {
    const up = Boolean(embrace.upgraded);
    if (foe) {
      const bossDmg = up ? BOSS_HUG + UPGRADED_SPELLS.embrace.bossBonus : BOSS_HUG;
      if (FOES[foe.who].boss && foe.health > bossDmg) foe.health -= bossDmg;
      else fell(w, foe, false, "embrace");
    }
    if (extra) fell(w, extra, false, "embrace");
    if (foe || extra) {
      heal(w, up ? UPGRADED_SPELLS.embrace.heals : SPELLS.embrace.heals);
    }
    if (up) embraceNova(w, embrace, embrace.id);
  }
  if ((embrace.t += STEP) >= SPELLS.embrace.lasts) w.embrace = null;
}
