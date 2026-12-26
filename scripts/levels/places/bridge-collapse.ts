import * as THREE from "three";
import { DOCK, type DockOwn, SCOW, STRIPS } from "../../../src/levels/places/bridge-dock";
import { type BridgeOwn, HUB, WATER } from "../../../src/levels/places/bridge-plan";
import { WHEN } from "../../../src/levels/foes/leviathan";
import { ahead, type Happening, type World, type Zone } from "../../../src/levels/world";
import { hex, random, type Rgb } from "../../../src/ui/campaign/town/mesh";
import { createHerd } from "../../arena/creatures/herd";
import { coil, tailAt, within } from "../creatures/leviathan-coil";
import type { Kit, Scene } from "../things";
import { createCarried, createPools, type Pools } from "./bridge-paint";
import { chainMesh, HANGS, LOCK, lockMesh, scowMesh, stripMesh } from "./bridge-dockyard";
import type { River } from "./bridge-water";

/** What the Leviathan tears down: the landing strip by strip, the scow, and the lock that falls behind it. And its tail over the swinging span. */

const [GOLD, EMBER, HOT, DULL, FOAM, PALE] = [hex("#ffd75e"), hex("#ff4a22"), hex("#ff8a4a"), hex("#8a2412"), hex("#eef7f0"), hex("#8fc4be")];
const FAR = -1;
const Z = HUB.z;
const smooth = (a: number, b: number, v: number): number => {
  const k = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return k * k * (3 - 2 * k);
};

export interface Water {
  river: River;
  splash(x: number, y: number, z: number, wide: number, deep: number, count: number, high: number, blown?: number): void;
  drop(x: number, y: number, z: number, v: [number, number, number], size: number, lasts: number, color?: Rgb): void;
}
/** A crack over a strip: where it goes, piece by piece, in the strip's own metres, and how far along the whole each piece begins, 0..1. */
interface Rift { from: readonly [number, number]; to: readonly [number, number]; begins: number; wide: number }
const riftsOf = (hw: number, seed: number): readonly Rift[] => {
  const next = random(seed * 37 + 5);
  const all: Rift[] = [];
  const steps = 13;
  let x = (next() - 0.5) * hw;
  for (let i = 0; i < steps; i++) {
    const to = Math.max(-hw + 0.3, Math.min(hw - 0.3, x + (next() - 0.5) * 2.1));
    const [a, b] = [-7 + (14 * i) / steps, -7 + (14 * (i + 1)) / steps];
    all.push({ from: [x, a], to: [to, b], begins: (i / steps) * 0.6, wide: 0.13 });
    // Every second knee throws a branch to the strip's edge.
    if (i % 2) {
      const side = next() < 0.5 ? -1 : 1;
      const [mx, mz] = [to + side * (0.5 + next() * 0.7), b + (next() - 0.3) * 1.1];
      const end = Math.max(-6.9, Math.min(6.9, mz + (next() - 0.5) * 1.4));
      all.push({ from: [to, b], to: [mx, Math.max(-6.9, Math.min(6.9, mz))], begins: 0.25 + (i / steps) * 0.5, wide: 0.09 });
      if (Math.abs(mx) < hw) all.push({ from: [mx, Math.max(-6.9, Math.min(6.9, mz))], to: [side * (hw - 0.05), end], begins: 0.4 + (i / steps) * 0.5, wide: 0.06 });
    }
    x = to;
  }
  return all;
};

export function createCollapse(kit: Kit, { river, splash, drop }: Water, gaze: THREE.Vector4) {
  const { view, quick } = kit;
  const strips = STRIPS.map(({ from, to }, i) => ({ middle: (from + to) / 2, hw: (to - from) / 2, body: createCarried(view, stripMesh(i)), rifts: riftsOf((to - from) / 2, i + 1) }));
  const pools: Pools[] = STRIPS.map(({ from, to }) => createPools(view, [{ x0: from, x1: to, z0: Z - 6.9, z1: Z + 6.9, y: FAR + 0.04, wet: 1.02 }]));
  const [scow, lock] = [createCarried(view, scowMesh()), createCarried(view, lockMesh(), gaze)];
  const chain = kit.thing(chainMesh(), 2);
  const tail = createHerd(view, coil, 1);
  const [place, turn, spin, one, pos] = [new THREE.Matrix4(), new THREE.Euler(0, 0, 0, "YXZ"), new THREE.Quaternion(), new THREE.Vector3(1, 1, 1), new THREE.Vector3()];
  const at = (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0): THREE.Matrix4 => place.compose(pos.set(x, y, z), spin.setFromEuler(turn.set(rx, ry, rz)), one);
  let [heard, poured] = [0, 0];

  const showStrips = (dock: DockOwn, dt: number, dream: number): void => strips.forEach(({ middle, hw, body, rifts }, i) => {
    const { cracks, falls } = dock.strips[i]!;
    pools[i]!.stand(falls === null);
    if (falls !== null) {
      // One side lets go first; under water nobody sees it any more.
      const lean = i === 3 ? 0.35 : i < 3 ? -1 : 1;
      const y = FAR - 0.06 - 5.2 * falls ** 2;
      body.put(falls > 1.6 ? null : at(middle, y, Z, 0.5 * falls ** 1.5 * (i % 2 ? -1 : 1), 0, lean * 0.75 * falls ** 1.4));
      if (falls < 1 && Math.random() < dt * 40) splash(middle, WATER, Z + (Math.random() - 0.5) * 13, hw, 0.6, 5, 5);
      return;
    }
    if (cracks === null) return body.put(at(middle, FAR, Z));
    const wild = Math.min(1, cracks / 1.3);
    // It trembles no more than a finger's breadth: he still stands on it.
    body.put(at(middle, FAR - 0.02 * wild + 0.012 * wild * Math.sin(dream * 47 + i), Z, 0.0012 * Math.sin(dream * 39 + i), 0, 0.004 * wild * Math.sin(dream * 31 + i * 2)));
    const burns = i !== 3;
    for (const { from: [ax, az], to: [bx, bz], begins, wide } of rifts) {
      const k = Math.min(1, (cracks / 0.75 - begins) / 0.18);
      if (k <= 0) continue;
      const [tx, tz] = [ax + (bx - ax) * k, az + (bz - az) * k];
      const long = Math.hypot(tx - ax, tz - az) + 0.03;
      const heading = Math.atan2(tx - ax, tz - az);
      const mid = (up: number): [number, number, number] => [middle + (ax + tx) / 2, FAR + up, Z + (az + tz) / 2];
      quick.box(mid(0.035), [wide * (1.4 + wild), 0.012, long], burns ? DULL : hex("#0d1a1f"), burns ? 0.5 : 0, [0, heading, 0]);
      if (burns) quick.box(mid(0.045), [wide * 0.62, 0.014, long], k < 1 ? HOT : EMBER, (k < 1 ? 2.4 : 1.25) + 0.5 * Math.sin(dream * 17 + begins * 40), [0, heading, 0]);
      if (burns && Math.random() < dt * 1.2) drop(middle + tx, FAR + 0.05, Z + tz, [(Math.random() - 0.5) * 1.2, 1.5 + Math.random() * 2, (Math.random() - 0.5) * 1.2], 0.03, 0.6, HOT);
    }
  });
  /** The edges of what burns under his feet, so that it is told as every other danger is. */
  const showStrip = (zone: Zone, dream: number): void => {
    const near = Math.min(1, zone.t / zone.warn);
    const glow = zone.t < zone.warn ? 0.6 + near : 1.4 + 0.4 * Math.sin(dream * 12);
    for (const s of [-1, 1]) {
      quick.box([zone.x + s * (zone.hw! - 0.06), zone.y + 0.05, zone.z], [0.08, 0.025, zone.hd! * 2], EMBER, glow);
      quick.box([zone.x, zone.y + 0.05, zone.z + s * (zone.hd! - 0.06)], [zone.hw! * 2, 0.025, 0.08], EMBER, glow);
    }
  };

  /** Gold is the way on: chevrons that run to every edge he can leap from, and a line where he will land. */
  const showLeaps = (w: World<BridgeOwn>, hero: Scene["hero"], dream: number): void => {
    for (const { id, from, to, wide = 1 } of w.level.leaps ?? []) {
      const flees = id === "to-scow" || id === "to-dock";
      const climbs = from.y > 1 || to.y > 1;
      if ((!flees && !climbs) || (id !== undefined && w.off.has(id)) || w.flags.has("lock-shut")) continue;
      const far = Math.hypot(hero.x - from.x, hero.z - from.z);
      if (far > (flees ? 26 : 9) || hero.y < Math.min(from.y, to.y) - 0.6 || (id === "to-scow" && hero.z > from.z + 1) || (id === "to-dock" && hero.z > to.z + 0.5)) continue;
      const long = Math.hypot(to.x - from.x, to.z - from.z);
      const [ux, uz] = [(to.x - from.x) / long, (to.z - from.z) / long];
      const heading = Math.atan2(ux, uz);
      for (let i = 0; i < (flees ? 4 : 2); i++) {
        const [x, z] = [from.x - ux * (0.35 + i * 0.75), from.z - uz * (0.35 + i * 0.75)];
        // On the scow there is room for three.
        if (id === "to-dock" && i > 2) continue;
        const y = from.y + (id === "to-dock" ? 0.05 + i * 0.06 : 0.05);
        const glow = 0.6 + 1.2 * Math.max(0, Math.cos(dream * 8 + i * 1.3));
        for (const s of [-1, 1]) quick.box([x + uz * s * 0.32 - ux * 0.16, y, z - ux * s * 0.32 - uz * 0.16], [0.82, 0.02, 0.13], GOLD, glow, [0, heading + s * 0.7, 0]);
      }
      if (flees || w.foes.length === 0) quick.box([to.x, to.y + 0.05, to.z], [wide * 2, 0.02, 0.09], GOLD, 0.9 + 0.4 * Math.sin(dream * 6), [0, heading, 0]);
    }
  };

  const showScow = (dock: DockOwn, dream: number): void => {
    const t = dock.scow;
    const tilt = Math.atan2(-SCOW.lists, SCOW.hd * 2);
    if (t === null) {
      const bobs = 0.018 * Math.sin(dream * 1.3);
      scow.put(at(SCOW.x, SCOW.y + SCOW.lists / 2 + bobs, SCOW.z, tilt, 0, 0.004 * Math.sin(dream * 0.9)));
      river.foam(7, SCOW.x, SCOW.z, SCOW.hw - 0.3, SCOW.hd - 0.3);
      return;
    }
    // Something heaves it up before it goes down.
    const y = SCOW.y + SCOW.lists / 2 + 0.7 * Math.sin(Math.min(1, t / 0.5) * Math.PI) - 1.9 * Math.max(0, t - 0.35) ** 2;
    scow.put(t > 2.2 ? null : at(SCOW.x + t * 0.5, y, SCOW.z - 0.2 * t, tilt - 0.35 * t, 0.2 * t, 0.75 * smooth(0.1, 1.6, t)));
    if (t < 2.6) river.foam(7, SCOW.x, SCOW.z, 1.6, 1.2);
    else river.foam(7, 0, 0, -1, -1);
  };

  const showLock = (dock: DockOwn, dt: number, beast: boolean): void => {
    // It falls as heavy things do, and jumps once in its grooves.
    const y = DOCK.sill + HANGS * (1 - dock.gate ** 2);
    lock.put(at(LOCK.x, y, LOCK.z));
    const top = DOCK.sill + HANGS + LOCK.high + 0.45;
    chain.clear();
    for (const x of [-1.3, 1.3]) {
      const long = top - (y + LOCK.high);
      chain.put(new THREE.Matrix4().makeScale(1, long, 1).setPosition(LOCK.x + x, y + LOCK.high, LOCK.z));
    }
    chain.show();
    // As long as it stands open and the river is in uproar, water comes over the sill; afterwards it only weeps through the joints.
    poured += dt;
    if (dock.scow === null || poured < 0.025) return;
    poured = 0;
    const open = dock.gate < 1;
    for (let i = 0; i < (open ? 5 : 1); i++) {
      const x = LOCK.x + (Math.random() - 0.5) * (open ? 4.6 : 4.4);
      drop(x, DOCK.sill + (open ? 0.05 + Math.random() * 0.25 : Math.random() * 1.2), DOCK.z0 + 0.05, [(Math.random() - 0.5) * 0.6, 0.2, open ? 1.6 + Math.random() * 1.6 : 0.5], open ? 0.05 + Math.random() * 0.08 : 0.03, 0.8);
    }
    if (open && beast) splash(LOCK.x, WATER, DOCK.z0 - 1.4, 2.2, 0.6, 4, 4.4);
  };

  // ---------- Its tail over the swinging span ----------

  const showSweep = (w: World<BridgeOwn>, eye: Scene["eye"], dream: number): void => {
    tail.clear();
    const { sweep } = w.own;
    if (sweep) {
      const { x, y, z, turn: heading, t } = sweep;
      const from = { x, y, z, heading };
      const [dx, dz, sin, cos] = [eye[0] - x, eye[2] - z, Math.sin(heading), Math.cos(heading)];
      if (!within(t, [dx * cos - dz * sin, eye[1] - y, dx * sin + dz * cos])) tail.add(from, { act: "crash", t, time: dream, seed: 1, way: 0, speed: { ahead: 0, left: 0 } });
      const { locks, over, slides, sinks, gone } = WHEN.coil;
      for (const [when, sound, loud, pace] of [[locks + 0.08, "boss-sweep", 1.9, 0.6], [slides, "boss-creak", 1.4, 0.5], [sinks, "boss-slump", 1.8, 0.7]] as const) if (heard < when && t >= when) kit.sound(sound, sweep, loud, pace);
      heard = t;
      if ((t > locks && t < over) || (t > sinks && t < gone)) {
        const [left, up, front] = tailAt(t);
        const p = ahead(from, front, left, up);
        if (up > -0.5) splash(p.x, p.y, p.z, 0.3, 0.3, 2, 1.4);
      }
      if (t > locks) for (const left of [-7.9, 7.9]) {
        const p = ahead(from, 0, left);
        if (left < 0 || (t > over && t < sinks + 0.25)) splash(p.x, WATER + 0.3, p.z, 0.8, 0.8, 1, 3.2);
      }
    } else heard = 0;
    tail.show();
  };
  const showSwept = (zone: Zone): void => {
    const near = Math.min(1, zone.t / zone.warn);
    const [hw, hd, heading] = [zone.hw!, zone.hd!, zone.turn ?? 0];
    const spot = (left: number, front: number, up = 0.05): [number, number, number] => { const p = ahead({ x: zone.x, y: zone.y, z: zone.z, heading }, front, left, up); return [p.x, p.y, p.z]; };
    const glow = zone.t < zone.warn ? 0.8 + near : 1.8;
    for (const s of [-1, 1]) {
      quick.box(spot(s * hw, 0), [0.08, 0.03, hd * 2], EMBER, glow, [0, heading, 0]);
      quick.box(spot(0, s * hd), [hw * 2, 0.03, 0.08], EMBER, glow, [0, heading, 0]);
    }
    if (zone.t < zone.warn) quick.box(spot(0, 0, 0.03), [hw * 2 * near, 0.015, hd * 1.86], DULL, 0.5, [0, heading, 0]);
  };

  const answer = ({ what, x, y, z }: Extract<Happening, { kind: "own" }>): boolean => {
    const spot = { x, y, z };
    const wide = (): number => strips.find(({ middle }) => Math.abs(middle - x) < 0.1)?.hw ?? 2;
    switch (what) {
      case "strip-cracks":
        kit.sound("boss-snap", spot, 1.5, 0.75);
        kit.sound("boss-creak", spot, 1.7, 0.7);
        kit.shake(0.9);
        for (let i = 0; i < 5; i++) kit.burst([x + (Math.random() - 0.5) * wide() * 2, FAR + 0.1, z - 6 + i * 3], 4, hex("#8a7050"), 2.6, 0.09);
        return true;
      case "strip-falls":
        for (const s of [-1, 1]) splash(x, WATER, z + s * 4, wide(), 2.6, 90, 8);
        for (let i = 0; i < 6; i++) kit.burst([x + (Math.random() - 0.5) * wide() * 2, FAR, z - 6 + i * 2.4], 5, hex(i % 2 ? "#8a7050" : "#4b3a30"), 5, 0.14);
        kit.sound("pursuer-slam", spot, 2, 0.55);
        kit.sound("wave", spot, 2, 0.6);
        kit.shake(1.8);
        return true;
      case "scow-sinks":
        splash(x, WATER, z, 2.4, 1.8, 170, 8.5);
        kit.sound("boss-snap", spot, 1.8, 0.55);
        kit.sound("wave", spot, 2.2, 0.55);
        kit.shake(1.6);
        return true;
      case "sill":
        splash(x, y, z + 0.4, 2.2, 0.8, 110, 5.5);
        kit.sound("boss-slump", spot, 2.4, 0.6);
        kit.sound("wave", spot, 1.8, 0.8);
        kit.shake(2);
        return true;
      case "lock-falls":
        kit.sound("boss-creak", spot, 2.4, 1.2);
        kit.sound("boss-snap", spot, 1.4, 1.2);
        return true;
      case "lock-shut":
        for (let i = 0; i < 7; i++) kit.burst([x - 2.1 + i * 0.7, DOCK.sill + 0.1, z + 0.1], 5, i % 2 ? hex("#ffd9a0") : PALE, 4.2, 0.07);
        splash(x, WATER, z - 0.8, 2.4, 0.5, 120, 7);
        kit.sound("angel-land", spot, 2.4, 0.5);
        kit.sound("clock-bell", spot, 1.6, 0.55);
        kit.shake(3);
        return true;
      case "span-sweep":
        kit.sound("boss-rise", spot, 1.4, 0.8);
        return true;
      case "span-swept":
        for (let left = -4.4; left <= 4.4; left += 1.1) for (const s of [-1, 1]) kit.burst([x + left, y + 0.12, z + s], 3, FOAM, 2.6, 0.09);
        kit.sound("angel-land", spot, 2.2, 0.55);
        kit.sound("pursuer-slam", spot, 1.8, 0.6);
        kit.shake(2);
        return true;
    }
    return false;
  };

  return {
    draws: ["strip", "sweep"],
    show(w: World<BridgeOwn>, { eye, dt, dream, hero }: Scene): void {
      const { dock } = w.own;
      showStrips(dock, dt, dream);
      showScow(dock, dream);
      showLock(dock, dt, w.foes.some((foe) => foe.who === "leviathan"));
      showSweep(w, eye, dream);
      if (!w.meet) showLeaps(w, hero, dream);
      for (const zone of w.zones) {
        if (zone.kind === "strip") showStrip(zone, dream);
        if (zone.kind === "sweep") showSwept(zone);
      }
    },
    mirror: (lamps: Parameters<Pools["mirror"]>[0]): void => pools.forEach((pool) => pool.mirror(lamps)),
    happen: (event: Happening): boolean => event.kind === "own" && answer(event),
  };
}
