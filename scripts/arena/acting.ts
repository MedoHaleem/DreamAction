import { type Hero, HERO, type V3 } from "../../src/arena/banisher";
import type { WeaponName } from "../../src/arena/weapons";
import { ease, turnTo } from "../../src/ui/campaign/town/motion";
import type { Body, HandPlace } from "../../src/ui/campaign/town/pose";
import { smoothstep } from "../../src/ui/campaign/town/sdf";
import { Spring } from "./spring";

/**
 * How the banisher carries himself: weight, breath, nerves, recoil, blows and his fall. It only says what the body does on
 * top of the pose (`Body` in `pose.ts`) and how far the gun lags behind; where the hands go is in `handling.ts`, where the
 * feet stand in `footing.ts`. All of it is set by eye.
 */

/** Seconds without a shot, a blow or an aim after which he lowers his gun, and how long that takes to show. */
const CALMS = { after: 3.2, half: 0.22, alert: 0.028 } as const;
/** How far his hips and shoulders turn to his right behind the gun, in radians: shoulder guns need more of it. */
export const BLADE = 0.4;
/** Seconds from one little habit to the next. */
const HABIT = 7.5;
/** Health lost at less than this a second, with nothing that struck him, is a drain and no blow; and how hard it makes him wince, short of shutting his eyes. */
const DRAIN = { under: 60, winces: 0.5 } as const;
/** What a shot does to him, next to the revolver's: how far he is thrown back, and to the side of the gun. */
const HEFT: Readonly<Record<WeaponName, { back: number; turn: number; climb: number }>> = {
  lamplighter: { back: 1, turn: 1, climb: 1 },
  crescent: { back: 2.7, turn: 2.6, climb: 2 },
  telescope: { back: 2.4, turn: 2.2, climb: 1.5 },
  nightlight: { back: 0.3, turn: 0.28, climb: 0.22 },
  toy: { back: 2.9, turn: 1.9, climb: 1.8 },
  mirror: { back: 0.9, turn: 1.1, climb: 0.7 },
};
/** Seconds of the fall: his knees give, meet the ground, and he goes over and lies. */
export const FALL = { gives: 0.14, knees: 0.6, tips: 1.12, lies: 1.68, done: 2.1 } as const;

const TAU = Math.PI * 2;
const mix = (a: number, b: number, k: number): number => a + (b - a) * k;
const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));
const bump = (from: number, top: number, to: number, t: number): number => smoothstep(from, top, t) * (1 - smoothstep(top, to, t));
/** Slow, uneven and never the same twice. */
const drift = (t: number, seed: number): number => Math.sin(t * 0.61 + seed) * 0.5 + Math.sin(t * 1.07 + seed * 2.3) * 0.32 + Math.sin(t * 1.93 + seed * 4.1) * 0.18;
/** The same number for the same whole number, 0..1. */
const chance = (n: number): number => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

export interface ActingInput {
  /** The drawn yaw of his aim. */
  yaw: number;
  time: number;
  dt: number;
  kick: number;
  kickLeft: number;
  sprint: number;
  stride: number;
  /** Seconds of this reload in the weapon's own time, or null, and how long that takes. */
  reload: number | null;
  /** How far his hands are at it, 0..1. */
  loading: number;
  /** 1 while he stands still. */
  still: number;
  /** 0 hands the body back to somebody else: a dive, or a scene. */
  weight: number;
  heavy: WeaponName;
}

export interface Acting {
  body: Body;
  /** Turns the gun and both hands about his shoulders: up, to his left, and tips it onto its right side. */
  gun: V3;
  /** Moves both hands: left, up, forward. */
  shift: V3;
  /** 0 has the gun up, 1 carries it low. */
  calm: number;
  /** 0..1, how far he looks along the barrel. */
  sight: number;
  /** What his left hand does with nothing else to do, 0..1: at his hat, or on his ribs. */
  hat: number;
  ribs: number;
  face: { blink: number; mouth: number; browLift: number; gaze: { x: number; y: number } };
  /** What the coat trails by, in metres. */
  drag: { x: number; z: number };
  /** Seconds since he fell, or null. */
  fallen: number | null;
}

const still: Body = { at: [0, 0, 0], hips: [0, 0, 0], chest: [0, 0, 0], head: [0, 0, 0], shrug: [0, 0] };

export interface Actor {
  update(hero: Hero, input: ActingInput): Acting;
  /** Something struck him from this place. Without it a blow is read off his health, if he loses much at once, and comes from where he is thrown away from. */
  struck(from: { x: number; z: number }): void;
  /** His feet came down hard, 0..1. */
  landed(hard: number): void;
}

export function createActor(): Actor {
  const lean = { ahead: new Spring(1.9, 0.5), left: new Spring(1.9, 0.5) };
  const coat = { x: new Spring(1.7, 0.34), z: new Spring(1.7, 0.34) };
  const blow = { pitch: new Spring(2.3, 0.42), roll: new Spring(2.3, 0.42), yaw: new Spring(2.6, 0.45), head: new Spring(3.1, 0.35), nod: new Spring(3.1, 0.35), gun: new Spring(2.4, 0.5) };
  const shot = { back: new Spring(4.6, 0.55), turn: new Spring(4.2, 0.55), climb: new Spring(5.2, 0.45), side: new Spring(4.4, 0.4), nod: new Spring(5.5, 0.5) };
  const lag = { yaw: new Spring(3.4, 0.5), pitch: new Spring(3.6, 0.55), chest: new Spring(2.4, 0.6) };
  const sink = new Spring(2.6, 0.45);
  let [calm, quiet, sight, effort, breath, weight, wounded] = [0, 0, 0, 0, 0, 1, 0];
  let [lastYaw, lastPitch, lastKick, lastLeft, health]: [number | null, number, number, number, number] = [null, 0, 0, 0, HERO.health];
  let fell: number | null = null;
  let grimace = 0;
  let told: { x: number; z: number } | null = null;
  let shots = 0;

  return {
    struck: ({ x, z }) => void (told = { x, z }),
    landed: (hard) => sink.hit(-0.05 - 0.11 * hard),
    update(hero, { yaw, time, dt, kick, kickLeft, sprint, stride, reload, loading, still: stands, weight: wanted, heavy }) {
      const speed = Math.hypot(hero.vx, hero.vz);
      const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
      const local = (x: number, z: number): [left: number, ahead: number] => [x * c - z * s, x * s + z * c];
      const heft = HEFT[heavy];

      // ---- What happened since the last picture.
      const lost = health - hero.health;
      // What eats at him takes a little in every step. Each of those as a blow would pile up until he is bent double.
      const drains = !told && lost > 0 && lost / Math.max(dt, 1 / 60) < DRAIN.under;
      if (drains) [grimace, quiet] = [Math.max(grimace, DRAIN.winces), 0];
      else if (lost > 0.01) {
        const thrown = hero as Hero & { kx?: number; kz?: number };
        const from = told ? { x: hero.x - told.x, z: hero.z - told.z } : { x: thrown.kx ?? 0, z: thrown.kz ?? 0 };
        const far = Math.hypot(from.x, from.z);
        const [left, ahead] = far > 0.01 ? local(from.x / far, from.z / far) : [0, -1];
        const hard = clamp(lost / 16, 0.45, 1.5);
        blow.pitch.hit(ahead * 0.55 * hard);
        blow.roll.hit(-left * 0.5 * hard);
        blow.yaw.hit((left >= 0 ? -1 : 1) * (0.24 + 0.3 * Math.abs(left)) * hard);
        // The head stays behind at first and is then thrown the same way.
        blow.nod.hit(-ahead * 0.42 * hard);
        blow.head.hit(left * 0.45 * hard);
        blow.gun.hit(0.5 * hard);
        sink.hit(-0.1 * hard);
        [grimace, quiet] = [1, 0];
        effort = Math.min(1, effort + 0.3);
      }
      told = null;
      health = hero.health;
      if (hero.health > 0) fell = null;
      else fell ??= time;

      const fresh = Math.max(kick - lastKick, 0);
      const freshLeft = Math.max(kickLeft - lastLeft, 0);
      [lastKick, lastLeft] = [kick, kickLeft];
      if (fresh > 0.15 || freshLeft > 0.15) {
        shots++;
        const side = freshLeft > fresh ? 1 : -1;
        const steady = 1 - 0.35 * sight;
        shot.back.hit(0.062 * heft.back * steady);
        shot.turn.hit(side * 0.045 * heft.turn * steady);
        shot.climb.hit(0.1 * heft.climb * steady);
        shot.side.hit((chance(shots) - 0.35) * 0.05 * heft.climb * steady);
        shot.nod.hit(0.035 * heft.back * steady);
        // The shot leaves from where he aims, however low he carried the gun.
        [quiet, calm] = [0, 0];
      }

      // ---- His nerves: alert, calm again, out of breath, hurt.
      const busy = hero.aiming || hero.cool > 0 || kick > 0.05 || hero.reloading > 0 || hero.casting !== null || hero.drawing > 0 || hero.diving !== null || hero.dodging !== null;
      quiet = busy ? 0 : quiet + dt;
      const calms = quiet > CALMS.after && sprint < 0.5;
      calm = ease(calm, calms ? 1 : 0, calms ? CALMS.half : CALMS.alert, dt);
      sight = ease(sight, hero.aiming && hero.reloading <= 0 && sprint < 0.3 ? 1 : 0, 0.055, dt);
      const works = clamp(sprint * 0.9 + (hero.diving ? 0.8 : 0) + (speed > 3 ? 0.35 : 0), 0, 1);
      effort = ease(effort, works, works > effort ? 1.6 : 2.6, dt);
      wounded = ease(wounded, smoothstep(0.42, 0.15, hero.health / HERO.health), 0.4, dt);
      const pants = Math.max(effort, wounded * 0.7);
      breath += dt * mix(1.5, 4.6, pants);
      // In is quicker than out.
      const air = Math.sin(breath - 0.35 * Math.cos(breath)) * mix(1, 2.7, pants) * (1 - 0.6 * sight);
      weight = ease(weight, wanted, 0.05, dt);

      // ---- Weight: he leans into a start, is carried on by a stop, and banks when he goes sideways.
      const [vl, va] = local(hero.vx, hero.vz);
      const [toLeft, toAhead] = [vl - lean.left.step(vl, dt), va - lean.ahead.step(va, dt)];
      const pull = { ahead: clamp(toAhead * 0.042, -0.24, 0.2), left: clamp(toLeft * 0.04, -0.2, 0.2) };

      // ---- The gun is heavy: it follows the aim a moment late.
      const turned = lastYaw === null || dt <= 0 ? 0 : clamp(turnTo(lastYaw, yaw) / dt, -14, 14);
      const nodded = lastYaw === null || dt <= 0 ? 0 : clamp((hero.pitch - lastPitch) / dt, -8, 8);
      if (dt > 0) [lastYaw, lastPitch] = [yaw, hero.pitch];
      const loose = (1 - 0.55 * sight) * (kick > 0.2 ? 0.4 : 1);
      const swing = lag.yaw.step(-turned * 0.032 * loose, dt);
      if (Math.abs(turned) > 1.5) quiet = Math.min(quiet, CALMS.after + 1);
      const dip = lag.pitch.step(nodded * 0.026 * loose, dt);
      const follow = lag.chest.step(-turned * 0.03, dt);

      shot.back.step(0, dt);
      shot.turn.step(0, dt);
      shot.climb.step(0, dt);
      shot.side.step(0, dt);
      shot.nod.step(0, dt);
      for (const one of Object.values(blow)) one.step(0, dt);
      sink.step(0, dt);
      grimace = ease(grimace, 0, 0.16, dt);

      // ---- What he does while nothing happens: his weight goes from leg to leg, he looks about, and has his little habits.
      const idle = calm * stands * (1 - wounded * 0.6);
      const legs = Math.sin(Math.sin(time * 0.27) * 2.2) * idle;
      const beat = Math.floor(time / HABIT);
      const into = time - beat * HABIT;
      // None begins in the middle.
      const habit = quiet > CALMS.after + 1 + into ? chance(beat) : 1;
      const hat = habit < 0.3 ? bump(1.2, 2, 3.4, into) * idle : 0;
      const rolls = habit >= 0.3 && habit < 0.55 ? idle : 0;
      const glances = quiet > 4.5 ? idle : 0;
      const glance = glances * (0.42 * drift(time * 0.8, 1.7) + (habit >= 0.55 && habit < 0.8 ? 0.5 * Math.sin((into / HABIT) * TAU) : 0));

      // ---- What his body does while he loads: he hunches over the gun, and shuts it with his shoulder behind it.
      const loads = loading;
      // ---- And while he plays a card: he draws back, then throws himself behind the hand.
      const cast = hero.casting?.t ?? null;
      const draws = cast === null ? 0 : bump(0, 0.07, 0.17, cast);
      const throws = cast === null ? 0 : smoothstep(0.08, 0.2, cast) * (1 - smoothstep(0.36, 0.55, cast));
      const step = Math.cos(stride * TAU) * clamp(speed / 4, 0, 1);
      const tread = Math.sin(stride * TAU * 2 - 0.7) * clamp(speed / 4, 0, 1) * (1 - sprint);
      const crouch = (1 - calm) * (1 - sprint);
      const blade = -BLADE * 0.42 * crouch;

      const down = shot.back.x;
      const body: Body = {
        at: [
          0.034 * legs + pull.left * 0.12 - blow.roll.x * 0.18,
          -0.03 - 0.016 * crouch - 0.022 * sight * stands - 0.012 * Math.abs(legs) - 0.03 * wounded + sink.x + 0.002 * air - 0.03 * throws,
          0.02 * sight - down * 0.3 + pull.ahead * 0.1 + blow.pitch.x * 0.14 + 0.05 * throws - 0.03 * draws,
        ],
        hips: [pull.ahead * 0.35 + 0.03 * crouch, follow * 0.3, 0.075 * legs - pull.left * 0.45 - blow.roll.x * -0.3],
        chest: [
          0.045 * crouch + 0.075 * sight + pull.ahead - down + 0.016 * air + 0.05 * calm * stands + 0.13 * wounded + 0.17 * loads + 0.14 * throws - 0.13 * draws + blow.pitch.x + rolls * -0.09 * bump(1, 1.8, 3, into),
          blade - 0.1 * sight + follow + shot.turn.x + blow.yaw.x - 0.34 * throws + 0.22 * draws + 0.12 * loads + 0.03 * step * (1 - sprint) + 0.04 * drift(time, 3.1) * idle + rolls * 0.08 * Math.sin(into * 3),
          -0.09 * legs - pull.left + blow.roll.x + 0.035 * wounded + 0.02 * tread + 0.02 * drift(time * 0.9, 5) * idle,
        ],
        head: [
          0.05 * sight + shot.nod.x * -1 - pull.ahead * 0.3 + 0.2 * loads * (1 - smoothstep(0.86, 1, (reload ?? 0) / 1.2)) + 0.1 * wounded + 0.03 * calm - 0.012 * air + blow.nod.x + 0.05 * draws + 0.02 * drift(time * 1.1, 8) * calm,
          glance + clamp(turned * 0.022, -0.22, 0.22) - follow * 0.4 + blow.head.x * 0.7 + 0.12 * loads,
          0.09 * sight + 0.05 * legs + blow.head.x * 0.5 + 0.03 * drift(time * 0.7, 2) * calm + rolls * 0.2 * Math.sin((into - 1) * 2.4) * bump(1, 2, 3.4, into),
        ],
        shrug: [
          0.004 * air + 0.014 * sight + 0.01 * crouch + 0.03 * throws + rolls * 0.03 * bump(1, 1.6, 2.4, into),
          0.004 * air + 0.02 * sight + 0.012 * crouch + down * 0.12 + rolls * 0.03 * bump(1.3, 1.9, 2.7, into),
        ],
      };
      const k = weight;
      const share = ([x, y, z]: V3): V3 => [x * k, y * k, z * k];

      // The coat is heavy cloth: it trails, swings past and comes to rest. Sideways it may do less, or his legs come through.
      const trail = Math.min(0.16, speed * 0.026) / (speed || 1);
      const limit = 0.17;
      const [cx, cz] = [coat.x.step(-hero.vx * trail, dt), coat.z.step(-hero.vz * trail, dt)];
      // In front there is less of it to give: his knees push it already.
      const before = Math.max(0, local(cx, cz)[1]);
      const long = Math.hypot(cx, cz);
      const cut = (long > limit ? limit / long : 1) * (before > 0.07 ? 0.07 / before : 1);

      // Eyes: he blinks every few seconds, and when something bursts in his face.
      const lids = Math.floor(time / 3.1);
      const since = time - lids * 3.1 - chance(lids + 40) * 2.4;
      const blink = Math.max(since > 0 && since < 0.13 ? 1 : 0, grimace > 0.55 ? 1 : 0, shot.back.x > 0.085 ? 1 : 0);

      return {
        body: k < 0.001 ? still : { at: share(body.at), hips: share(body.hips), chest: share(body.chest), head: share(body.head), shrug: [body.shrug[0] * k, body.shrug[1] * k] },
        gun: share([
          shot.climb.x + dip - blow.gun.x * 0.8 + 0.006 * air * (1 - sight) + 0.01 * tread + 0.006 * drift(time * 1.4, 6) * (1 - sight * 0.7),
          swing + shot.side.x + blow.gun.x * 0.4 + 0.006 * step + 0.006 * drift(time * 1.2, 9) * (1 - sight * 0.7),
          swing * 0.9 + shot.side.x * 0.8 - blow.gun.x * 0.7 + 0.012 * step,
        ]),
        shift: share([
          0.004 * step,
          0.004 * air * (1 - sight * 0.6) + 0.011 * tread - blow.gun.x * 0.14 + sink.x * 0.8 - 0.02 * wounded,
          -down * 0.55 + pull.ahead * 0.14 + blow.pitch.x * 0.1,
        ]),
        calm: calm * k,
        sight: sight * k,
        hat: hat * k,
        ribs: calm * stands * smoothstep(0.35, 0.8, wounded) * k,
        face: {
          blink,
          mouth: clamp(Math.max(grimace * 0.9, 0.22 * pants * (0.5 + 0.5 * Math.sin(breath)), 0.3 * throws), 0, 1),
          browLift: -0.3 - 0.45 * grimace - 0.2 * sight - 0.2 * throws,
          gaze: { x: clamp(glance * 1.6 + turned * 0.12, -1, 1), y: 0 },
        },
        drag: { x: cx * cut, z: cz * cut },
        fallen: fell === null ? null : Math.max(0, time - fell),
      };
    },
  };
}

/** Turns a hand about the middle of his shoulders and moves it, so that both keep their hold on what they carry. */
export function swung(place: HandPlace, [up, left, tip]: V3, shift: V3, height = 1.4): HandPlace {
  if (place.weight === 0) return place;
  const turn = ([x, y, z]: V3): V3 => {
    const [x1, y1] = [x * Math.cos(tip) - y * Math.sin(tip), x * Math.sin(tip) + y * Math.cos(tip)];
    const [y2, z2] = [y1 * Math.cos(up) + z * Math.sin(up), z * Math.cos(up) - y1 * Math.sin(up)];
    return [x1 * Math.cos(left) + z2 * Math.sin(left), y2, z2 * Math.cos(left) - x1 * Math.sin(left)];
  };
  const [x, y, z] = turn([place.at[0], place.at[1] - height, place.at[2]]);
  return { ...place, at: [x + shift[0], y + height + shift[1], z + shift[2]], fingers: turn([...place.fingers]), palm: turn([...place.palm]) };
}
