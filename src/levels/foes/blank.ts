import { face, gapTo, go, mayAttack, nearerThan, wayTo } from "../minds";
import {
  ahead, blow, type Bolt, chance, clamp, type Foe, type FoeKind, flatGap, floorAt, headingTo, hurt, inZone, isClear, layZone, leadOn, lob, moodOf, passes, PLAIN, roomTo, sees, smooth, type Spot, tell, throwBolt,
  type World, type Zone,
} from "../world";
import { shapes } from "./blank-shapes";

/**
 * The Blank walks, stops and tilts its head. Whatever its brush touches turns to bare canvas: a stroke across 2.4 m, for
 * which it runs up just as far as he stands off, or from further away a splash of paint in a high bow. The first thing it
 * does is always a stroke. Both leave a white patch that halves the banisher's speed, and that heals the Blank: three
 * times, once it is hurt, it steps into one and fills itself up. So it has to be lured away from its own white, or shot
 * while it stands there.
 *
 * A level may give it `own: { clear: (w, at) => metres }`: how far a place lies outside a greater white of the level, below
 * 0 inside it. It then fills itself up there as well, though the health of that white is the level's own business.
 * A stroke begins with the mood `lunge`, and flicked paint is a bolt with `by: foe.id`: levels count on both.
 */

/** In metres, seconds and points: its rules, its movements and its effects agree on these. */
export const BLANK = {
  /** `out` is the middle of the stroke's patch ahead of it as it hits, `wide` and `deep` half of its size, and `runs` the most that it runs up. */
  stroke: { near: 4.3, windup: 0.75, hits: 0.2, runs: 3.05, brakes: 0.045, lasts: 0.55, out: 0.8, wide: 1.2, deep: 0.5, damage: 11, push: 4.5, rest: 1.1 },
  /** With leave to attack it comes on faster from here on: metres, and metres a second. */
  haste: { from: 8, speed: 3.8 },
  /** `lasts` is the throw and the way back out of it. `r` is what the splash hits, `splash` what it leaves. */
  flick: { near: 4, far: 8, windup: 0.85, lasts: 1.05, waits: 5, weight: 9, r: 0.42, splash: 1, damage: 9, from: [1.02, 0.07, 1.59] },
  patch: { lasts: 5, slows: 0.5 },
  fill: { below: 0.7, rate: 10, most: 12, times: 3, near: 5, reach: 7, begins: 0.35, lasts: 1.6, again: 5 },
  /** The share of a warning after which it no longer turns. */
  aims: 0.7,
  looks: 0.8,
  /** Seconds after a stagger, and after a flinch, for which no shot stops it again. The attack after a stagger cannot be broken either: every other one comes. */
  firm: { stagger: 1.7, flinch: 1 },
} as const;
const { stroke: STROKE, flick: FLICK, patch: PATCH, fill: FILL } = BLANK;

/** The share of its run that it has behind it, by the second of the stroke: at once at full speed, and it stands as the brush hits. */
export function strokeRun(t: number): number {
  const { hits, brakes } = STROKE;
  const slows = clamp(t - (hits - brakes), 0, brakes);
  return (clamp(t, 0, hits - brakes) + slows - (slows * slows) / (2 * brakes)) / (hits - brakes / 2);
}

export interface Blank {
  does: "stroke" | "flick" | "fill";
  /** Seconds until it stops to look, and seconds it has been looking, or null while it walks. */
  walks: number;
  looks: number | null;
  /** Seconds until it may flick again, and how often it may still fill itself up. */
  waits: number;
  fills: number;
  /** Points it has filled up this time, and seconds until it is thirsty again. */
  got: number;
  dry: number;
  /** Where its stroke will lie, and the metres it runs for that. It follows him until the aim ends. */
  mark: (Spot & { turn: number; run: number }) | null;
  /** Its paint in the air. */
  paint: Bolt | null;
  /** Something stood between them as the stroke began, and takes it. */
  covered: boolean;
  clear: ((w: World, at: Spot) => number) | null;
  /** Seconds for which no shot stops it, and what it was doing when one tried to. */
  firm: number;
  /** The next attack goes through: it is its first, or the last one was broken. */
  sure: boolean;
  /** Not one stroke yet: until then it thinks of nothing else. */
  fresh: boolean;
  kept: { mood: Foe["mood"]; t: number; struck: boolean } | null;
}

const isPatch = (zone: Zone): boolean => zone.kind === "blank-patch";
const patchOf = { kind: "blank-patch", warn: 0, lasts: PATCH.lasts, damage: 0, every: null, slows: PATCH.slows } as const;

/** Whether it stands in white, and where the nearest white is that it can fill itself up in. */
const isInWhite = (w: World, { own, ...at }: Foe<Blank>): boolean => w.zones.some((zone) => isPatch(zone) && inZone(zone, at, -0.1)) || (own.clear?.(w, at) ?? 1) < -0.5;
function whiteFor(w: World, foe: Foe<Blank>): Spot | null {
  // What dries before it gets there and has drunk is of no use.
  const patches = w.zones.filter((zone) => isPatch(zone) && Math.abs(zone.y - foe.y) < 0.6 && PATCH.lasts - zone.t > flatGap(zone, foe) / 2.6 + 0.9 && flatGap(zone, foe) < FILL.near);
  const best = patches.sort((a, b) => flatGap(a, foe) - flatGap(b, foe))[0];
  if (best) return best;
  const { clear } = foe.own;
  const far = clear?.(w, foe) ?? Infinity;
  if (!clear || far > FILL.reach) return null;
  // Downhill, to where the great white begins.
  const around = Array.from({ length: 12 }, (_, i) => ahead({ ...foe, heading: (i / 12) * Math.PI * 2 }, 1.2)).filter((at) => isClear(w, [foe.x, foe.y + 0.9, foe.z], [at.x, foe.y + 0.9, at.z]));
  const down = around.map((at) => ({ at, far: clear(w, at) })).sort((a, b) => a.far - b.far)[0];
  return down && down.far < far - 0.3 ? down.at : null;
}

/** Over whatever he hides behind: only a roof or a high wall stops a bow. */
const isOpenAbove = (w: World, foe: Foe): boolean => isClear(w, [foe.x, foe.y + 2.3, foe.z], [w.hero.x, w.hero.y + 2.3, w.hero.z]);

/** It runs just so far that its paint comes down where he stands, and no further than there is room. */
function aims(w: World, foe: Foe<Blank>): void {
  const room = roomTo(w, { ...foe, y: foe.y + 0.6 }, [Math.sin(foe.heading), 0, Math.cos(foe.heading)], STROKE.runs + 1) - blank.tune.radius;
  const run = clamp(Math.min(gapTo(w, foe) - STROKE.out, room), 0, STROKE.runs);
  const at = ahead(foe, run + STROKE.out);
  foe.own.mark = { ...at, y: floorAt(w, { ...at, y: foe.y }), turn: foe.heading, run };
}
/** The brush comes across: whoever stands where the paint will lie is hit, unless something before him takes it. */
function sweep(w: World, foe: Foe<Blank>): void {
  const { hero } = w;
  const { turn, run: _, ...at } = foe.own.mark!;
  blow(w, foe, at);
  const patch = layZone(w, foe, at, { ...patchOf, hw: STROKE.wide, hd: STROKE.deep, turn });
  if (!foe.own.covered && Math.abs(hero.y - foe.y) < 1.4 && inZone({ ...patch, tall: 2, y: hero.y }, hero, 0.28)) foe.struck = hurt(w, STROKE.damage, foe, STROKE.push);
}
/** One slow splash to where he will be, if he goes on as he does. */
function flick(w: World, foe: Foe<Blank>): Bolt {
  const [forth, left, up] = FLICK.from;
  const from = ahead(foe, forth, left, up);
  const seconds = 0.82 + 0.05 * gapTo(w, foe);
  const to = leadOn(w, seconds, 0.55);
  return throwBolt(w, foe, from, lob(from, { ...to, y: to.y + 0.1 }, seconds, FLICK.weight), {
    kind: "blank-paint", damage: FLICK.damage, r: FLICK.r, lasts: seconds + 1.5, weight: FLICK.weight, leaves: { ...patchOf, by: foe.id, r: FLICK.splash },
  });
}

export const blank: FoeKind = {
  tune: {
    ...PLAIN, radius: 0.32, weakRadius: 0.17, faces: 1, health: 120, speed: 2.8, tall: 1.9,
    rise: 1.6, near: STROKE.near, ring: 3.6, windup: STROKE.windup, lunge: STROKE.lasts, lungeSpeed: STROKE.runs / STROKE.hits, reach: STROKE.out + STROKE.deep, damage: STROKE.damage, rest: STROKE.rest,
    flinch: 0.28, stagger: 1.05, kick: 2.6, stops: 0,
  },
  shapes,
  starts(w, foe, { clear = null }) {
    foe.own = { does: "stroke", walks: 1.2 + chance(w), looks: null, waits: 6, fills: FILL.times, got: 0, dry: 0, mark: null, paint: null, covered: false, clear: clear as Blank["clear"], firm: 0, sure: true, fresh: true, kept: null } satisfies Blank;
  },
  danger: ({ mood, t, own }: Foe<Blank>) => (own.does !== "stroke" ? null : mood === "windup" ? STROKE.windup + STROKE.hits - t : mood === "lunge" && t < STROKE.hits ? STROKE.hits - t : null),
  takes(_, foe: Foe<Blank>, { points }) {
    // The stagger comes after this answer, so it goes on from here in its next step.
    if ((foe.own.firm > 0 || (foe.own.sure && (foe.mood === "windup" || foe.mood === "lunge"))) && foe.mood !== "stagger" && foe.mood !== "flinch") foe.own.kept ??= { mood: foe.mood, t: foe.t, struck: foe.struck };
    return points;
  },
  think(w, foe: Foe<Blank>, dt) {
    const { own } = foe;
    const { hero } = w;
    const { tune } = blank;
    const gap = gapTo(w, foe);
    const to = headingTo(foe, hero);
    [foe.vx, foe.vz] = [0, 0];
    if (own.kept && foe.mood !== own.kept.mood) Object.assign(foe, own.kept, { t: own.kept.t + dt });
    own.kept = null;
    own.waits = Math.max(0, own.waits - dt);
    own.firm = Math.max(0, own.firm - dt);
    own.dry = Math.max(0, own.dry - dt);
    if (own.paint && !w.bolts.includes(own.paint)) {
      // Paint that broke on his hat runs down to the floor. (What ends lower than 1.5 m leaves its patch by itself.)
      const at = own.paint;
      const floor = floorAt(w, at, 0.5);
      if (at.y - floor >= 1.5 && at.y - floor < 3 && flatGap(at, hero) < 1) layZone(w, foe, { x: at.x, y: floor, z: at.z }, { ...patchOf, r: FLICK.splash });
      own.paint = null;
    }
    switch (foe.mood) {
      case "rise":
        if (foe.t < tune.rise * 0.5) face(foe, to, dt, 0.1);
        if (foe.t >= tune.rise) moodOf(foe, "chase");
        break;
      case "chase": {
        const seen = sees(w, foe, hero);
        const level = Math.abs(hero.y - foe.y) < 1.4;
        const free = mayAttack(w, foe);
        const white = !own.fresh && own.fills > 0 && own.dry === 0 && foe.health <= tune.health * FILL.below ? (isInWhite(w, foe) ? foe : whiteFor(w, foe)) : null;
        // Hurt, it thinks of its white first, unless he is nearer than that: so he can stand in its way, or lead it off.
        const drinks = white !== null && (white === foe || flatGap(foe, white) < gap);
        const strikes = !drinks && free && level && seen && gap < STROKE.near;
        const flicks = !strikes && !drinks && free && own.waits === 0 && Math.abs(hero.y - foe.y) < 3 && gap > FLICK.near && gap < FLICK.far && foe.t > 0.4 && isOpenAbove(w, foe)
          && !w.foes.some((other) => other !== foe && other.who === "blank" && (other.own as Blank).does === "flick" && other.mood === "windup");
        if (strikes || flicks) {
          own.does = strikes ? "stroke" : "flick";
          own.looks = null;
          moodOf(foe, "windup");
          tell(w, "windup", foe);
          break;
        }
        if (white === foe) {
          own.does = "fill";
          own.fills--;
          own.dry = FILL.again;
          [own.got, own.looks, foe.rests] = [0, null, FILL.lasts];
          moodOf(foe, "rest");
          w.events.push({ kind: "own", what: "blank drinks", x: foe.x, y: foe.y, z: foe.z });
          break;
        }
        const way = wayTo(w, foe);
        if (white) {
          // It never takes its blank face off him, even on the way back.
          face(foe, way, dt, 0.12);
          own.looks = null;
          go(foe, headingTo(foe, white), 1);
          break;
        }
        if (own.looks !== null) {
          own.looks += dt;
          face(foe, way, dt, 0.05);
          if (own.looks < BLANK.looks) break;
          [own.looks, own.walks] = [null, 1.3 + chance(w) * 1.1];
        }
        face(foe, way, dt, 0.14);
        const waits = !free || nearerThan(w, foe) >= 2;
        if (waits && seen) {
          const inward = clamp((gap - tune.ring) * 1.2, -1, 1);
          // Within arm's length of its place it stands and paints.
          if (Math.abs(inward) > 0.35) go(foe, to, inward);
          break;
        }
        own.walks -= dt;
        // An attack that nothing can break is on its mind: until that is done it does not stop to look.
        if (own.walks <= 0 && seen && !own.sure) own.looks = 0;
        else go(foe, way, 1, 0, seen && gap < BLANK.haste.from ? BLANK.haste.speed : tune.speed);
        break;
      }
      case "windup": {
        const { windup } = own.does === "flick" ? FLICK : STROKE;
        if (foe.t < windup * BLANK.aims) {
          face(foe, to, dt, 0.2);
          if (own.does === "stroke") aims(w, foe);
        }
        if (foe.t < windup) break;
        if (own.does === "flick") {
          own.paint = flick(w, foe);
          own.waits = FLICK.waits * (0.8 + 0.5 * chance(w));
          foe.rests = FLICK.lasts;
          moodOf(foe, "rest");
          break;
        }
        const from = ahead(foe, 0, 0, 0.7);
        own.covered = !isClear(w, [from.x, from.y, from.z], [hero.x, hero.y + 0.7, hero.z]);
        own.fresh = false;
        moodOf(foe, "lunge");
        tell(w, "lunge", foe);
        break;
      }
      case "lunge": {
        const run = (own.mark!.run * (strokeRun(foe.t) - strokeRun(foe.t - dt))) / Math.max(dt, 1e-4);
        // It stops short of him, so that nobody ends up inside him.
        if (gap > tune.radius + 0.4) go(foe, foe.heading, 1, 0, run);
        if (passes(foe.t - dt, dt, STROKE.hits)) sweep(w, foe);
        if (foe.t < STROKE.lasts) break;
        foe.rests = foe.struck ? STROKE.rest * 0.8 : STROKE.rest;
        moodOf(foe, "rest");
        break;
      }
      case "rest":
        if (own.does === "fill" && foe.t > FILL.begins && own.got < FILL.most && w.zones.some((zone) => isPatch(zone) && inZone(zone, foe))) {
          const more = Math.min(FILL.rate * dt, FILL.most - own.got, tune.health - foe.health);
          own.got += more;
          foe.health += more;
        }
        if (foe.t < foe.rests) break;
        if (own.does !== "fill") own.sure = false;
        [own.does, own.walks] = ["stroke", 1 + chance(w)];
        moodOf(foe, "chase");
        break;
      case "flinch":
        if (foe.t < tune.flinch) break;
        own.firm = BLANK.firm.flinch;
        moodOf(foe, "chase");
        break;
      case "stagger":
        if (foe.t < tune.stagger) break;
        own.firm = BLANK.firm.stagger;
        [own.looks, own.does, own.sure] = [null, "stroke", true];
        moodOf(foe, "chase");
        break;
      case "held":
    }
  },
  doing({ mood, t, rests, pace, own }: Foe<Blank>) {
    switch (mood) {
      case "held": return { act: "idle", t: null };
      case "chase": return own.looks !== null ? { act: "look", t: own.looks } : { act: Math.hypot(pace.ahead, pace.left) > 0.25 ? "walk" : "idle", t: null };
      case "windup": return { act: own.does === "flick" ? "raise" : "windup", t };
      case "lunge": return { act: "stroke", t };
      case "rest":
        if (own.does === "fill") return { act: "fill", t };
        return own.does === "flick" ? { act: "flick", t } : { act: "rest", t: t + STROKE.rest - rests };
      default: return { act: mood, t };
    }
  },
};
/** 0 dry to 1 full: for the picture, how far it has filled itself up. */
export const filled = (t: number): number => smooth(FILL.begins, FILL.lasts - 0.1, t);
