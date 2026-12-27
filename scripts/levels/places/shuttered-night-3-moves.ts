import * as THREE from "three";
import { BREATH, breathOf, draughtAt, fullAt } from "../../../src/levels/breath";
import { BELLS, FALLS, LANES, RING, SLEEPERS, STACKS, SWEEP } from "../../../src/levels/places/shuttered-bells";
import { BOLTS, CARRIES, DRIFTS, ENGINE, ENGINE_Y, FLIGHTS, SLATS, THROAT } from "../../../src/levels/places/shuttered-lung";
import { isCarried, isCold, isHushed, sweepAt } from "../../../src/levels/places/shuttered-night-3-rules";
import { AISLE } from "../../../src/levels/places/shuttered-base";
import { FLUES, FOUNDRY_X, ROOM, S, Y } from "../../../src/levels/places/shuttered-plan";
import type { House } from "../../../src/levels/places/shuttered-rules";
import type { Happening } from "../../../src/levels/world";
import { hex, type Look, random, type Rgb, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { outOfPose } from "../greybox-shapes";
import type { Mood } from "../mood";
import type { Kit, Scene, Thing } from "../things";
import { bedEnd, heapOf } from "./shuttered-bells-rooms";
import { AMBER, EMBER, face, fine, frameAt, GOLD, knob, scale, type Site, Skin, TONE, vary } from "./shuttered-kit";
import { embers, type NightMoves } from "./shuttered-night-1-moves";
import { lattice } from "./shuttered-works";
import { chain, disc, hoop, planeOf } from "./stairwell-kit";

/** What moves in the third night: furniture, bellows, blankets, bells, stretchers, and steps that are not his. */

const { PI, sin, cos, min, max, abs } = Math;
const clamp = (v: number, low = 0, high = 1): number => max(low, min(high, v));
const COLD: Partial<Omit<Mood, "sky">> = { air: "#1a2838", below: "#2a3646", above: "#5a6e88", moon: "#b8cce4" };
const HUSH: Partial<Omit<Mood, "sky">> = { air: "#6a6c70", below: "#6c6e72", above: "#a0a2a6", moon: "#d8dade" };
const FIRE: Partial<Omit<Mood, "sky">> = { air: "#7a2210", below: "#ff6a2a", above: "#a83418", moon: "#ff9a5a" };
const PRINTS = 54;
const FLAKES = 130;
/** The way that somebody takes who is not there: along it their steps appear. */
const WALKED: readonly (readonly [number, number])[] = [[64.6, 63.6], [59.6, 60.2], [57.6, 56.4], [54.4, 54.4], [53.2, 57.4], [52.6, 62], [54, 66.4], [58, 71.6]];

export function nightThree(kit: Kit, thing: (build: (site: Site) => void, most?: number) => Thing): NightMoves {
  const { quick } = kit;
  const next = random(131);
  const drifts = { wardrobe: thing(wardrobe, 2), bed: thing(softBed, 2) } as const;
  const lungs = thing(leatherLung, 2);
  const bolts = [thing((site) => bolt(site, false), 4), thing((site) => bolt(site, true), 4)] as const;
  const blankets = [0, 1].map((i) => thing((site) => blanket(site, i), SLEEPERS.length));
  const bells = [thing((site) => bell(site, 0.62, 0.9)), thing((site) => bell(site, 0.5, 0.75))] as const;
  const great = thing((site) => bell(site, 1.45, 2.3));
  const stacks = STACKS.map((_, i) => thing((site) => heapOf(site, frameAt(site.mesh, 0, 0, 0, i), 2.7, 2.7, 5.4, 46, hex("#f0e6c8"))));
  const knots = thing(({ mesh }) => knob(mesh, [0, 0, 0], 0.24, fine(AMBER, { glow: 1.7 }), 9), STACKS.length);
  const stretchers = thing(stretcher, 4);
  const prints = thing(({ mesh }) => {
    mesh.box(0, 0, 0.07, 0.12, 0.012, 0.16, { color: hex("#2a282c") }, "");
    mesh.box(0, 0, -0.09, 0.1, 0.012, 0.09, { color: hex("#2a282c") }, "");
  }, PRINTS);
  const flakes = thing(({ mesh }) => mesh.box(0, 0, 0, 0.055, 0.012, 0.05, { color: hex("#dcdcd8"), glow: 0.35 }, ""), FLAKES);
  const flames = thing(({ mesh }) => mesh.lathe(0, 0, 0, [[0.02, 0], [0.085, 0.09], [0.06, 0.2], [0, 0.4]], fine(hex("#ffc050"), { glow: 2.2 }), 8), AISLE.xs.length);
  const crust = thing(crustOf);
  const landing = thing((site) => lattice(site, 13.5, ROOM - 0.2));
  const back = thing((site) => lattice(site, 8, ROOM - 0.2));
  const things = [drifts.wardrobe, drifts.bed, lungs, ...bolts, ...blankets, ...bells, great, ...stacks, knots, stretchers, prints, flakes, flames, crust, landing, back];
  const warns = embers(quick);
  const [m, n] = [new THREE.Matrix4(), new THREE.Matrix4()];
  const near = (hero: { x: number; z: number }, x: number, z: number, far: number): boolean => Math.hypot(hero.x - x, hero.z - z) < far;
  const snow = Array.from({ length: FLAKES }, () => ({ x: next() * 18, y: next() * 4.4, z: next() * 18, turn: next() * 7 }));
  const steps = WALKED.slice(1).flatMap(([bx, bz], i) => {
    const [ax, az] = WALKED[i]!;
    const [long, way] = [Math.hypot(bx - ax, bz - az), Math.atan2(bx - ax, bz - az)];
    return Array.from({ length: Math.floor(long / 0.62) }, (_, k) => {
      const [far, side] = [(k + 0.5) * 0.62, k % 2 ? 0.15 : -0.15];
      return { x: ax + sin(way) * far + cos(way) * side, z: az + cos(way) * far - sin(way) * side, way };
    });
  }).slice(0, PRINTS);
  let cool = 0;
  let pale = 0;
  /** How bright the fires below still shine up the passage. */
  let stoked = 0;

  /** Air that can be seen: streaks that go one way. */
  function streaks(from: Vec3, to: Vec3, wide: number, high: number, count: number, dream: number, strong: number, color: Rgb): void {
    const [dx, dz] = [to[0] - from[0], to[2] - from[2]];
    const long = Math.hypot(dx, dz) || 1;
    const [ux, uz] = [dx / long, dz / long];
    for (let i = 0; i < count; i++) {
      const k = (dream * 0.75 + i * 0.6180339) % 1;
      const side = (((i * 0.381966) % 1) - 0.5) * wide;
      const up = 0.4 + ((i * 0.7548776) % 1) * high;
      const p: Vec3 = [from[0] + dx * k - uz * side, from[1] + up, from[2] + dz * k + ux * side];
      quick.beam(p, [p[0] + ux * 0.9, p[1], p[2] + uz * 0.9], 0.016, color, strong * sin(k * PI));
    }
  }

  function first(scene: Scene, { three }: House): void {
    const { w, hero, dream, mover } = scene;
    const t = breathOf(w);
    const pull = draughtAt(t);
    if (w.s > S.throat - 4 && w.s < S.drift + 12 && abs(pull) > 0.1) {
      const [a, b]: [Vec3, Vec3] = [[THROAT.x, Y.foundry, THROAT.z0], [THROAT.x, Y.foundry, THROAT.z1]];
      streaks(pull > 0 ? a : b, pull > 0 ? b : a, 4.6, 3, 16, dream, abs(pull) * 0.7, hex(pull > 0 ? "#ffd0c0" : "#fff0dc"));
    }
    if (near(hero, 40, -19, 34)) DRIFTS.forEach(({ what }, i) => drifts[what].put(outOfPose(mover(`drift-${i}`), m)));
    if (near(hero, 75, -16, 26)) FLIGHTS.forEach(({ from, to }) => {
      const carried = isCarried(t);
      const left = clamp((CARRIES.to - t) / (CARRIES.to - CARRIES.from));
      if (carried) streaks([from.x, from.y, from.z], [to.x, to.y, to.z], 2.4, 1.3, 7, dream, 0.4 + 0.5 * left, hex("#dff0ff"));
      const way = Math.atan2(to.x - from.x, to.z - from.z);
      const p = (s: number): Vec3 => [from.x + cos(way) * s, from.y + 0.05, from.z - sin(way) * s];
      quick.beam(p(-1.6), p(1.6), 0.07, carried ? GOLD : EMBER, carried ? 1 : 0.55);
    });
    if (near(hero, ENGINE.x, ENGINE.z, 32)) {
      const dead = isDone(w.flags) || three.bolts.every(({ gone }) => gone !== null);
      const full = dead ? 0.15 : fullAt(t);
      for (const s of [-1, 1]) lungs.put(m.makeScale(1.05 + full * 0.36, 1.15 + full * 0.14, 1.05 + full * 0.36).setPosition(86.6, ENGINE_Y + 7.1, ENGINE.z + s * 5.2));
      BOLTS.forEach(({ x, y, z }, i) => {
        const { bolt, gone } = three.bolts[i]!;
        if (gone !== null && gone > 0.5) return;
        bolts[bolt !== null ? 1 : 0].put(m.makeRotationX(gone === null ? 0 : gone * 6).setPosition(x, y - (gone ?? 0) * (gone ?? 0) * 8, z));
        if (bolt !== null) quick.hoop([x, ENGINE_Y + 0.05, z], 0.4, 0.05, GOLD, 0.8, 14);
      });
      if (!dead && abs(pull) > 0.1) for (const z of [-7, 0, 7]) {
        const [a, b]: [Vec3, Vec3] = [[ENGINE.x - 9 + abs(z) * 0.3, ENGINE_Y, ENGINE.z + z], [SLATS.x, ENGINE_Y, SLATS.z + z * 0.2]];
        streaks(pull > 0 ? a : b, pull > 0 ? b : a, 3.4, 2.2, 8, dream, abs(pull) * 0.7, hex(pull > 0 ? "#ffb48a" : "#dfe8f4"));
      }
    }
    if (near(hero, 56, 61, 30)) {
      const begun = w.beats["behind-you"]?.begun;
      const count = begun === null || begun === undefined ? 0 : min(steps.length, Math.floor((w.time - begun) * 5));
      for (let i = 0; i < count; i++) prints.at(steps[i]!.x, Y.foundry + 0.03, steps[i]!.z, steps[i]!.way);
    }
    if (isCold(w) && near(hero, 30, 36, 34)) crust.at(0, 0, 0, 0);
    if (w.s > S.cinder - 6 && w.s < S.linen) {
      const wrap = (v: number, about: number): number => about + ((((v - about) % 18) + 27) % 18) - 9;
      for (const { x, y, z, turn } of snow) flakes.at(wrap(x + sin(dream * 0.7 + turn) * 0.4, hero.x), hero.y + ((((y - dream * 0.42) % 4.4) + 4.4) % 4.4), wrap(z, hero.z), dream + turn, 1);
    }
  }

  function second(scene: Scene, { three }: House): void {
    const { w, hero, dream } = scene;
    const t = breathOf(w);
    if (w.s > S.well - 4 && near(hero, -12, 13, 40)) {
      // It slides away into the wall when the third bell has rung.
      if (!w.off.has("landing-bars")) landing.put(m.makeRotationY(-PI / 2).setPosition(-12, Y.well, 6.5));
      if (!w.off.has("linen-bars")) back.put(m.makeRotationY(-PI / 2).setPosition(-12.1, Y.well, -2));
    }
    three.bells.forEach((one, i) => {
      const { x, y, z, r } = BELLS[i]!;
      if (!near(hero, x, z, 30)) return;
      const swing = sin(one.sounded * 7) * 0.5 * Math.exp(-one.sounded * 0.9);
      const high = Y.well + (i ? 3 : 7.9);
      bells[i]!.put(m.makeRotationX(swing).setPosition(x, y + 0.45, z));
      quick.beam([x, y + 0.45, z], [x, high, z], 0.035, TONE.ironLit, 1);
      if (one.rung || one.mark.bolt === null) return;
      quick.hoop([x, Y.well + 0.05, z], r + 0.4, 0.06, GOLD, 0.8, 18);
      for (let k = 0; k < 3; k++) {
        const a = hero.yaw + PI + (k - 1) * 0.6;
        quick.hoop([x + sin(a) * 1.5, Y.well + 0.06, z + cos(a) * 1.5], 0.2, k < one.hits ? 0.2 : 0.05, k < one.hits ? GOLD : EMBER, 1, 12);
      }
    });
    if (near(hero, -62, 4, 34)) {
      const held = t > BREATH.inhale && t < BREATH.inhale + BREATH.hold;
      SLEEPERS.forEach(({ x, z, out }, i) => {
        if (three.woken.has(i)) return;
        const rises = 0.86 + 0.32 * fullAt(t) + (held ? 0.03 * sin(dream * 40 + i) : 0);
        blankets[i % 2]!.put(m.makeRotationY(out > 0 ? PI / 2 : -PI / 2).multiply(n.makeScale(1, rises, 1)).setPosition(x, Y.well + 0.56, z));
      });
      if (held && w.s > S.asleep - 3 && w.s < S.ring) quick.hoop([hero.x, Y.well + 0.05, hero.z], 1.0, 0.05, hex("#a8f0b0"), 0.9, 22);
    }
    if (near(hero, -60, 84, 34)) STACKS.forEach(({ x, z, knot }, i) => {
      const left = three.falls[i];
      const gone = three.knots[i]!.gone;
      const k = gone === null ? 0 : left === null || left === undefined ? 1 : clamp(1 - left / FALLS.warns);
      stacks[i]!.put(m.makeScale(1 + 0.75 * k ** 3, 1 - 0.84 * k ** 3, 1 + 0.75 * k ** 3).multiply(n.makeRotationZ(sin(k * 20) * 0.04 * (1 - k))).setPosition(x, Y.well, z));
      if (gone !== null) return;
      if (three.knots[i]!.bolt !== null) knots.at(knot.x, knot.y, knot.z, dream);
      quick.beam([knot.x, knot.y, knot.z], [x, Y.well + 5, z], 0.028, AMBER, 0.8);
      quick.beam([knot.x, knot.y, knot.z], [knot.x, Y.well, knot.z], 0.028, AMBER, 0.6);
    });
    if (near(hero, BELLS[2]!.x, BELLS[2]!.z, 34)) {
      const at = sweepAt(three.swing);
      const top: Vec3 = [BELLS[2]!.x, Y.well + 6.6, BELLS[2]!.z];
      great.put(m.makeRotationZ(three.swing * 0.95).setPosition(at.x, at.y + 0.4, at.z));
      quick.beam(top, [at.x, at.y + 0.4, at.z], 0.11, TONE.ironLit, 1);
      if (w.s > S.heap && !w.off.has("bell-south")) quick.hoop([at.x, Y.well + 0.06, at.z], SWEEP.r, 0.12, EMBER, 1, 26);
      for (let k = 0; k < 3; k++) if (w.s > S.three) quick.hoop([BELLS[2]!.x - 1.2 + k * 1.2, Y.well + 0.06, BELLS[2]!.z + 4.4], 0.36, k < three.strokes ? 0.36 : 0.06, GOLD, 0.9, 16);
    }
    for (const zone of w.zones) {
      if (zone.kind === "house-heap") warns(zone);
      if (zone.kind !== "house-bearers") continue;
      warns(zone);
      const k = (zone.t - zone.warn) / zone.lasts;
      const long = LANES.z1 - LANES.z0;
      // They come one behind the other, from the bars down to the court.
      if (k > -0.25 && k < 1.1) for (const behind of [0, 0.42]) {
        const z = LANES.z1 - (k * 1.4 - behind) * long;
        if (z > LANES.z0 - 1 && z < LANES.z1 + 0.5) stretchers.at(zone.x, zone.y, z, PI);
      }
    }
    if (near(hero, RING.x, RING.z, 26)) quick.hoop([RING.x, Y.well + 3.6 + 0.1 * sin(dream), RING.z], 3.2, 0.05, GOLD, 0.6, 30);
  }

  return {
    things,
    draws: ["lung-bolt", "night-bell", "heap-knot", "house-heap", "house-bearers"],
    show(scene, house) {
      const { w, dt } = scene;
      cool += (Number(isCold(w)) - cool) * min(1, dt * 2 + Number(w.time < 0.1));
      pale += (Number(isHushed(w) && w.s > S.hush) - pale) * min(1, dt * 2 + Number(w.time < 0.1));
      if (cool > 0.01) kit.mood?.(COLD, cool);
      else if (pale > 0.01) kit.mood?.(HUSH, pale * 0.7);
      stoked = w.beats["six-doors-below"]?.begun == null ? 0 : max(0, stoked - dt * 0.75);
      if (stoked > 0.01) kit.mood?.(FIRE, min(1, stoked) * 0.8);
      const { hero, dream } = scene;
      if (w.s > S.chapel - 6 && w.s < S.throat && near(hero, 10, 82, 32)) AISLE.xs.forEach((x, i) => {
        const far = x - hero.x;
        const on = clamp((far - AISLE.before) / 1.5) + clamp((-far - AISLE.behind) / 1.2);
        const lit = hero.z > 86 ? on : 1;
        if (lit > 0.03) flames.put(m.makeScale(lit, lit * (1 + 0.16 * sin(dream * 9 + i * 2.4)), lit).setPosition(x, Y.chapel + 1.79, AISLE.z));
      });
      if (w.s < S.foundry - 4 || w.s > S.lift + 10) return;
      if (w.s < S.well + 6) first(scene, house);
      if (w.s > S.linen - 6) second(scene, house);
    },
    happen(event: Happening): boolean | void {
      if (event.kind !== "own") return;
      const at = { x: event.x, y: event.y, z: event.z };
      const play = (sound: string, loud: number, pace = 1): true => {
        kit.sound(sound, at, loud, pace);
        return true;
      };
      const flies = (count: number, color: string, fast = 3, size = 0.08): void => kit.burst([at.x, at.y + 0.3, at.z], count, hex(color), fast, size);
      switch (event.what) {
        case "fire-door":
          stoked = min(2, stoked + 0.8);
          kit.shake(0.08);
          return play("boss-land", 0.9, 0.7);
        case "lung-bolt-breaks":
          flies(18, "#ffb02e", 4);
          kit.shake(0.25);
          return play("boss-snap", 1.2, 0.6);
        case "slats-bite":
          flies(24, "#ff6a3a", 5, 0.1);
          kit.shake(0.3);
          return play("teeth-bite", 1.3, 0.55);
        case "night-bell-breaks":
          flies(8, "#ffd36a");
          return play("clock-bell", 1.1, 1.1);
        case "bell-rings":
          flies(26, "#ffd36a", 5);
          kit.shake(0.2);
          return play("clock-bell", 1.6, 0.6);
        case "bell-strikes":
          kit.shake(0.25);
          return play("clock-bell", 1.5, 0.32);
        case "bell-hits":
          flies(16, "#ffd36a", 5);
          return play("boss-land", 1.2, 1.3);
        case "sleeper-wakes":
          flies(12, "#c02a3c", 2, 0.12);
          return play("boss-creak-2", 0.9, 1.5);
        case "heap-knot-breaks":
          flies(14, "#ffb02e");
          return play("boss-snap", 1, 1.3);
        case "heap-falls":
          flies(44, "#e8dfc4", 6, 0.13);
          kit.shake(0.5);
          return play("boss-fall", 1.4, 1.2);
        case "bearers-come": return play("boss-creak-1", 1.1, 1.5);
      }
    },
  };
}
const isDone = (flags: ReadonlySet<string>): boolean => flags.has("lung-stopped");

// ---------- Pieces ----------

function wardrobe({ mesh }: Site): void {
  const f = frameAt(mesh, 0, 0, 0, 0);
  const paint = { color: hex("#f6f0e0") };
  f.box(0, 0.08, 0, 2.16, 2.2, 0.84, paint, { bevel: 0.03 });
  f.box(0, 2.26, 0, 2.3, 0.14, 0.96, fine(hex("#e8a0a8")), { bevel: 0.03 });
  for (const side of [1, -1]) for (const s of [-1, 1]) {
    f.box(s * 0.53, 0.25, side * 0.43, 0.94, 1.85, 0.03, fine(hex("#f8c8c4")), { bevel: 0.02 });
    f.box(s * 0.53, 0.45, side * 0.45, 0.66, 1.45, 0.02, fine(hex("#8fc4e8")));
    knob(mesh, f.at(s * 0.12, 1.15, side * 0.48), 0.055, fine(TONE.brass));
  }
  for (const x of [-0.95, 0.95]) for (const z of [-0.32, 0.32]) mesh.lathe(x, 0, z, [[0.09, 0], [0.09, 0.09]], fine(TONE.iron), 8);
}
function softBed({ mesh }: Site): void {
  const f = frameAt(mesh, 0, 0, 0, PI / 2);
  const white = fine(hex("#f6f0e0"), { id: mesh.freshId() });
  bedEnd(frameAt(mesh, -1.08, 0, 0, PI / 2), 1.2, 1.25, white, fine(hex("#e8a0a8")));
  bedEnd(frameAt(mesh, 1.08, 0, 0, PI / 2), 1.2, 0.85, white, fine(hex("#e8a0a8")));
  f.box(0, 0.2, 0, 1.16, 0.12, 2.12, white);
  f.box(0, 0.32, 0, 1.12, 0.24, 2.06, { color: hex("#fffaf0") }, { bevel: 0.05 });
  f.box(0, 0.54, 0.3, 1.2, 0.12, 1.4, { color: hex("#f0a0a8") }, { bevel: 0.03 });
  f.box(0, 0.56, -0.72, 0.8, 0.14, 0.4, { color: hex("#ffffff") }, { bevel: 0.04 });
}

/** A bag of ox-blood leather between hoops of brass, as high as two men. Its zero is its middle. */
function leatherLung({ mesh, next }: Site): void {
  const rows = 9;
  const at = (k: number): number => 0.35 + 1.75 * sin(PI * (0.12 + 0.8 * k)) ** 0.7;
  for (let i = 0; i < rows; i++) {
    const [a, b] = [i / rows, (i + 1) / rows];
    const [low, high] = [-1.7 + a * 3.5, -1.7 + b * 3.5];
    mesh.lathe(0, low, 0, [[at(a), 0], [at((a + b) / 2) * 1.12, (high - low) / 2], [at(b), high - low]], { color: vary(next, i % 2 ? hex("#a83a34") : hex("#8a2c2c"), 0.06), glow: 0.14, id: 41 + (i % 2) }, 20);
    if (i % 3 === 1) hoop(mesh, planeOf([0, low, 0], [1, 0, 0], [0, 0, -1]), at(a) - 0.05, at(a) + 0.12, -0.06, 0.08, fine(hex("#c8983c")), 20);
  }
  mesh.lathe(0, 1.75, 0, [[0.7, 0], [0.42, 0.15], [0.42, 0.6]], fine(hex("#c8983c")), 14);
  mesh.lathe(0, -2.0, 0, [[0, 0], [0.3, 0.05], [0.55, 0.32]], fine(hex("#c8983c")), 14);
}
/** A bolt as thick as an arm: it hangs in the plate, and shows its head. */
function bolt({ mesh }: Site, live: boolean): void {
  const look = live ? fine(AMBER, { glow: 1.9 }) : fine(TONE.ironLit);
  mesh.bar([0.35, 0, 0], [-0.1, 0, 0], 0.17, fine(TONE.iron), 9);
  mesh.bar([-0.1, 0, 0], [-0.34, 0, 0], 0.36, look, 6);
  mesh.bar([-0.34, 0, 0], [-0.4, 0, 0], 0.2, fine(TONE.brass), 9);
}
/** What lies under it goes up and down with the house. Its zero is the mattress. */
function blanket({ mesh, next }: Site, i: number): void {
  const red = vary(next, i ? hex("#c0242e") : hex("#a81c2c"), 0.05);
  const rows: readonly (readonly [number, number, number])[] = [[-0.55, 0.3, 0.16], [-0.3, 0.44, 0.27], [0.1, 0.42, 0.3], [0.5, 0.36, 0.2], [0.98, 0.42, 0.16]];
  const n = 6;
  const p = ([z, w, h]: readonly [number, number, number], k: number): Vec3 => {
    const a = (k / n) * PI;
    return [-cos(a) * (w + 0.06), sin(a) ** 0.7 * h, z];
  };
  for (let r = 0; r < rows.length - 1; r++) for (let k = 0; k < n; k++) {
    const mid = ((k + 0.5) / n) * PI;
    face(mesh, [p(rows[r]!, k), p(rows[r]!, k + 1), p(rows[r + 1]!, k + 1), p(rows[r + 1]!, k)], [-cos(mid), sin(mid), 0], { color: scale(red, k % 2 ? 1.08 : 0.94), glow: 0.22, id: 71 });
  }
  mesh.box(0, 0.12, -0.6, 0.86, 0.06, 0.22, { color: hex("#f0ece0") }, "");
}
/** Bronze, its zero where it hangs. */
function bell({ mesh }: Site, r: number, tall: number): void {
  const bronze = fine(hex("#d09a3c"), { id: mesh.freshId(), glow: 0.16 });
  mesh.lathe(0, -tall, 0, [[r * 0.9, 0], [r, 0.02 * tall], [r * 0.94, 0.1 * tall], [r * 0.7, 0.35 * tall], [r * 0.58, 0.7 * tall], [r * 0.42, 0.9 * tall], [0, 0.97 * tall]], bronze, 24);
  mesh.lathe(0, -tall, 0, [[r * 0.84, 0.3 * tall], [r * 0.9, 0]], { color: hex("#3a2410") }, 24);
  for (const [k, wide] of [[0.14, 0.93], [0.6, 0.63]] as const) hoop(mesh, planeOf([0, -tall + k * tall, 0], [1, 0, 0], [0, 0, -1]), r * wide - 0.02, r * wide + 0.05, 0, tall * 0.035, fine(hex("#f0c868")), 24);
  mesh.bar([0, -tall * 0.3, 0], [0, -tall * 1.04, 0], r * 0.06, fine(TONE.iron), 6);
  knob(mesh, [0, -tall * 1.04, 0], r * 0.2, fine(TONE.iron), 10);
  chain(mesh, [0, -0.06 * tall, 0], [0, 0.25, 0], 0.16, fine(TONE.ironLit));
}
/** A stretcher on wheels, and something long under a blanket. It looks along z. */
function stretcher({ mesh }: Site): void {
  const f = frameAt(mesh, 0, 0, 0, 0);
  const iron = fine(hex("#c8ccd0"), { id: mesh.freshId() });
  for (const s of [-1, 1]) {
    f.bar([s * 0.42, 0.8, -1.35], [s * 0.42, 0.8, 1.35], 0.04, iron, 6);
    for (const z of [-0.9, 0.9]) {
      f.bar([s * 0.42, 0.8, z], [s * 0.38, 0.2, z], 0.03, iron, 5);
      disc(mesh, planeOf(f.at(s * 0.44, 0.2, z), [0, 0, -s], [0, 1, 0]), 0, 0.2, 0, fine(TONE.iron), 12);
    }
  }
  f.box(0, 0.8, 0, 0.8, 0.08, 2.3, { color: hex("#e8e6dc") });
  for (const [z, w, h, d] of [[0.86, 0.32, 0.3, 0.34], [0.35, 0.62, 0.34, 0.7], [-0.3, 0.5, 0.26, 0.7], [-0.86, 0.36, 0.34, 0.4]] as const) f.box(0, 0.86, z, w, h, d, { color: hex("#f6f4ea") }, { bevel: 0.1 });
  for (const s of [-1, 1]) f.sheet([[s * 0.42, 0.9, -1.1], [s * 0.42, 0.9, 1.1], [s * 0.45, 0.42, 1.05], [s * 0.45, 0.35, -1.1]], [s, 0, 0], { color: hex("#dcd9cc") });
  f.bar([0.42, 0.9, 0.1], [0.6, 0.42, 0.2], 0.05, { color: hex("#8fa0a0") }, 6);
}
/** Slag over everything that ran and glowed, so that the fires are out. */
function crustOf({ mesh, next }: Site): void {
  const y = Y.foundry;
  const dead = (): Look => ({ color: vary(next, hex("#3a4048"), 0.12), skin: Skin.stone });
  for (let z = 17.5; z < 55; z += 1.7) mesh.box(39.4, y, z + 0.85, 0.98, 0.05, 1.74, dead(), "");
  for (const z of [28.6, 38.8, 48.6]) for (let x = 27.5; x < 39; x += 1.7) mesh.box(x + 0.85, y, z, 1.74, 0.052, 0.98, dead(), "");
  mesh.lathe(25, y + 3.8, 35.6, [[1.46, 0], [1.3, 0.1], [0, 0.16]], { color: hex("#343a44"), skin: Skin.stone }, 18);
  mesh.lathe(25, y, 35.6, [[1.3, 0], [1.1, 0.07], [0, 0.1]], { color: hex("#343a44"), skin: Skin.stone }, 18);
  // Snow of ash along the walls, and before every mouth.
  for (const { mouth } of FLUES) mesh.lathe(FOUNDRY_X - 0.9, y, mouth.z, [[1.5, 0], [1.1, 0.16], [0.4, 0.42], [0, 0.45]], { color: hex("#b8bcc0"), skin: Skin.stone }, 11);
  for (let i = 0; i < 40; i++) mesh.lathe(18 + next() * 20, y + 0.004, 18 + next() * 36, [[0.4 + next() * 1.1, 0], [0.2, 0.05], [0, 0.06]], { color: vary(next, hex("#a8acb0"), 0.08) }, 9);
}
