import { kindOf } from "../bars";
import { deal } from "../blows";
import { clamp, FETCHES, hurt, isClear, isLeftBy, layZone, passes, smooth, turnTo } from "../world";
import { BREATH, BRIDGE, CHANGES, CLOTHS, PLANK, PLATE, plankId, RIM, SCALE, stairAt, TOP, TRUMPETS, TURRET } from "./opera-above";
import { DEG, round } from "./opera-draft";
import { S } from "./opera-plan";
import { foeOf, isDone, isOn, type Opera, say, silence } from "./opera-tools";

/** What the third detour does: a scale of pipes across the stair, trumpets on the rim, scenery that comes and goes, planks that fall, a counterweight. */
export interface Above {
  /** Seconds of the scale that is played now. */
  scale: number;
  /** Seconds since the scale broke off for the one chord; null before. */
  chord: number | null;
  /** Seconds until the next trumpet, and how many there have been. */
  wait: number;
  blows: number;
  /** Seconds since the scenery last changed, and how often it has. */
  change: number;
  changes: number;
  /** Of each plank whether he has stood on it, the seconds since he left it, and since it fell. */
  planks: { stood: boolean; left: number | null; gone: number | null }[];
  /** The plank whose rope the Lustre is cutting. */
  aims: number | null;
  /** Seconds for which the counterweight has been going down; null before. */
  sinks: number | null;
}
const whole = (): Above["planks"] => BRIDGE.planks.map(() => ({ stood: false, left: null, gone: null }));

export function openAbove(w: Opera): Above {
  const down = isDone(w, "counterweight");
  if (down) w.movers.plate!.now.y = PLATE.foot;
  return { scale: 0, chord: isDone(w, "all-stops") ? CHORD.rests : null, wait: 2.5, blows: 0, change: 0, changes: 0, planks: whole(), aims: null, sinks: down ? PLATE.seconds : null };
}

/** Seconds until all the mouths draw breath together, for how long they do, and until the scale begins again. */
const CHORD = { after: 0.9, warn: 1.9, rests: 4.6 } as const;
/** Pipe after pipe opens its mouth across the stair, from the bottom to the top. */
function playScale(w: Opera, dt: number): void {
  const own = w.own.above;
  if (w.s < S.turret + 9 || w.s > S.rimIn - 3) return void (own.scale = 0);
  const { degs, each, rests, warn, lasts, damage, hd } = SCALE;
  const opens = (deg: number, warned: number): void => {
    const y = stairAt(deg);
    layZone(w, null, round(TURRET, 7, deg, y), { kind: "scale", warn: warned, lasts, damage, hw: 2.5, hd, turn: deg * DEG - Math.PI / 2, tall: 2.2, push: 4 });
    say(w, "scale-warn", round(TURRET, 9.4, deg, y + 1));
  };
  if (isOn(w, "all-stops") && (own.chord ?? 0) < CHORD.rests) {
    own.chord = (own.chord ?? 0) + dt;
    if (passes(own.chord - dt, dt, CHORD.after)) {
      for (const deg of degs) opens(deg, CHORD.warn);
      say(w, "chord", round(TURRET, 5, 520, stairAt(520) + 2));
    }
    return void (own.scale = 0);
  }
  degs.forEach((deg, i) => {
    if (passes(own.scale - dt, dt, i * each)) opens(deg, warn);
  });
  own.scale += dt;
  if (own.scale >= degs.length * each + rests) own.scale = 0;
}

/** A trumpet blows across the rim, inwards. Whoever stands behind a rib feels nothing of it. */
function blowTrumpets(w: Opera, dt: number): void {
  const own = w.own.above;
  const { hero } = w;
  const { every, warn, lasts, damage, points, half } = BREATH;
  for (const zone of w.zones) {
    if (zone.kind !== "trumpet" || !passes(zone.t - dt, dt, zone.warn)) continue;
    const deg = TRUMPETS[zone.by + 10]!;
    const mouth = round(RIM, 26.6, deg, TOP + 1.3);
    const inIt = (one: { x: number; y: number; z: number }): boolean =>
      Math.abs(one.y - TOP) < 3 && Math.abs(turnTo(Math.atan2(one.x - RIM.x, one.z - RIM.z), deg * DEG)) < half * DEG && isClear(w, [mouth.x, mouth.y, mouth.z], [one.x, one.y + 1, one.z]);
    const [px, pz] = [-Math.sin(deg * DEG) * 7, -Math.cos(deg * DEG) * 7];
    if (inIt(hero) && hurt(w, damage, mouth)) [hero.kx, hero.kz] = [px, pz];
    for (const foe of [...w.foes]) {
      if (foe.mood === "rise" || !inIt(foe)) continue;
      // Whoever flies has nothing to hold on to.
      const flies = kindOf(foe).tune.flies;
      deal(w, foe, "mass", { points: flies ? points * 1.6 : points, way: [px, 0, pz], push: flies ? 11 : 6 });
    }
  }
  if (!isOn(w, "trumpets")) return void (own.wait = 2.5);
  if ((own.wait -= dt) > 0) return;
  own.wait = every;
  const his = Math.atan2(hero.x - RIM.x, hero.z - RIM.z);
  const near = TRUMPETS.map((deg, i) => ({ i, off: Math.abs(turnTo(his, deg * DEG)) })).sort((a, b) => a.off - b.off);
  // The nearest one, and every other time its neighbour with it.
  for (const { i } of near.slice(0, own.blows++ % 2 ? 2 : 1)) {
    const deg = TRUMPETS[i]!;
    const zone = layZone(w, null, round(RIM, RIM.mid, deg, TOP), { kind: "trumpet", warn, lasts, damage: 0, hw: 3, hd: 2.3, turn: deg * DEG - Math.PI / 2, tall: 2.6 });
    zone.by = i - 10;
    say(w, "trumpet-warn", round(RIM, 26.6, deg, TOP + 1.3));
  }
}

/** Scenery is let down and flown by turns, right through the fight. */
function changeScene(w: Opera, dt: number): void {
  const own = w.own.above;
  if (!isOn(w, "scene-change")) return;
  const { every, warn } = CHANGES;
  if (passes(own.change, dt, every - warn)) say(w, "change-warn", CLOTHS[1]!.z ? { x: -18, y: TOP + 3, z: 338 } : w.hero);
  if ((own.change += dt) < every) return;
  own.change = 0;
  own.changes++;
  for (const [i, { id }] of CLOTHS.entries()) if ((i + own.changes) % 2) w.off.add(id);
  else w.off.delete(id);
  say(w, "change", { x: -18, y: TOP + 3, z: 338 });
}

/** As long as the Lustre hangs there, rope after rope gives way: the one it cuts, and the one he has just left. Whoever fell begins the bridge again, whole. */
function dropPlanks(w: Opera, dt: number): void {
  const own = w.own.above;
  const { hero } = w;
  if (w.s < S.flies || w.s > S.weight + 1) return;
  if (isDone(w, "ropes")) silence(w, "ropes");
  const on = hero.on?.id;
  if (hero.on?.tag === "paint" && own.planks.some(({ gone }) => gone !== null)) {
    own.planks = whole();
    for (let i = 0; i < BRIDGE.planks.length; i++) w.off.delete(plankId(i));
    say(w, "bridge-whole", { x: 0, y: TOP, z: BRIDGE.z });
  }
  const lustre = foeOf(w, "lustre", "ropes");
  if (lustre && (lustre.own.cuts === null || (own.aims !== null && own.planks[own.aims]!.gone !== null))) {
    // Its crystal has struck: that rope is cut, and it goes for the next one.
    if (lustre.own.cuts === null && own.aims !== null && own.planks[own.aims]!.gone === null) own.planks[own.aims]!.left = PLANK.holds;
    const under = BRIDGE.planks.findIndex((_, i) => on === plankId(i));
    own.aims = under >= 0 ? under : null;
    lustre.own.cuts = under >= 0 ? { x: BRIDGE.planks[under]!, y: TOP, z: BRIDGE.z } : null;
  } else if (!lustre) own.aims = null;
  own.planks.forEach((plank, i) => {
    if (plank.gone !== null) return void (plank.gone += dt);
    const cut = plank.left !== null && plank.left >= PLANK.holds;
    if (!cut) {
      if (!lustre) return void (plank.left = null);
      if (on === plankId(i)) [plank.stood, plank.left] = [true, null];
      else if (plank.stood) plank.left = (plank.left ?? 0) + dt;
      if ((plank.left ?? 0) < PLANK.holds) return;
    }
    plank.gone = 0;
    w.off.add(plankId(i));
    if (on === plankId(i)) hero.on = null;
    say(w, "plank", { x: BRIDGE.planks[i]!, y: TOP, z: BRIDGE.z });
  });
}
/** How much longer a plank holds, 1 to 0: for the picture, which lets it shake. */
export const holdOf = ({ left }: Above["planks"][number]): number => clamp(1 - (left ?? 0) / PLANK.holds, 0, 1);

function sink(w: Opera, dt: number): void {
  const own = w.own.above;
  const { x, z, hw, hd, top, foot, seconds } = PLATE;
  if (own.sinks === null) {
    const { hero } = w;
    if (!isOn(w, "counterweight") || hero.on?.mover !== "plate" || Math.max(Math.abs(hero.x - x) / hw, Math.abs(hero.z - z) / hd) > 0.8) return;
    own.sinks = 0;
    say(w, "plate", { x, y: top, z });
  }
  if (own.sinks >= seconds) return;
  // Whoever has stepped off again as it set off is fetched.
  const left = isLeftBy(w, ["plate"], { x, y: top, z }, { x, y: foot, z });
  own.sinks = left ? Math.max(0, own.sinks - dt * FETCHES) : own.sinks + dt;
  const k = clamp(own.sinks / seconds, 0, 1);
  w.movers.plate!.now.y = top + (foot - top) * (k * 0.6 + smooth(0, 1, k) * 0.4);
  if (left && k === 0) own.sinks = null;
  if (k < 1) return;
  w.flags.add("counterweight");
  say(w, "lift-stops", { x, y: foot, z });
}

/** An angel that he has come up to wakes, even if a rib stands between them: nobody is left hanging behind him. */
function wakeAngels(w: Opera): void {
  if (!isOn(w, "angels")) return;
  const degOf = (at: { x: number; z: number }): number => (Math.atan2(at.x - RIM.x, at.z - RIM.z) / DEG + 360) % 360;
  for (const foe of w.foes) if (foe.who === "eyewall" && foe.own.hangs && foe.mood !== "rise" && degOf(w.hero) > degOf(foe) - 14) foe.own.hangs = false;
}

export function playAbove(w: Opera, dt: number): void {
  if (w.s < S.third || w.s > S.stage) return;
  wakeAngels(w);
  playScale(w, dt);
  blowTrumpets(w, dt);
  changeScene(w, dt);
  dropPlanks(w, dt);
  sink(w, dt);
}
