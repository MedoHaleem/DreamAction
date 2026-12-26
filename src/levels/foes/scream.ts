import { breakBar, isBetween } from "../bars";
import { type Attack, type BossPlan, bossDanger, bossDoing, bossMind, bossOwn, bossTakes } from "../boss";
import { face, gapTo } from "../minds";
import { ahead, aimAt, blow, type Foe, type FoeKind, type FoeTune, headingTo, inZone, layZone, leadOn, passes, PLAIN, sees, throwBolt } from "../world";
import { CADENZA, finale, flares, quieten } from "./scream-finale";
import { shapes } from "./scream-shapes";
import { silence, type Voice } from "./scream-voice";

/** The last note of each phrase hangs in the air while the throat stays open. */
export const SCORE = {
  aria: { seconds: 3.25, warn: 1.38 },
  glass: { seconds: 3.2, warn: 1.25 },
  peal: { seconds: 3.9, warn: 1.45 },
  trill: { seconds: 4.3, warn: 1.16, every: 0.68 },
  hush: { seconds: 3.65, warn: 1.68 },
} as const;
export const RISE = 3.1;
export const STAGGER = 2.7;
export const DEATH = 5.2;
const HUSH = 17;

const aria: Attack<Voice> = {
  ...SCORE.aria,
  step(w, foe, at, dt) {
    if (passes(at - dt, dt, 0.38)) {
      foe.heading = headingTo(foe, w.hero);
      const lanes = foe.own.phase;
      for (let i = -lanes; i <= lanes; i++) {
        layZone(w, foe, ahead(foe, 16, i * 5.5), {
          kind: "scream-aria", hw: i ? 0.82 : 1.55, hd: 16, turn: foe.heading, tall: 3,
          warn: SCORE.aria.warn - at, lasts: 0.54, damage: 19, push: 6,
        });
      }
    }
    if (passes(at - dt, dt, SCORE.aria.warn)) blow(w, foe, ahead(foe, 1.25, 0, 3.65));
  },
};

// A fan of splintered glass. The large note at its centre can be shot out of the chord.
const glass: Attack<Voice> = {
  ...SCORE.glass,
  step(w, foe, at, dt) {
    if (!passes(at - dt, dt, SCORE.glass.warn)) return;
    const from = ahead(foe, 1.2, 0, 3.7);
    blow(w, foe, from);
    const far = gapTo(w, foe);
    const led = leadOn(w, Math.min(0.45, far / 17), 0.55);
    const turn = headingTo(from, led);
    const notes = 2 + foe.own.phase;
    for (let i = -notes; i <= notes; i++) {
      const angle = turn + i * 0.225;
      const to = { x: from.x + Math.sin(angle) * (far - 1.2), y: led.y + 0.95, z: from.z + Math.cos(angle) * (far - 1.2) };
      throwBolt(w, foe, from, aimAt(from, to, 15 + foe.own.phase), {
        kind: "scream-glass", r: i ? 0.27 : 0.44, damage: i ? 13 : 17, health: i ? null : 10, push: 4,
      });
    }
  },
};

const peal: Attack<Voice> = {
  ...SCORE.peal,
  step(w, foe, at, dt) {
    if (!passes(at - dt, dt, SCORE.peal.warn)) return;
    blow(w, foe);
    layZone(w, foe, foe, {
      kind: "scream-peal", r: 1.75, inner: 0.8, grows: 11 + foe.own.phase, warn: 0,
      lasts: 2.6, damage: 16, push: 7,
    });
  },
};

const trill: Attack<Voice> = {
  ...SCORE.trill,
  step(w, foe, at, dt) {
    for (let i = 0; i < 3; i++) {
      const note = SCORE.trill.warn + SCORE.trill.every * i;
      if (passes(at - dt, dt, note - 0.94)) {
        const target = leadOn(w, 0.3);
        target.y = foe.y;
        layZone(w, foe, target, {
          kind: "scream-trill", r: 1.65 + 0.13 * foe.own.phase, warn: note - at, lasts: 0.18, damage: 13,
        });
      }
      if (passes(at - dt, dt, note)) blow(w, foe, ahead(foe, 1, 0, 3.85));
    }
  },
};

// Step in or out of the dark band, or behind painted scenery: her silence needs to see him. A dive or a blanket keeps the cards, a shot at the jewel gives them back.
const hush: Attack<Voice> = {
  ...SCORE.hush,
  step(w, foe, at, dt) {
    if (passes(at - dt, dt, 0.42)) {
      const middle = gapTo(w, foe);
      const width = 1.75 + 0.32 * foe.own.phase;
      layZone(w, foe, foe, {
        kind: "scream-hush", r: middle + width, inner: Math.max(0, middle - width),
        warn: SCORE.hush.warn - at, lasts: 0.26, damage: HUSH,
      });
    }
    if (passes(at - dt, dt, SCORE.hush.warn)) blow(w, foe, ahead(foe, 0.8, 0, 3));
  },
};

const attacks = { aria, glass, peal, trill, hush };
const phrases = Object.entries(attacks);
// Shuffle within a movement, without repeating a phrase before all the others have sounded.
for (const [name, attack] of phrases) {
  attack.may = (_, { own }) => phrases.every(([other]) => other === own.last || (own.heard[other] ?? 0) >= (own.heard[name] ?? 0));
}
/** What the whole house has seen of her: the voice above a robe of petals. */
const recital: BossPlan<Voice> = {
  attacks, keeps: 8, pause: [0.9, 0.72], turns: 0.085, falters: 550, hide: 0.52, breaks: finale.breaks!,
};
const planOf = (foe: Foe<Voice>): BossPlan<Voice> => (foe.own.form ? finale : recital);

const tune: FoeTune = {
  ...PLAIN, radius: 1.58, weakRadius: 0.36, faces: 1, health: 1750, speed: 2.3, rise: RISE,
  near: 28, stagger: STAGGER, tall: 5.6, heavy: true, kick: 0, damage: 17,
};

export const scream: FoeKind = {
  tune, shapes,
  boss: {
    title: "Silent Scream", marks: [0.5], ends: DEATH,
    bars: [
      { title: "Silent Scream", health: tune.health, marks: [0.5] },
      { title: "Silent Scream — Final Cadenza", health: 2100, marks: [0.66, 0.33], tune: { ...tune, health: 2100, speed: 3.1 }, secret: true },
    ],
    turned: (_, foe) => void Object.assign(foe.own, { heard: {}, due: null, calls: false, flare: null }),
  },
  starts: (_, foe, own) => void (foe.own = { ...bossOwn(own), heard: {}, due: null, calls: false, flare: null, cross: { ...foe.home, heading: foe.heading } } satisfies Voice),
  think(w, foe: Foe<Voice>, dt) {
    const { own, attack } = foe;
    // On trial with a phrase of her last form she loses the first one at once.
    if (own.only !== null && own.only in CADENZA && !own.form && !isBetween(foe) && foe.mood !== "rise") breakBar(w, foe);
    if (attack && !own.form && (attack !== "aria" || foe.at < 0.38 || foe.at > 2)) face(foe, headingTo(foe, w.hero), dt, 0.065);
    const plan = planOf(foe);
    bossMind(w, foe, dt, plan);
    if (!attack && foe.attack) own.heard[foe.attack] = (own.heard[foe.attack] ?? 0) + 1;
    own.due = foe.attack === "glass" || foe.attack === "peal" ? null : bossDanger(foe, plan);
    for (const zone of w.zones) {
      if (zone.by !== foe.id) continue;
      if (zone.kind === "scream-hush") {
        if (zone.hit === null) zone.damage = sees(w, foe, w.hero, 3) ? HUSH : 0;
        else if (zone.hit === 0 && !w.blanket) w.hero.bound = Math.max(w.hero.bound, 3.25);
      }
      if (zone.hit !== null || zone.damage === 0) continue;
      if (zone.grows) {
        const arrives = (gapTo(w, foe) - zone.r! - 0.15) / zone.grows;
        own.due = arrives >= 0 ? arrives : null;
      }
      else if (zone.warn > zone.t && inZone(zone, w.hero, 0.2)) own.due = Math.min(own.due ?? Infinity, zone.warn - zone.t);
    }
  },
  takes(w, foe: Foe<Voice>, hit) {
    if (hit.weak) w.hero.bound = 0;
    const down = foe.mood === "stagger";
    const flare = hit.weak && flares(foe);
    const damage = bossTakes(w, foe, hit, planOf(foe)) * (flare ? 1.5 : 1);
    if (flare) quieten(w, foe);
    if (!down && foe.mood === "stagger") silence(w, foe);
    return damage;
  },
  doing(foe: Foe<Voice>) {
    const now = bossDoing(foe);
    return foe.own.form ? { ...now, act: LAST[now.act] ?? now.act } : now;
  },
  danger: (foe) => (foe.own as Voice).due,
  falls: silence,
};
/** Her last form has a body of its own, and so these acts have names of their own. */
const LAST: Readonly<Record<string, string>> = { idle: "float", walk: "glide", stagger: "falter" };
