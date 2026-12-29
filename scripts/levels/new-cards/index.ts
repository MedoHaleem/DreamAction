import * as THREE from "three";
import type { V3 } from "../../../src/arena/banisher";
import { isThird, SPELLS, UPGRADED_SPELLS } from "../../../src/arena/cards";
import { kindOf } from "../../../src/levels/bars";
import { runnerAt, WEB } from "../../../src/levels/new-cards";
import type { Foe, Happening, Spot, World } from "../../../src/levels/world";
import { hex } from "../../../src/ui/campaign/town/mesh";
import { createHerd } from "../../arena/creatures/herd";
import type { MoverHandle } from "../../arena/vfx/pool";
import type { Kit, Scene, Shown } from "../things";
import { createDouble } from "./doubles";
import { anyway, burstsGold, lightCards, lot, spread } from "./light";
import { crescentMoon, dreamcatcher, FLAMES, fullMoon, MOON, streetLamp } from "./models";
import { ram, RAM_SIZE, sheep } from "./sheep";
import { createThird } from "./third";

/**
 * What one sees of the cards that can take the place of the first six; the third ones are in `third.ts`. All that happens is in the rules (`src/levels/new-cards.ts`).
 * Solid things are modelled, and all their light is `three.quarks`.
 */

const GOLD = hex("#ffc64d");
const PALE = hex("#ffedb0");
const smooth = (a: number, b: number, x: number): number => {
  const k = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return k * k * (3 - 2 * k);
};
const mix = (a: number, b: number, k: number): number => a + (b - a) * k;
/** Comes out a little too large and settles. */
const pops = (k: number): number => (k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2);
const UP = new THREE.Vector3(0, 1, 0);
/** A little further from the eye: light in the middle of a body would be cut by its shape. */
const beyond = ([x, y, z]: V3, eye: Readonly<V3>, far: number): V3 => {
  const long = Math.hypot(x - eye[0], y - eye[1], z - eye[2]) || 1;
  return [x + ((x - eye[0]) / long) * far, y + ((y - eye[1]) / long) * far, z + ((z - eye[2]) / long) * far];
};

/** `palm` is his open hand, which the page sets before it shows a scene. */
export interface NewCardsShown extends Shown { show(scene: Scene): void; palm: V3 }

export async function createNewCards(kit: Kit): Promise<NewCardsShown> {
  const { view, quick } = kit;
  const light = lightCards(kit);
  const doubles = [await createDouble(view, 1), await createDouble(view, 2)];
  const [crescent, full] = [kit.thing(crescentMoon(), 2), kit.thing(fullMoon(), 1)];
  const [web, dawn] = [kit.thing(dreamcatcher(false)), kit.thing(dreamcatcher(true))];
  const [lamp, lamps] = [kit.thing(streetLamp("one")), kit.thing(streetLamp("three"))];
  const [flock, leader] = [createHerd(view, sheep, 14), createHerd(view, ram, 1)];
  const things = [crescent, full, web, dawn, lamp, lamps];
  const place = new THREE.Matrix4();
  const size = new THREE.Vector3();
  const turn = new THREE.Quaternion();
  /** Tails of what flies back, by its id. */
  const tails = new Map<number, MoverHandle>();
  /** Sheep that have set off, so that each is seen to begin and to end. */
  const running = new Set<string>();
  let [webSeen, webShake] = [0, 0];
  let last: { catcher: { at: Spot; heading: number; upgraded: boolean } | null; gone: number } = { catcher: null, gone: 9 };
  /** How far each double still reels from a blow, and where it has been hit last. */
  const reels = [0, 0];
  let jolts: { from: V3; to: V3; t: number }[] = [];

  const foeAt = (foe: Foe, k: number): Spot => ({ x: mix(foe.was.x, foe.x, k), y: foe.y, z: mix(foe.was.z, foe.z, k) });
  const heart = (foe: Foe, k: number): V3 => {
    const { x, y, z } = foeAt(foe, k);
    return [x, y + kindOf(foe).tune.tall * 0.6, z];
  };
  /** A thread of light between two places, hanging a little and never quite still. */
  const thread = (a: V3, b: V3, wide: number, clock: number, seed: number, taut = 0): void => {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const n = Math.max(5, Math.min(14, Math.ceil(long / 0.4)));
    // Pulled tight here and there, as a stitch is.
    const kink = (i: number): number => (i > 0 && i < n && i % 3 === 1 ? 0.09 * (i % 2 ? 1 : -1) : 0);
    const at = (i: number): V3 => {
      const u = i / n;
      const belly = Math.sin(Math.PI * u);
      return [mix(a[0], b[0], u) + 0.05 * belly * Math.sin(clock * 7 + seed + u * 9), mix(a[1], b[1], u) - belly * long * 0.045 * (1 - taut) + 0.05 * belly * Math.sin(clock * 9 + seed * 2 + u * 12) + kink(i), mix(a[2], b[2], u) + 0.05 * belly * Math.cos(clock * 6 + seed + u * 8)];
    };
    for (let i = 0; i < n; i++) quick.beam(at(i), at(i + 1), wide * (0.85 + 0.3 * ((i + seed) % 2)), i % 3 ? GOLD : PALE, 1.2);
  };

  // Sleepwalker and Five More Minutes share a key: never both of them need the doubles.
  const third = createThird(kit, light, doubles);

  const showWalker = ({ w, k, eye, clock, dt }: Scene): void => {
    doubles.forEach((figure, i) => {
      reels[i] = Math.max(0, reels[i]! - dt * 3.5);
      const double = w.walker?.doubles[i];
      if (!double || double.ended !== null) return w.minutes ? undefined : figure.hide();
      const { body } = double;
      const at = { x: mix(body.was.x, body.x, k), y: mix(body.was.y, body.y, k), z: mix(body.was.z, body.z, k) };
      figure.show(body, at, dt, clock, reels[i]!);
      const left = w.walker!.lasts - w.walker!.t;
      // Dust runs off it all the time, and faster when it is about to burst.
      for (let n = lot(left < 1 ? 60 : 22, dt); n > 0; n--) {
        const a = Math.random() * 6.3;
        light.dust.add([at.x + Math.sin(a) * 0.3, at.y + 0.2 + Math.random() * 1.6, at.z + Math.cos(a) * 0.3], [spread(0.2), 0.35 + Math.random() * 0.6, spread(0.2)], 0.7 + Math.random() * 0.6, 0.13 + Math.random() * 0.12);
      }
      for (let n = lot(5, dt); n > 0; n--) light.star.add([at.x + spread(0.4), at.y + 0.3 + Math.random() * 1.6, at.z + spread(0.4)], [0, 0.2, 0], 0.5, 0.16 + Math.random() * 0.18, Math.random());
      for (let n = lot(7, dt); n > 0; n--) light.glow.add(beyond([at.x, at.y + 1.05, at.z], eye, 0.7), [0, 0, 0], 0.45, left < 1 ? 2.6 : 1.9, 0, 0.42);
    });
  };

  const showMoon = ({ w, eye, clock, dt }: Scene): void => {
    const { moon } = w;
    if (!moon) return;
    const heading = Math.atan2(moon.to.x - moon.x, moon.to.z - moon.z);
    const ends = smooth(moon.lasts, moon.lasts - 0.3, moon.t);
    const gate = (at: Spot, grown: number, round: boolean): void => {
      if (grown <= 0.02) return;
      const one = round ? full : crescent;
      one.put(place.compose(new THREE.Vector3(at.x, at.y + MOON.middle * (1 - grown), at.z), turn.setFromAxisAngle(UP, heading), size.set(grown, grown, grown)));
      const [side, up] = [Math.random() * 6.3, MOON.r * grown];
      for (let n = lot(round ? 26 : 34, dt); n > 0; n--) {
        const a = side + n;
        light.silver.add([at.x + Math.cos(a) * up * Math.cos(heading), at.y + MOON.middle + Math.sin(a) * up, at.z - Math.cos(a) * up * Math.sin(heading)], [spread(0.5), 0.3 + spread(0.4), spread(0.5)], 0.45 + Math.random() * 0.4, 0.16 + Math.random() * 0.2, Math.random());
      }
      for (let n = lot(6, dt); n > 0; n--) light.cool.add(beyond([at.x, at.y + MOON.middle, at.z], eye, 0.9), [0, 0, 0], 0.5, 3 * grown, 0, 0.55);
    };
    // The one he left. While the way back is open it is round, and it breathes.
    const open = moon.open && moon.upgraded === true;
    gate(moon, pops(Math.min(1, moon.t / 0.16)) * ends * (open ? 0.97 + 0.03 * Math.sin(clock * 3) : smooth(0.75, 0.45, moon.t)), open);
    // The one he comes out of.
    gate(moon.to, pops(Math.min(1, (moon.t - 0.04) / 0.16)) * smooth(0.9, 0.55, moon.t), false);
    if (!moon.landed) {
      const { x, y, z } = w.hero;
      for (let i = 0; i < 2; i++) light.glow.add(beyond([x + spread(0.15), y + 1.1 + spread(0.5), z + spread(0.15)], eye, 1), [0, 0, 0], 0.13, 0.9 + Math.random() * 0.5, 0, 0.4);
      for (let i = 0; i < 6; i++) light.star.add([x + spread(0.35), y + 0.4 + Math.random() * 1.4, z + spread(0.35)], [spread(0.6), spread(0.6), spread(0.6)], 0.4 + Math.random() * 0.5, 0.2 + Math.random() * 0.25, Math.random());
    }
  };

  const showThread = ({ w, k, clock, dt }: Scene, palm: V3): void => {
    jolts = jolts.filter((jolt) => (jolt.t += dt) < 0.28);
    for (const { from, to, t } of jolts) thread(from, to, 0.07 * (1 - t / 0.28), clock * 5, 3, 1);
    if (!w.thread) return;
    const { t, lasts, upgraded } = w.thread;
    const hearts = w.thread.ids.flatMap((id) => w.foes.find((foe) => foe.id === id) ?? []).map((foe) => heart(foe, k));
    const thin = 0.06 * smooth(lasts, lasts - 0.5, t);
    hearts.forEach((at, i) => {
      // The needle goes from one to the next, and the thread comes after it.
      const sewn = smooth(i * 0.07, i * 0.07 + 0.14, t);
      const before = i ? hearts[i - 1]! : palm;
      if (sewn < 1) {
        const tip: V3 = [mix(before[0], at[0], sewn), mix(before[1], at[1], sewn), mix(before[2], at[2], sewn)];
        if (sewn > 0) {
          thread(before, tip, 0.04, clock, i, 1);
          for (let n = 0; n < 3; n++) light.star.add(tip, [spread(1), spread(1), spread(1)], 0.35, 0.35, Math.random());
        }
        return;
      }
      if (i) thread(before, at, thin, clock, i);
      // Woven Fate goes from each to all the others, as a star does.
      if (upgraded) for (let j = 0; j < i - 1; j++) thread(hearts[j]!, at, thin * 0.7, clock, i * 7 + j);
      // A knot of light over the heart, clear of the spot where to shoot.
      for (let n = lot(9, dt); n > 0; n--) light.star.add([at[0] + spread(0.04), at[1] + 0.32 + spread(0.04), at[2] + spread(0.04)], [0, 0, 0], 0.36, 0.75 + Math.random() * 0.25, (n % 2) * 0.785 + spread(0.1));
      for (let n = lot(5, dt); n > 0; n--) light.glow.add(at, [0, 0, 0], 0.4, 0.75, 0, 0.6);
      if (i) for (let n = lot(5, dt); n > 0; n--) {
        const way = [at[0] - before[0], at[1] - before[1], at[2] - before[2]] as const;
        light.glow.add([(before[0] + at[0]) / 2 + spread(0.4) * way[0], (before[1] + at[1]) / 2 + spread(0.4) * way[1], (before[2] + at[2]) / 2 + spread(0.4) * way[2]], [0, 0, 0], 0.35, 0.45, 0, 0.45);
        light.dust.add([...before], [way[0] / 0.55, way[1] / 0.55, way[2] / 0.55], 0.52, 0.14);
      }
    });
    if (hearts[0] && t < 0.6) thread(palm, hearts[0], 0.02 * smooth(0.6, 0.3, t), clock, 11);
  };

  const showCatcher = ({ w, hero, clock, dt }: Scene): void => {
    const { catcher } = w;
    webShake = Math.max(0, webShake - dt * 2.6);
    if (catcher) {
      webSeen = catcher.t;
      last = { catcher: { at: { x: hero.x, y: hero.y, z: hero.z }, heading: hero.yaw, upgraded: catcher.upgraded === true }, gone: 0 };
    } else last.gone += dt;
    if (!last.catcher || last.gone > 0.25) return;
    const grown = catcher ? pops(Math.min(1, webSeen / 0.25)) : 1 - last.gone / 0.25;
    const { at, heading, upgraded } = last.catcher;
    const [sin, cos] = [Math.sin(heading), Math.cos(heading)];
    const sway = Math.sin(clock * 1.9) * 0.02 + webShake * 0.09 * Math.sin(clock * 46);
    turn.setFromEuler(new THREE.Euler(-0.05 + sway, heading, sway * 0.6, "YXZ"));
    const middle = upgraded ? 1.86 : 1.62;
    place.compose(new THREE.Vector3(at.x + sin * WEB.ahead, at.y + middle * (1 - grown), at.z + cos * WEB.ahead), turn, size.set(grown, grown, grown));
    (upgraded ? dawn : web).put(place, webShake * 0.35);
    const [wide, high] = upgraded ? [2.3, 1.42] : [1.5, 1.12];
    for (let n = lot(upgraded ? 26 : 14, dt); n > 0; n--) {
      const [a, r] = [Math.random() * 6.3, 0.72 + Math.random() * 0.3];
      const x = Math.sin(a) * wide * r;
      (n % 2 ? light.dawn : light.star).add([at.x + sin * WEB.ahead + cos * x, at.y + middle + Math.cos(a) * high * r, at.z + cos * WEB.ahead - sin * x], [spread(0.15), 0.2, spread(0.15)], 0.6 + Math.random() * 0.5, 0.1 + Math.random() * 0.14, Math.random());
    }
  };
  const showFlung = ({ w, k }: Scene): void => {
    const flying = new Set(w.flung.map(({ id }) => id));
    for (const [id, tail] of tails) if (!flying.has(id)) {
      tail.release();
      tails.delete(id);
    }
    for (const one of w.flung) {
      const at: V3 = [mix(one.was.x, one.x, k), mix(one.was.y, one.y, k), mix(one.was.z, one.z, k)];
      const tail = tails.get(one.id);
      if (tail) tail.move(at);
      else tails.set(one.id, light.tails.acquire(at));
      light.glow.add(at, [0, 0, 0], 0.09, 0.62);
      light.star.add(at, [spread(0.8), spread(0.8), spread(0.8)], 0.26, 0.3, Math.random());
    }
  };

  const showLamp = ({ w, clock, dt }: Scene): void => {
    const { lamp: one } = w;
    if (!one) return;
    const { grows } = SPELLS.lamp;
    const grown = pops(Math.min(1, one.t / grows)) * smooth(one.lasts, one.lasts - 0.35, one.t);
    if (grown <= 0.02) return;
    place.compose(new THREE.Vector3(one.x, one.y, one.z), turn.setFromAxisAngle(UP, one.heading), size.set(0.35 + 0.65 * grown, grown, 0.35 + 0.65 * grown));
    (one.upgraded ? lamps : lamp).put(place, Math.max(0, 0.5 - Math.abs(one.t - grows) * 3));
    const lit = one.t > grows * 0.7 && one.t < one.lasts - 0.4;
    if (!lit) {
      for (let n = lot(24, dt); n > 0; n--) light.dust.add([one.x + spread(0.5), one.y + 0.1, one.z + spread(0.5)], [spread(0.5), 1.5 + Math.random() * 2, spread(0.5)], 0.6, 0.2);
      return;
    }
    const flames = FLAMES[one.upgraded ? "three" : "one"].map(([x, y, z]): V3 => [one.x + x * Math.cos(one.heading) + z * Math.sin(one.heading), one.y + y, one.z - x * Math.sin(one.heading) + z * Math.cos(one.heading)]);
    for (const at of flames) for (let n = lot(9, dt); n > 0; n--) light.glow.add(at, [0, 0, 0], 0.4, 1.9 + Math.random() * 0.8, 0, 0.85);
    // Strokes that circle round the light, as they do round the stars of that night.
    for (let n = lot(16, dt); n > 0; n--) {
      const [a, r] = [Math.random() * 6.3, 0.5 + Math.random() * 0.5];
      const [x, y, z] = flames[0]!;
      light.stroke.add([x + Math.sin(a) * r, y + spread(0.35), z + Math.cos(a) * r], [Math.cos(a) * 2.2, 0, -Math.sin(a) * 2.2], 0.45, 0.1, 0, 0.8);
    }
    const foot = one.y + 0.045;
    for (let i = 0; i < one.beams; i++) {
      const turned = one.turn + (i * Math.PI * 2) / one.beams;
      const from = flames[one.upgraded ? 1 + (i % 2) : 0]!;
      // The beam is a shaft of strokes that fly from the glass to the floor's far end, and it opens as it goes.
      for (let n = lot(420, dt); n > 0; n--) {
        const [aside, u] = [spread(0.17), Math.random() * 0.85];
        const a = turned + aside;
        const [far, drop] = [one.reach, 1.9 + spread(0.8)];
        const lasts = 0.11 + Math.random() * 0.07;
        light.stroke.add([from[0] + Math.sin(a) * far * u, from[1] - drop * u, from[2] + Math.cos(a) * far * u], [Math.sin(a) * 20, -drop * 2.2, Math.cos(a) * 20], lasts, 0.34 + 0.62 * u, 0, 0.95 - 0.45 * u);
      }
      for (let n = lot(26, dt); n > 0; n--) {
        const u = 0.15 + Math.random() * 0.85;
        light.glow.add([from[0] + Math.sin(turned) * one.reach * u, from[1] - 1.9 * u, from[2] + Math.cos(turned) * one.reach * u], [0, 0, 0], 0.16, 0.7 + 1.7 * u, 0, 0.42);
      }
      // Where it falls on the floor: a pool that widens.
      for (let n = lot(120, dt); n > 0; n--) {
        const u = 0.16 + 0.84 * Math.sqrt(Math.random());
        const a = turned + spread(0.1);
        light.pool.add([one.x + Math.sin(a) * one.reach * u, foot, one.z + Math.cos(a) * one.reach * u], [0, 0, 0], 0.2, 0.7 + 2.3 * u);
      }
    }
    if (one.upgraded) {
      const { warms } = UPGRADED_SPELLS.lamp;
      // The circle of rest: broken strokes that go slowly round.
      for (let i = 0; i < 9; i++) quick.hoop([one.x, foot, one.z], warms - 0.05 * (i % 2), 0.07, i % 2 ? PALE : GOLD, 0.8, 3, (i / 9) * 6.283 + clock * 0.12, (i / 9) * 6.283 + clock * 0.12 + 0.5);
      for (let n = lot(12, dt); n > 0; n--) {
        const [a, r] = [Math.random() * 6.3, warms * Math.sqrt(Math.random())];
        light.dust.add([one.x + Math.sin(a) * r, foot + 0.1, one.z + Math.cos(a) * r], [0, 0.6 + Math.random() * 0.5, 0], 1.1, 0.13);
      }
    }
    for (const foe of w.foes) if ((foe.lit ?? 0) > w.time) for (let n = lot(9, dt); n > 0; n--) light.star.add(heart(foe, 1), [spread(0.5), spread(0.5), spread(0.5)], 0.4, 0.3 + Math.random() * 0.25, Math.random());
  };

  const showSheep = ({ w, k, eye, clock, dt }: Scene): void => {
    flock.clear();
    leader.clear();
    const { sheep: herd } = w;
    if (herd) herd.herd.forEach((one, i) => {
      const key = String(i);
      const begun = herd.t >= one.after;
      const over = one.far >= herd.long;
      if (!begun || over) {
        if (!running.delete(key) || !over) return;
        // It runs out into cloud.
        const { x, y, z } = runnerAt(w, herd, one);
        for (let n = 0; n < (one.ram ? 14 : 7); n++) light.wool.add([x + spread(0.3), y + 0.6 + spread(0.3), z + spread(0.3)], anyway(1.6), 0.5 + Math.random() * 0.4, one.ram ? 1.1 : 0.7, Math.random() * 6);
        return;
      }
      running.add(key);
      const speed = w.upgrades.has("sheep") ? UPGRADED_SPELLS.sheep.speed : SPELLS.sheep.speed;
      const far = one.far + speed * (k - 1) / 60;
      const at = runnerAt(w, herd, { ...one, far });
      const grown = pops(Math.min(1, one.far / 1.4)) * smooth(herd.long, herd.long - 0.6, one.far);
      const way = far / (one.ram ? RAM_SIZE : 1);
      const moment = { act: "run", t: herd.t, time: clock, seed: i, way, speed: { ahead: speed, left: 0 } };
      (one.ram ? leader : flock).add({ ...at, heading: herd.heading, scale: Math.max(0.01, grown) * (one.ram ? RAM_SIZE : 0.94 + 0.12 * ((i * 7) % 3) / 2) }, moment);
      for (let n = lot(one.ram ? 26 : 9, dt); n > 0; n--) light.wool.add([at.x + spread(0.25), at.y + 0.3 + Math.random() * 0.3, at.z + spread(0.25)], [spread(0.4), 0.4, spread(0.4)], 0.5 + Math.random() * 0.4, one.ram ? 0.9 : 0.42, Math.random() * 6, 0.7);
      for (let n = lot(one.ram ? 34 : 8, dt); n > 0; n--) light.star.add([at.x + spread(0.4), at.y + 0.15 + Math.random() * 0.6, at.z + spread(0.4)], [spread(0.8), 0.7, spread(0.8)], 0.5, 0.2 + Math.random() * 0.18, Math.random());
    });
    else running.clear();
    flock.show();
    leader.show();
    // Whoever sleeps breathes out the letter for it: always the same three, one over the other.
    for (const foe of w.foes) if (foe.asleep) {
      const { x, y, z } = foeAt(foe, k);
      const facing = Math.atan2(eye[0] - x, eye[2] - z);
      const [right, forth] = [Math.cos(facing), -Math.sin(facing)];
      for (let i = 0; i < 3; i++) {
        const u = (clock * 0.4 + i / 3 + foe.id * 0.17) % 1;
        const s = (0.09 + 0.13 * u) * smooth(0, 0.15, u) * smooth(1, 0.82, u);
        const [aside, up] = [0.12 + 0.3 * u + 0.05 * Math.sin(clock * 2.4 + i * 2), y + kindOf(foe).tune.tall + 0.12 + u * 1.15];
        const at = (px: number, py: number): V3 => [x + right * (aside + px * s), up + py * s, z + forth * (aside + px * s)];
        const wide = s * 0.34;
        quick.beam(at(-1, 1), at(1.1, 1), wide, PALE, 1.1);
        quick.beam(at(0.9, 0.9), at(-0.9, -0.9), wide, PALE, 1.1);
        quick.beam(at(-1.1, -1), at(1, -1), wide, PALE, 1.1);
      }
    }
  };

  const shown: NewCardsShown = {
    palm: [0, 1.4, 0],
    show(scene) {
      for (const thing of things) thing.clear();
      showWalker(scene);
      showMoon(scene);
      showThread(scene, shown.palm);
      showCatcher(scene);
      showFlung(scene);
      showLamp(scene);
      showSheep(scene);
      for (const thing of things) thing.show();
      third.show(scene, shown.palm);
    },
    happen(event: Happening, w: World) {
      if (event.kind !== "card") return;
      if (isThird(event.spell)) return third.happen(event, w, shown.palm);
      const { what, x, y, z } = event;
      const at: V3 = [x, y, z];
      switch (what) {
        case "burst":
          burstsGold(light, [x, y + 1.1, z], event.radius ?? 3, y, 40);
          kit.sound("embrace-burst", event, 1.3);
          kit.shake(0.9);
          return true;
        case "hurt": {
          let [near, least] = [0, 9e9];
          w.walker?.doubles.forEach(({ body }, i) => {
            const far = Math.hypot(body.x - x, body.z - z);
            if (far < least) [near, least] = [i, far];
          });
          reels[near] = 1;
          for (let i = 0; i < 9; i++) light.spark.add(at, anyway(3.4), 0.3, 0.1);
          light.glow.add(at, [0, 0, 0], 0.2, 1);
          kit.sound("mirror-bounce", event, 0.6, 0.8);
          return true;
        }
        case "land":
          light.halo.add([x, y + 0.06, z], [0, 0, 0], 0.5, (event.radius ?? 1.3) * 2);
          for (let i = 0; i < (event.radius ? 34 : 14); i++) light.silver.add([x + spread(0.3), y + 0.3 + Math.random(), z + spread(0.3)], anyway((event.radius ?? 1.4) * 1.9), 0.4 + Math.random() * 0.5, 0.22 + Math.random() * 0.25, Math.random());
          if (event.radius) {
            burstsGold(light, [x, y + 0.6, z], event.radius, null, 22);
            // Strokes of silver and gold that run out along the floor as far as it struck.
            for (let i = 0; i < 38; i++) {
              const [a, fast] = [(i / 38) * 6.283 + spread(0.08), event.radius * (2.1 + Math.random() * 0.9)];
              (i % 3 ? light.splash : light.stroke).add([x + Math.sin(a) * 0.5, y + 0.12 + Math.random() * 0.12, z + Math.cos(a) * 0.5], [Math.sin(a) * fast, 0, Math.cos(a) * fast], 0.32 + Math.random() * 0.1, 0.3 + Math.random() * 0.2);
            }
            kit.sound("angel-land", event, 0.8, 1.15);
            kit.shake(1.1);
          }
          return true;
        case "caught":
          webShake = 1;
          for (let i = 0; i < 9; i++) light.dawn.add(at, anyway(2.4), 0.45, 0.24, Math.random());
          light.glow.add(at, [0, 0, 0], 0.22, 1.2);
          kit.sound("mirror-bounce", event, 1.1);
          return true;
        case "hit":
          if (event.spell === "sheep") {
            for (let i = 0; i < 5; i++) light.wool.add(at, anyway(2), 0.45, 0.5, Math.random() * 6);
            for (let i = 0; i < 4; i++) light.star.add(at, anyway(2.6), 0.4, 0.26, Math.random());
            kit.sound("hit", event, 0.7, 0.75);
            return true;
          }
          for (let i = 0; i < 12; i++) light.spark.add(at, anyway(4.6), 0.3, 0.11);
          light.glow.add(at, [0, 0, 0], 0.24, 1.6);
          kit.sound("hit", event, 1);
          return true;
        case "torn":
        case "ends":
          if (event.spell !== "catcher") return true;
          for (let i = 0; i < 30; i++) light.dawn.add([x + spread(1.2), y + spread(1), z + spread(1.2)], [spread(1), spread(1) - 0.4, spread(1)], 0.5 + Math.random() * 0.6, 0.22, Math.random());
          if (what === "torn") kit.sound("mirror-bounce", event, 1.2, 0.6);
          return true;
        case "shoved":
          webShake = 1;
          for (let i = 0; i < 16; i++) light.dawn.add(at, anyway(3.4), 0.45, 0.3, Math.random());
          light.cool.add(at, [0, 0, 0], 0.3, 2.2);
          kit.sound("stand-cast", event, 0.5, 1.5);
          return true;
        case "pass":
          for (let i = 0; i < 10; i++) light.spark.add(at, anyway(3.4, 0.5), 0.35, 0.11);
          light.glow.add(at, [0, 0, 0], 0.3, 1.9);
          kit.sound("weak", event, 0.6, 1.2);
          return true;
        case "ram":
          for (let i = 0; i < 20; i++) light.spark.add(at, anyway(6, 0.4), 0.4, 0.15);
          for (let i = 0; i < 10; i++) light.wool.add(at, anyway(3), 0.6, 0.9, Math.random() * 6);
          light.glow.add(at, [0, 0, 0], 0.3, 2.6);
          kit.sound("pursuer-slam", event, 1.1, 1.2);
          kit.shake(1.1);
          return true;
        case "asleep":
          for (let i = 0; i < 10; i++) light.dust.add([x + spread(0.4), y + spread(0.2), z + spread(0.4)], [spread(0.3), 0.6, spread(0.3)], 1, 0.22);
          kit.sound("sight-out", event, 0.7, 0.8);
          return true;
        case "jolt": {
          for (let i = 0; i < 12; i++) light.spark.add(at, anyway(4.2), 0.3, 0.12);
          light.glow.add(at, [0, 0, 0], 0.26, 1.7);
          kit.sound("constellation-arc", event, 0.9, 1.1);
          for (const id of w.thread?.ids ?? []) {
            const other = w.foes.find((foe) => foe.id === id);
            if (other && id !== event.id) jolts.push({ from: heart(other, 1), to: at, t: 0 });
          }
          return true;
        }
        default:
          return true;
      }
    },
  };
  return shown;
}
