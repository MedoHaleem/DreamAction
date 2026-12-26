import { type Attack, type BossOwn, type BossPlan, bossDanger, bossDoing, bossMind, bossOwn, bossTakes } from "../boss";
import { face, gapTo } from "../minds";
import { ahead, aimAt, blow, type Foe, type FoeKind, headingTo, inZone, layZone, leadOn, passes, PLAIN, throwBolt, type World } from "../world";
import { shapes } from "./scream-shapes";

/** The last note of each phrase hangs in the air while the throat stays open. */
export const SCORE = {
  aria: { seconds: 3.25, warn: 1.38 },
  glass: { seconds: 3.2, warn: 1.25 },
  peal: { seconds: 3.9, warn: 1.45 },
  trill: { seconds: 4.3, warn: 1.16, every: 0.68 },
  hush: { seconds: 3.65, warn: 1.68 },
  coda: { seconds: 4.5, warn: 1.42, echo: 2.74 },
} as const;
export const RISE = 3.1;
export const STAGGER = 2.7;
export const DEATH = 5.2;

interface Voice extends BossOwn {
  heard: Record<string, number>;
  due: number | null;
  cross: { x: number; y: number; z: number; heading: number };
}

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

// Step in or out of the dark band. A dive or a blanket keeps the cards, a shot at the jewel gives them back.
const hush: Attack<Voice> = {
  ...SCORE.hush, from: 1,
  step(w, foe, at, dt) {
    if (passes(at - dt, dt, 0.42)) {
      const middle = gapTo(w, foe);
      const width = 1.75 + 0.32 * foe.own.phase;
      layZone(w, foe, foe, {
        kind: "scream-hush", r: middle + width, inner: Math.max(0, middle - width),
        warn: SCORE.hush.warn - at, lasts: 0.26, damage: 17,
      });
    }
    if (passes(at - dt, dt, SCORE.hush.warn)) blow(w, foe, ahead(foe, 0.8, 0, 3));
  },
};

// A clash of crossed staves. The echo falls on the gaps: come back to the first mark.
const coda: Attack<Voice> = {
  ...SCORE.coda, from: 2,
  step(w, foe, at, dt) {
    const { warn, echo } = SCORE.coda;
    const mark = foe.own.cross;
    if (passes(at - dt, dt, 0.36)) {
      [mark.x, mark.y, mark.z, mark.heading] = [w.hero.x, foe.y, w.hero.z, foe.heading];
      for (const side of [-1, 1]) {
        const turn = mark.heading + side * Math.PI / 4;
        layZone(w, foe, mark, { kind: "scream-cross", hw: 1.04, hd: 16, turn, warn: warn - at, lasts: 0.2, damage: 20 });
      }
    }
    if (passes(at - dt, dt, warn)) {
      blow(w, foe);
      for (const side of [-1, 1]) {
        const turn = mark.heading + side * Math.PI / 4;
        const line = { ...mark, heading: turn };
        for (const offset of [-3.7, 3.7]) {
          layZone(w, foe, ahead(line, 0, offset), { kind: "scream-echo", hw: 1.68, hd: 16, turn, warn: echo - at, lasts: 0.2, damage: 15 });
        }
      }
    }
    if (passes(at - dt, dt, echo)) blow(w, foe);
  },
};

const attacks = { aria, glass, peal, trill, hush, coda };
const phrases = Object.entries(attacks);
// Shuffle within a movement, without repeating a phrase before all the others have sounded.
for (const [name, attack] of phrases) {
  attack.may = (_, { own }) => phrases.every(([other, { from = 0 }]) =>
    own.phase < from || other === own.last || (own.heard[other] ?? 0) >= (own.heard[name] ?? 0));
}
const plan: BossPlan<Voice> = {
  attacks, keeps: 8, pause: [0.92, 0.62, 0.38], turns: 0.085, falters: 1250, hide: 0.56,
};

function silence(w: World, foe: Foe): void {
  w.zones = w.zones.filter((zone) => zone.by !== foe.id);
  w.bolts = w.bolts.filter((bolt) => bolt.by !== foe.id);
  w.hero.bound = 0;
}

export const scream: FoeKind = {
  tune: {
    ...PLAIN, radius: 1.58, weakRadius: 0.36, faces: 1, health: 4650, speed: 2.3, rise: RISE,
    near: 28, stagger: STAGGER, tall: 5.6, heavy: true, kick: 0, damage: 17,
  },
  shapes,
  boss: { title: "Silent Scream", marks: [0.68, 0.36], ends: DEATH },
  starts: (_, foe, own) => void (foe.own = { ...bossOwn(own), heard: {}, due: null, cross: { ...foe.home, heading: foe.heading } } satisfies Voice),
  think(w, foe: Foe<Voice>, dt) {
    const { own, attack } = foe;
    if (attack && (attack !== "aria" || foe.at < 0.38 || foe.at > 2)) face(foe, headingTo(foe, w.hero), dt, 0.065);
    bossMind(w, foe, dt, plan);
    if (!attack && foe.attack) own.heard[foe.attack] = (own.heard[foe.attack] ?? 0) + 1;
    own.due = foe.attack === "glass" || foe.attack === "peal" ? null : bossDanger(foe, plan);
    for (const zone of w.zones) {
      if (zone.by !== foe.id) continue;
      if (zone.kind === "scream-hush" && zone.hit === 0 && !w.blanket) w.hero.bound = Math.max(w.hero.bound, 3.25);
      if (zone.hit !== null) continue;
      if (zone.grows) {
        const arrives = (gapTo(w, foe) - zone.r! - 0.15) / zone.grows;
        own.due = arrives >= 0 ? arrives : null;
      }
      else if (zone.warn > zone.t && inZone(zone, w.hero, 0.2)) own.due = Math.min(own.due ?? Infinity, zone.warn - zone.t);
    }
  },
  takes(w, foe, hit) {
    if (hit.weak) w.hero.bound = 0;
    const down = foe.mood === "stagger";
    const damage = bossTakes(w, foe, hit, plan);
    if (!down && foe.mood === "stagger") silence(w, foe);
    return damage;
  },
  doing: bossDoing,
  danger: (foe) => (foe.own as Voice).due,
  falls: silence,
};
