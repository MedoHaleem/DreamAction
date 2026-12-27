import * as THREE from "three";
import { breathOf, draughtAt } from "../../../src/levels/breath";
import { ATTIC, BALE, DRUM, ROPES, TUBS } from "../../../src/levels/places/shuttered-attic";
import { LANDING } from "../../../src/levels/places/shuttered-corridor";
import { BUNDLE, COCKS, MANGLE, sheetName, WASH } from "../../../src/levels/places/shuttered-laundry";
import { BOARD, HANDLES, NUMBERED, SLAMS } from "../../../src/levels/places/shuttered-letting";

import { KEYS } from "../../../src/levels/places/shuttered-keys";
import { GATES, ROOM, S, Y } from "../../../src/levels/places/shuttered-plan";
import type { House } from "../../../src/levels/places/shuttered-rules";
import { type Happening, pathAt, type Zone } from "../../../src/levels/world";
import { hex, type PaintMesh, random, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import type { Kit, Scene, Thing } from "../things";
import { chair, coat, halfDoor, lever, slammer } from "./shuttered-doors";
import { AMBER, drape, EMBER, face, fine, frameAt, knob, scale, type Site, TONE, vary } from "./shuttered-kit";
import { waxCandles } from "./shuttered-rooms";

/** What moves in the first night: doors, a bale, ropes and their weight, washing, the mangle, steam, bells, handles; and what is another way round when he looks again. */

const { PI, sin, cos, min, max, abs } = Math;
const clamp = (v: number, low = 0, high = 1): number => max(low, min(high, v));
const smooth = (a: number, b: number, v: number): number => {
  const k = clamp((v - a) / (b - a));
  return k * k * (3 - 2 * k);
};
/** The doors that beats open and shut: where the middle of each threshold is, whether it runs along z, and to which side it swings. */
const DOORS = [
  { id: "west-door", x: -42.25, y: 0, z: 22, along: PI / 2, to: -1 },
  { id: "loft-door", x: -46, y: LANDING.fourth, z: 39, along: 0, to: 1 },
  { id: "weight-door", x: 22, y: ATTIC, z: -8, along: 0, to: -1 },
  { id: "back-door", x: -28, y: 0, z: 1.75, along: 0, to: 1 },
  { id: "pantry-south", x: 33, y: Y.paper, z: 35.75, along: 0, to: 1 },
  { id: "pantry-east", x: 42.25, y: Y.paper, z: 46, along: PI / 2, to: 1 },
  { id: "palm-door", x: 44.25, y: Y.ward, z: 14, along: PI / 2, to: 1 },
  { id: "dark-door", x: 67.25, y: Y.ward, z: 6, along: PI / 2, to: 1 },
  { id: "dark-south", x: 76, y: Y.ward, z: -13.25, along: 0, to: -1 },
  { id: "needle-door", x: -24.75, y: Y.ward, z: 95, along: PI / 2, to: -1 },
  { id: "lock-door", x: 41.75, y: KEYS, z: -28, along: PI / 2, to: -1 },
  { id: "confession-door", x: 11.75, y: Y.ward, z: -28, along: PI / 2, to: -1 },
  { id: "ward-south", x: 31, y: Y.ward, z: 3.75, along: 0, to: -1 },
  { id: "nursery-north", x: -33, y: Y.ward, z: 26.25, along: 0, to: 1 },
  { id: "wrong-door", x: -58, y: Y.ward, z: 82.75, along: 0, to: -1 },
  { id: "dome-north", x: -60, y: Y.ward, z: 22.55, along: 0, to: 1 },
  { id: "dome-south", x: -60, y: Y.ward, z: -4.25, along: 0, to: -1 },
  { id: "nursery-south", x: -34, y: Y.ward, z: 1.75, along: 0, to: 1 },
  { id: "throat-door", x: 36, y: Y.foundry, z: 15.75, along: 0, to: -1 },
  { id: "hung-door", x: 51.25, y: Y.foundry, z: -20, along: PI / 2, to: 1 },
  { id: "engine-door", x: 80, y: Y.foundry, z: 44.8, along: 0, to: 1 },
  { id: "coal-door", x: 42.25, y: Y.foundry, z: 52, along: PI / 2, to: -1 },
  { id: "court-south", x: -18, y: Y.well, z: -12.25, along: 0, to: -1 },
  { id: "sleepers-door", x: -63, y: Y.well, z: -12.75, along: 0, to: 1 },
  { id: "ring-door", x: -63, y: Y.well, z: 42.25, along: 0, to: 1 },
  { id: "heap-door", x: -45.75, y: Y.well, z: 94, along: PI / 2, to: 1 },
  { id: "bearers-door", x: -21, y: Y.well, z: 20.25, along: 0, to: -1 },
  { id: "bell-south", x: -4, y: Y.well, z: 63.75, along: 0, to: -1 },
] as const;
/** Chairs of the East Parlour, and the cold fire to which they are turned until he comes in. */
const CHAIRS = [[20.6, 1.4], [22.8, 0.4], [25.2, 0.5], [27.2, 1.8], [21.4, 4.4], [26.6, 4.8]] as const;
const FIRE = { x: 23.8, z: 19.6 };
const DOOR = { x: 16.5, z: -2 };
const RAIN = 26;

export interface NightMoves {
  things: readonly Thing[];
  draws: readonly string[];
  show(scene: Scene, house: House): void;
  happen(event: Happening): boolean | void;
}

/** The edge of a place that is about to hurt, in embers. The answer is how much of it is still there. */
export const embers = (quick: Kit["quick"]) => (zone: Zone): number => {
  const fades = zone.hit === null ? 1 : 1 - smooth(zone.lasts * 0.6, zone.lasts, zone.hit);
  const strong = (zone.hit === null ? 0.35 + 0.65 * clamp(zone.t / zone.warn) : 1.1) * fades;
  if (zone.hw === undefined || zone.hd === undefined) quick.hoop([zone.x, zone.y + 0.05, zone.z], zone.r ?? 1, 0.08, EMBER, strong, 20);
  else {
    const [c, s] = [cos(zone.turn ?? 0), sin(zone.turn ?? 0)];
    const p = (x: number, z: number): Vec3 => [zone.x + x * c + z * s, zone.y + 0.05, zone.z - x * s + z * c];
    const [w, d] = [zone.hw, zone.hd];
    for (const [a, b] of [[p(-w, -d), p(w, -d)], [p(w, -d), p(w, d)], [p(w, d), p(-w, d)], [p(-w, d), p(-w, -d)]] as const) quick.beam(a, b, 0.07, EMBER, strong);
  }
  return fades;
};

export function nightOne(kit: Kit, thing: (build: (site: Site) => void, most?: number) => Thing, puffs: Thing): NightMoves {
  const { quick } = kit;
  const leaves = thing(halfDoor, DOORS.length * 2);
  const chairs = thing((site) => chair(site), CHAIRS.length);
  const coats = [0, 1, 2, 3].map((i) => thing((site) => coat(site, undefined, vary(site.next, [TONE.mourning, TONE.plum, TONE.soot, TONE.slate][i]!, 0.2), 1.15 + (i % 2) * 0.2), 9));
  const bale = thing(baleOf);
  const weight = thing(mass);
  const tied = thing(knotOf, ROPES.length);
  const linen = [0, 1].map((i) => thing((site) => sheet(site, i), WASH.rows.length * 2));
  const bundles = thing(bundle, 8);
  const roller = thing(rollerOf, 2);
  const cock = [thing((site) => tap(site, false), COCKS.length), thing((site) => tap(site, true), COCKS.length)] as const;
  const slams = thing(slammer, SLAMS.length);
  const bells = thing(bell, NUMBERED.length);
  const levers = thing(lever, HANDLES.length);
  const steam = thing(({ mesh }) => cloud(mesh), 90);
  const [banquet, forOne] = [thing(feast), thing(single)];
  const things = [leaves, chairs, ...coats, bale, weight, tied, ...linen, bundles, roller, ...cock, slams, bells, levers, steam, banquet, forOne];

  const [m, n] = [new THREE.Matrix4(), new THREE.Matrix4()];
  const next = random(41);
  const drops = Array.from({ length: RAIN }, (_, i) => (i < TUBS.length * 2 ? { x: TUBS[i % TUBS.length]!.x, z: TUBS[i % TUBS.length]!.z, tub: true, at: next() } : { x: -43 + next() * 24, z: 4 + next() * 21, tub: false, at: next() }));
  const wide = new Map<string, number>(DOORS.map(({ id }) => [id, -1]));
  const turned = CHAIRS.map(() => false);
  const rings = NUMBERED.map(() => 0);
  const turns = HANDLES.map(() => 0);
  let rolled = 0;
  let before = 0;

  const near = (hero: { x: number; y: number; z: number }, x: number, y: number, z: number, far: number): boolean => Math.hypot(hero.x - x, hero.z - z) < far && abs(hero.y - y) < 6;
  const warns = embers(quick);

  function doors({ w, hero, dt }: Scene): void {
    for (const { id, x, y, z, along, to } of DOORS) {
      const open = w.off.has(id) ? 1 : 0;
      const was = wide.get(id)!;
      // What is another way round when he comes back was so all the time.
      const now = was < 0 || w.time < 0.1 ? open : was + clamp(open - was, -dt * 1.8, dt * 0.75);
      wide.set(id, now);
      if (!near(hero, x, y, z, 40)) continue;
      const swing = smooth(0, 1, now) * 1.72 * to;
      const [c, s] = [cos(along), sin(along)];
      leaves.put(m.makeRotationY(along - swing).setPosition(x - 1.88 * c, y, z + 1.88 * s));
      leaves.put(m.makeRotationY(along + PI + swing).setPosition(x + 1.88 * c, y, z - 1.88 * s));
    }
  }

  function firstRooms({ w, hero }: Scene): void {
    if (near(hero, 24, 0, 3, 34)) CHAIRS.forEach(([x, z], i) => {
      // Never while he looks.
      const off = Math.atan2(x - hero.x, z - hero.z) - hero.yaw;
      if (!turned[i] && w.s > S.parlour - 14 && w.s < S.wet && abs(Math.atan2(sin(off), cos(off))) > 1.25) turned[i] = true;
      const to = turned[i] ? DOOR : FIRE;
      chairs.put(m.makeRotationY(Math.atan2(to.x - x, to.z - z) + sin(i * 5) * 0.1).setPosition(x, 0, z));
    });
    if (w.s < 1) turned.fill(false);
    // The coats, until somebody wears them.
    if (w.beats["lamps-behind"]?.begun === null && near(hero, -41, 0, 12, 40)) for (let i = 0; i < 24; i++) {
      const sways = sin(w.dream * 0.9 + i * 0.8) * 0.03 + draughtAt(breathOf(w)) * 0.09;
      coats[(i * 7) % 4]!.put(m.makeRotationZ(sways).multiply(n.makeRotationY(PI / 2 + sin(i * 3.1) * 0.22)).setPosition(-41, 1.93, 5.5 + i * 0.54));
    }
  }

  function roof(scene: Scene, house: House): void {
    const { w, hero, dream } = scene;
    const { one } = house;
    const top = ATTIC + ROOM;
    // It rains in.
    if (hero.x < -12) for (const { x, z, tub, at } of drops) {
      const k = (dream * 0.62 + at) % 1;
      const fall = clamp(k / 0.42);
      const low = ATTIC + (tub ? 0.3 : 0);
      if (k < 0.42) {
        const y = top - (top - low) * fall * fall;
        quick.beam([x, y, z], [x, min(top, y + 0.16 + 0.5 * fall), z], 0.012, hex("#b8cde0"), 0.55);
      } else if (k < 0.7) quick.hoop([x, low + 0.02, z], 0.05 + (k - 0.42) * 1.1, 0.014, hex("#8fa9c4"), 0.5 * (1 - (k - 0.42) / 0.28), 10);
    }
    // The bale.
    const at = one.bale;
    const lean = Math.atan2(at - BALE.z, ROOM);
    bale.put(m.makeRotationX(-lean).setPosition(BALE.x, ATTIC + 1.15 + (1 - cos(lean)) * 1.2, at));
    quick.beam([BALE.x, ATTIC + 2.2 + (1 - cos(lean)) * 1.2, at - sin(lean) * 1.0], [BALE.x, top - 0.1, BALE.z], 0.07, TONE.linenDark);
    // Three ropes over the beams to the weight above its drum.
    const up = ATTIC + 3.5 - one.weight * 0.46;
    const drop = one.ropes.reduce((most, { gone }) => (gone !== null && gone < 1 ? max(most, sin(gone * 24) * 0.09 * (1 - gone)) : most), 0);
    weight.at(DRUM.x, up + drop, DRUM.z);
    const hangsAt = up + 1.05 + drop;
    one.ropes.forEach(({ gone, bolt }, i) => {
      const spot = ROPES[i]!;
      const pulley: Vec3 = [spot.x, top - 0.35, spot.z];
      const live = bolt !== null;
      if (gone === null) {
        const swings = live ? 0 : sin(dream * 2.6 + i * 2) * 0.12;
        const mid: Vec3 = [spot.x + swings, spot.y, spot.z + swings * 0.6];
        quick.beam([spot.x, ATTIC, spot.z], mid, 0.075, TONE.linen);
        quick.beam(mid, pulley, 0.075, TONE.linen);
        quick.beam(pulley, [DRUM.x, hangsAt, DRUM.z], 0.06, TONE.linenDark);
        tied.at(...mid, i);
        if (live) {
          quick.hoop([spot.x, ATTIC + 0.05, spot.z], 0.5, 0.05, AMBER, 0.75 + 0.25 * sin(dream * 5), 16);
          quick.box([spot.x, spot.y, spot.z], [0.2, 0.34, 0.2], AMBER, 1.7);
        }
      } else quick.beam(pulley, [spot.x + sin(dream * 2 + i) * 0.1, top - 1.5, spot.z], 0.06, TONE.linenDark);
    });
    // The dark comes down the stair behind him.
    if (one.dark === null || w.s < S.doll) return;
    for (let i = 0; i < 34; i++) {
      const own = (i * 0.618) % 1;
      const on = pathAt(w.level, clamp(one.dark - own * 6.5, S.doll, S.coats));
      const side = (((i * 0.377) % 1) - 0.5) * 3.7;
      puffs.at(on.x + cos(on.heading) * side, on.y + 0.3 + ((i * 0.271) % 1) * 3.4, on.z - sin(on.heading) * side, dream * 0.5 + i, 0.75 + 0.5 * own + 0.1 * sin(dream * 2 + i));
    }
  }

  function wash(scene: Scene, house: House): void {
    const { w, hero, dream, mover, dt } = scene;
    const { one } = house;
    const t = breathOf(w);
    WASH.rows.forEach((_, row) => WASH.at.forEach((__, k) => {
      const at = mover(sheetName(row, k));
      linen[(row + k) % 2]!.put(m.makeRotationX(sin(dream * 1.1 + row) * 0.03).multiply(n.makeRotationZ(draughtAt(t) * 0.05 * (row % 2 ? -1 : 1))).setPosition(at.x, WASH.rope, at.z));
    }));
    for (const { x, z, left } of one.bundles) {
      const y = left > 0 ? min(ROOM - 0.2, left * left * 5.5 * (BUNDLE.warns / 1.4)) : 0;
      bundles.put(m.makeRotationY(x * 7).multiply(n.makeScale(1, left > 0 ? 1 : 0.62 + 0.3 * min(1, max(0, -left - 0.1)), 1)).setPosition(x, Y.paper + y, z));
    }
    // The rollers turn as the house draws in, and turn back as it lets go.
    const pull = draughtAt(t);
    rolled += pull * MANGLE.draws * dt;
    const mid = (MANGLE.x0 + MANGLE.x1) / 2;
    const z = (MANGLE.rollers + MANGLE.back) / 2;
    roller.put(m.makeRotationX(rolled / 0.52).setPosition(mid, Y.paper + 0.6, z + 0.18));
    roller.put(m.makeRotationX(-rolled / 0.52).setPosition(mid, Y.paper + 1.68, z + 0.18));
    const each = 1.4;
    for (let at = MANGLE.rollers + ((((-rolled % each) + each) % each)); at < MANGLE.end; at += each) {
      quick.box([mid, Y.paper + 0.018, at], [MANGLE.x1 - MANGLE.x0 - 1.4, 0.012, 0.16], scale(TONE.linenDark, 0.75));
      for (const s of [-1, 1]) quick.box([mid + s * 2.4, Y.paper + 0.018, at + each / 2], [0.55, 0.012, 0.55], scale(TONE.brass, 0.7), 0, [0, PI / 4, 0]);
    }
    if (pull > 0.12) quick.box([mid, Y.paper + 0.06, MANGLE.rollers + MANGLE.bites], [MANGLE.x1 - MANGLE.x0 - 0.6, 0.03, 0.09], EMBER, 1.1 * pull);
    if (hero.z > 4) return;
    COCKS.forEach(({ at, heading }, i) => {
      const { bolt, gone } = one.cocks[i]!;
      cock[bolt !== null ? 1 : 0].put(m.makeRotationY(heading).multiply(n.makeRotationZ(gone === null ? 0 : min(PI * 1.5, gone * 9))).setPosition(at.x, at.y, at.z));
      if (bolt !== null) quick.hoop([at.x + sin(heading) * 0.9, Y.paper + 0.05, at.z + cos(heading) * 0.9], 0.45, 0.05, AMBER, 0.7 + 0.3 * sin(dream * 4 + i), 16);
    });
  }

  function lodgers({ dream, dt }: Scene, house: House): void {
    const { one } = house;
    SLAMS.forEach(({ x, y, z, heading }, i) => {
      const [c, s] = [cos(heading), sin(heading)];
      const shakes = one.slams.some(({ door, zone }) => door === i && zone.hit === null) ? sin(dream * 38) * 0.035 : 0;
      slams.put(m.makeRotationY(heading - one.doors[i]! * 1.62 + shakes).setPosition(x - 0.84 * c + s * 0.05, y, z + 0.84 * s + c * 0.05));
    });
    NUMBERED.forEach((_, i) => {
      rings[i] = max(0, rings[i]! - dt * 0.6);
      const x = BOARD.x + 1.5 - (i % 5) * 0.75;
      bells.put(m.makeRotationZ(sin(dream * 26) * 0.42 * rings[i]!).setPosition(x, Y.paper + (i < 5 ? 2.32 : 1.7), BOARD.z - 0.13));
      if (rings[i]! > 0.02) quick.hoop([x, Y.paper + (i < 5 ? 2.12 : 1.5), BOARD.z - 0.2], 0.2, 0.012, AMBER, rings[i]!, 10);
    });
    HANDLES.forEach(({ x, y, z, heading }, i) => {
      turns[i] = max(0, turns[i]! - dt * 0.75);
      const down = smooth(0, 0.3, turns[i]!) * (1 - smooth(0.85, 1, turns[i]!));
      const f = [cos(heading), sin(heading)] as const;
      levers.put(m.makeRotationY(heading).multiply(n.makeRotationZ(down * 0.85)).setPosition(x + 0.36 * f[0] + f[1] * 0.1, y + 1.02, z - 0.36 * f[1] + f[0] * 0.1));
    });
  }

  /** The gate that has a fire behind it, and the pantry, before and after. */
  function pantry({ w, dream }: Scene, house: House): void {
    const laid = w.beats["hats"]?.begun !== null;
    (laid ? forOne : banquet).at(0, Y.paper, 0);
    const { heat } = house.one;
    if (heat < 0.02 || w.off.has("fire-gate")) return;
    const { x, z, hw } = GATES["fire-gate"];
    for (let i = 0; i <= 14; i++) quick.beam([x - hw + (i * hw) / 7, Y.paper + 0.1, z - 0.02], [x - hw + (i * hw) / 7, Y.paper + 2.7, z - 0.02], 0.03, EMBER, heat * (0.75 + 0.25 * sin(dream * 3 + i * 1.3)));
    for (const y of [0.12, 1.4, 2.66]) quick.beam([x - hw, Y.paper + y, z - 0.02], [x + hw, Y.paper + y, z - 0.02], 0.04, EMBER, heat * 0.9);
  }

  function zones({ w, dream }: Scene): void {
    for (const zone of w.zones) {
      if (!OWN.includes(zone.kind)) continue;
      const strong = warns(zone);
      if (zone.kind !== "house-steam" || zone.hw === undefined || zone.hd === undefined) continue;
      const grown = zone.hit === null ? 0.25 * clamp(zone.t / zone.warn) : 1;
      for (let i = 0; i < 26; i++) {
        const [a, b, c] = [(i * 0.618 + dream * 0.21) % 1, (i * 0.377 + dream * 0.13) % 1, (i * 0.271 + dream * 0.4) % 1];
        steam.at(zone.x + (a - 0.5) * 2 * zone.hw, zone.y + 0.2 + c * 2.3 * grown, zone.z + (b - 0.5) * 2 * zone.hd, i, (0.25 + 0.55 * (1 - abs(c - 0.5))) * grown * strong);
      }
    }
  }

  return {
    things, draws: [...OWN, "house-rope", "steam-cock"],
    show(scene, house) {
      const { w, hero } = scene;
      if (w.time < before) turned.fill(w.s > S.parlour + 8);
      before = w.time;
      doors(scene);
      if (w.s > S.ramp2 + 40) return;
      firstRooms(scene);
      if (hero.y > 3.2) roof(scene, house);
      if (hero.y < Y.paper + 3 && hero.y > Y.paper - 3) {
        if (hero.z < 38 && hero.x < 45) wash(scene, house);
        if (hero.z < 52 && hero.x > 12) lodgers(scene, house);
        if (hero.z > 30 && hero.x > 10) pantry(scene, house);
      }
      zones(scene);
    },
    happen(event) {
      if (event.kind !== "own") return;
      const at = { x: event.x, y: event.y, z: event.z };
      const play = (sound: string, loud: number, pace = 1): true => (kit.sound(sound, at, loud, pace), true);
      const flies = (count: number, color: string, fast = 3, size = 0.08): void => kit.burst([at.x, at.y, at.z], count, hex(color), fast, size);
      const nearest = (list: readonly { x: number; z: number }[]): number => list.reduce((best, one, i) => (Math.hypot(one.x - at.x, one.z - at.z) < Math.hypot(list[best]!.x - at.x, list[best]!.z - at.z) ? i : best), 0);
      switch (event.what) {
        case "bale-hits": return play("pursuer-slam", 0.9, 0.8);
        case "house-rope-breaks":
          flies(16, "#ffb02e", 3, 0.06);
          return play("boss-snap", 1.1, 1.1);
        case "weight-drops":
          kit.shake(0.45);
          return play("boss-land", 1.4, 0.6);
        case "steam-cock-breaks":
          flies(12, "#ffb02e");
          return play("boss-free", 1, 1.3);
        case "mangle-bites":
          kit.shake(0.3);
          return play("teeth-bite", 1.4, 0.5);
        case "bell-rings":
          rings[nearest(NUMBERED)] = 1;
          return play("clock-bell", 0.55, 1.7);
        case "handle-turns":
          turns[nearest(HANDLES)] = 1;
          return play("clock-tick", 0.9, 0.55);
        case "door-slams":
          kit.shake(0.18);
          return play("sleeper-slam", 0.8, 1.1);
      }
    },
  };
}
const OWN: readonly string[] = ["house-bundle", "house-slam", "house-steam"];

// ---------- What it is made of ----------

/** Bedding, rolled and roped; its zero is its middle. */
function baleOf({ mesh, next }: Site): void {
  const id = mesh.freshId();
  mesh.lathe(0, -1.05, 0, [[0, 0], [0.72, 0.05], [1.02, 0.4], [1.12, 1.0], [1.0, 1.65], [0.62, 1.98], [0.18, 2.1], [0.2, 2.35], [0.34, 2.5], [0, 2.52]], fine(TONE.linenDark, { id }), 13);
  for (const [h, r] of [[-0.7, 1.05], [-0.05, 1.14], [0.6, 1.0]] as const) mesh.lathe(0, h, 0, [[r - 0.02, 0], [r + 0.05, 0.04], [r - 0.02, 0.09]], fine(TONE.woodLit), 14);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * PI * 2;
    mesh.wire([[0.7, -1.0], [1.13, -0.3], [1.1, 0.4], [0.3, 1.05]].map(([r, h]) => [sin(a) * r!, h!, cos(a) * r!] as Vec3), 0.035, fine(TONE.woodLit), 4);
    const f = frameAt(mesh, sin(a + 0.6) * 1.0, 0, cos(a + 0.6) * 1.0, a + 0.6);
    drape(mesh, f, -0.35, 0.35, 0.5, -1.0 - next() * 0.4, fine(vary(next, TONE.linen, 0.12), { id: mesh.freshId() }), { folds: 2, deep: 0.06, next, rows: 2 });
  }
}
/** The weight of the gate: iron, as heavy as a piano. */
function mass({ mesh }: Site): void {
  const iron = fine(TONE.iron, { id: mesh.freshId() });
  mesh.lathe(0, 0, 0, [[0, 0], [0.72, 0], [0.86, 0.12], [0.86, 0.72], [0.66, 0.9], [0.2, 0.95], [0.2, 1.1], [0, 1.1]], iron, 14);
  for (const h of [0.16, 0.6]) mesh.lathe(0, h, 0, [[0.86, 0], [0.92, 0.04], [0.86, 0.09]], fine(TONE.ironLit), 14);
  for (let i = 0; i < 7; i++) knob(mesh, [sin(i * 0.9) * 0.87, 0.42, cos(i * 0.9) * 0.87], 0.05, fine(TONE.brass), 6);
}
const knotOf = ({ mesh }: Site): void => {
  for (const h of [-0.1, 0, 0.1]) mesh.lathe(0, h - 0.05, 0, [[0.05, 0], [0.12, 0.05], [0.05, 0.1]], fine(TONE.woodLit), 8);
};
/** A bed sheet on its line, its zero on the line. */
function sheet({ mesh, next }: Site, i: number): void {
  const f = frameAt(mesh, 0, 0, 0, 0);
  drape(mesh, f, -WASH.hw, WASH.hw, 0.02, -WASH.high - 0.1, { color: vary(next, i ? TONE.linen : scale(TONE.linen, 0.9), 0.05), id: mesh.freshId(), glow: 0.16 }, { folds: 9, deep: 0.05, next, torn: 0.1, rows: 3 });
  for (const x of [-1.5, -0.5, 0.5, 1.5]) mesh.box(x, -0.06, 0, 0.03, 0.14, 0.07, fine(TONE.woodLit), "");
  // It has been washed often, and it has not come out.
  if (i) for (let k = 0; k < 5; k++) for (const s of [0.075, -0.075]) f.sheet([[0.5 + k * 0.05, -1.2 - k * 0.1, s], [0.8 - k * 0.03, -1.25 - k * 0.1, s], [0.78, -1.36 - k * 0.1, s], [0.46 + k * 0.04, -1.32 - k * 0.1, s]], [0, 0, s], { color: scale(TONE.patch, 1.15) });
}
function bundle({ mesh, next }: Site): void {
  mesh.lathe(0, 0, 0, [[0, 0], [0.42, 0.03], [0.62, 0.25], [0.55, 0.55], [0.2, 0.78], [0.12, 0.85], [0.26, 1.02], [0, 0.96]], fine(vary(next, TONE.linen, 0.08), { id: mesh.freshId() }), 9);
  mesh.lathe(0, 0.78, 0, [[0.14, 0], [0.18, 0.04], [0.14, 0.08]], fine(TONE.woodLit), 8);
}
/** One of the two rollers, along x, its zero in its middle. */
function rollerOf({ mesh, next }: Site): void {
  const [half, r, sides] = [(MANGLE.x1 - MANGLE.x0) / 2 - 0.34, 0.51, 14];
  const ids = [mesh.freshId(), mesh.freshId()];
  for (let i = 0; i < sides; i++) {
    const [a, b] = [(i / sides) * PI * 2, ((i + 1) / sides) * PI * 2];
    const p = (x: number, at: number, k = r): Vec3 => [x, cos(at) * k, sin(at) * k];
    face(mesh, [p(-half, a), p(half, a), p(half, b), p(-half, b)], [0, cos((a + b) / 2), sin((a + b) / 2)], fine(vary(next, scale(TONE.woodLit, 1.2), 0.1), { id: ids[i % 2]!, glow: 0.1 }));
    for (const x of [-half + 0.1, 0, half - 0.1]) mesh.bar(p(x, a, r + 0.012), p(x, b, r + 0.012), 0.035, fine(TONE.iron), 4);
  }
}
/** A wheel on a pipe; amber while it can be shot. */
function tap({ mesh }: Site, live: boolean): void {
  const look = live ? fine(AMBER, { glow: 1.5 }) : fine(TONE.brass);
  const ring = Array.from({ length: 13 }, (_, i): Vec3 => [sin((i / 12) * PI * 2) * 0.3, cos((i / 12) * PI * 2) * 0.3, 0.06]);
  mesh.wire(ring, 0.04, look, 5);
  for (let i = 0; i < 4; i++) mesh.bar([0, 0, 0.06], [sin((i / 4) * PI * 2) * 0.3, cos((i / 4) * PI * 2) * 0.3, 0.06], 0.026, look, 5);
  mesh.bar([0, 0, -0.22], [0, 0, 0.1], 0.06, fine(TONE.ironLit), 7);
}
function bell({ mesh }: Site): void {
  mesh.wire([[0, 0, 0], [0, -0.07, 0.05], [0, -0.12, 0]], 0.012, fine(TONE.iron), 4);
  mesh.lathe(0, -0.3, 0, [[0.1, 0], [0.085, 0.03], [0.06, 0.12], [0.035, 0.17], [0, 0.18]], fine(TONE.brass, { glow: 0.15 }), 10);
  mesh.lathe(0, -0.33, 0, [[0, 0], [0.022, 0.025], [0, 0.05]], fine(TONE.iron), 6);
}
const cloud = (mesh: PaintMesh): void => mesh.lathe(0, -0.8, 0, [[0, 0], [0.55, 0.15], [0.85, 0.6], [0.78, 1.1], [0.4, 1.5], [0, 1.6]], fine(scale(TONE.linen, 1.12), { glow: 0.3 }), 8);

const TABLE = { x: 39.6, z: 40.6, long: 6.4 } as const;
function tableTop({ mesh }: Site): ReturnType<typeof frameAt> {
  const f = frameAt(mesh, TABLE.x, 0, TABLE.z, PI / 2);
  f.box(0, 0.76, 0, TABLE.long, 0.09, 1.5, fine(TONE.wood), { bevel: 0.015 });
  for (const x of [-1, 0, 1]) for (const z of [-0.58, 0.58]) f.box(x * (TABLE.long / 2 - 0.3), 0, z, 0.12, 0.76, 0.12, fine(TONE.wood));
  return f;
}
/** The banquet that nobody came to. */
function feast(site: Site): void {
  const { mesh } = site;
  const f = tableTop(site);
  for (const x of [-2.5, -0.85, 0.85, 2.5]) {
    mesh.lathe(...f.at(x, 0.85, 0), [[0.36, 0], [0.38, 0.04], [0.22, 0.06], [0, 0.06]], fine(TONE.ironLit), 11);
    mesh.lathe(...f.at(x, 0.91, 0), [[0.25, 0], [0.24, 0.12], [0.12, 0.24], [0.03, 0.27], [0.04, 0.32], [0, 0.34]], fine(TONE.brass), 11);
    for (const s of [-1, 1]) {
      mesh.lathe(...f.at(x, 0.85, s * 0.52), [[0.15, 0], [0.17, 0.02], [0, 0.02]], fine(TONE.bone), 9);
      chair(site, frameAt(mesh, ...f.at(x, 0, s * 1.15), PI / 2 + (s > 0 ? PI : 0)));
    }
  }
  for (const x of [-1.7, 1.7]) waxCandles(site, ...f.at(x, 0.85, 0), 3, 0.1);
}
/** The same table, cleared, and laid for one. The chair is drawn back. */
function single(site: Site): void {
  const { mesh } = site;
  const f = tableTop(site);
  f.box(0, 0.85, 0, TABLE.long - 0.1, 0.012, 1.42, fine(TONE.linen));
  for (const s of [-1, 1]) drape(mesh, frameAt(mesh, ...f.at(0, 0, s * 0.76), PI / 2 + (s < 0 ? PI : 0)), -TABLE.long / 2 + 0.05, TABLE.long / 2 - 0.05, 0.86, 0.42, { color: TONE.linen, id: mesh.freshId() }, { folds: 14, deep: 0.03, torn: 0.04, rows: 1 });
  mesh.lathe(...f.at(0, 0.865, -0.46), [[0.19, 0], [0.21, 0.02], [0.12, 0.03], [0, 0.025]], fine(TONE.bone), 12);
  f.box(0.3, 0.865, -0.46, 0.16, 0.03, 0.24, fine(hex("#3a5f8c")), { bevel: 0.01 });
  for (const x of [-0.28, -0.33]) f.box(x, 0.865, -0.46, 0.022, 0.012, 0.25, fine(TONE.ironLit));
  waxCandles(site, ...f.at(0, 0.865, 0.1), 1, 0);
  chair(site, frameAt(mesh, ...f.at(-0.25, 0, -1.6), PI / 2 + 0.4));
}
