import * as THREE from "three";
import type { V3 } from "../../../src/arena/banisher";
import { type Eel, lampOf } from "../../../src/levels/foes/lampeel";
import { DOCK } from "../../../src/levels/places/bridge-dock";
import { BITE } from "../../../src/levels/places/bridge-river";
import { type BridgeOwn, CARS, FALSE_CAR, FALSE_LAMP, HUB, JAM, LAMPS, PART, SPAN, WATER, WAVES, WINCHES } from "../../../src/levels/places/bridge-plan";
import { BOW, MUD } from "../../../src/levels/places/bridge-ships";
import { HALL, PASSAGE, TURN } from "../../../src/levels/places/bridge-sluices";
import { DEEP, STOP, TUBE } from "../../../src/levels/places/bridge-tram";
import type { Happening, World } from "../../../src/levels/world";
import { hex, type Rgb, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { createHerd } from "../../arena/creatures/herd";
import type { Moment } from "../../arena/creatures/rig";
import { creature as crab } from "../creatures/crab";
import { creature as leviathan } from "../creatures/leviathan";
import { bakeField, type Glim, glim } from "../mood";
import type { Kit, Scene, Shown, Thing } from "../things";
import { P } from "./bridge-iron";
import { type Carried, createCarried, createDabs, createHalos, createPools } from "./bridge-paint";
import { armMesh, beamMesh, cableMesh, cogMesh, doorMesh, FAR, falseLampMesh, GATE, hangerMesh, headMesh, hullMesh, leafMesh, neckMesh, roadGlow, spanMesh, swingMesh, tipMesh, towerGlow, wreckMesh } from "./bridge-pieces";
import { LAMPLIGHT, ROAD_LAMPS, roadLight, type Site, towerLight } from "./bridge-road";
import { arch, FEET } from "./bridge-serpent";
import { createCollapse } from "./bridge-collapse";
import { GUTTERS } from "./bridge-dockyard";
import { createRiver } from "./bridge-water";
import { createFar, isUnderRoof } from "./bridge-far-moves";
import { createUnder } from "./bridge-under-moves";
import { HUT, IN_THE_RIVER } from "./bridge-water-side";
import { HIS_LAMPS, type Weather, weatherIn } from "./bridge-weather";

/** Everything that moves on the Storm Bridge: the river and what swims in it, rain and spray, lamps that die, and all that swings, tips and breaks. */

const [EMBER, AMBER, GOLD, FOAM, SPRAY, RAIN] = [hex("#ff4a22"), hex("#ffb02e"), hex("#ffd75e"), hex("#eef7f0"), hex("#bfe0d6"), hex("#9cc9c2")];
const clamp = (v: number, a = 0, b = 1): number => Math.max(a, Math.min(b, v));
const smooth = (a: number, b: number, v: number): number => {
  const k = clamp((v - a) / (b - a));
  return k * k * (3 - 2 * k);
};
const dice = (n: number): number => {
  const v = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return v - Math.floor(v);
};
/** The same thing a few times, put anew in every picture. */
function several(make: () => Carried, count: number): Pick<Thing, "clear" | "put" | "show"> {
  const all = Array.from({ length: count }, make);
  let used = 0;
  return { clear: () => void (used = 0), put: (place) => all[used++]?.put(place), show: () => all.slice(used).forEach((one) => one.put(null)) };
}
/** Below the river, on it, and high over it: lamps light only what lies on their own storey. */
export const STOREYS = { from: -12.4, each: 9.2, count: 3 } as const;
/** The way the storm blows: from the left of the bridge to its right. */
const WIND = [-4.6, 1.3] as const;

interface Drop {
  at: [number, number, number];
  v: [number, number, number];
  size: number;
  long: number;
  t: number;
  lasts: number;
  color: Rgb;
}
/** A wreck in the gate: where it lies, and how it flies when the crab comes. */
interface Wreck {
  what: "car" | "other" | "beam" | "hull";
  at: Vec3;
  turn: Vec3;
  v: Vec3;
  spin: Vec3;
}
const [JX, JZ] = [JAM.x, JAM.z];
const JAMMED: readonly Wreck[] = [
  { what: "car", at: [JX + 0.22, FAR, JZ - 3.75], turn: [0, 0.07, 0], v: [6, 4, -5], spin: [1.5, 0.8, 2] },
  { what: "other", at: [JX + 0.2, FAR, JZ + 0.15], turn: [0, 3.09, 0.03], v: [9, 5.4, 2.6], spin: [2.6, 0.6, 1.4] },
  { what: "car", at: [JX + 0.24, FAR, JZ + 4], turn: [0, -0.08, 0], v: [6, 4.2, 5.2], spin: [-1.7, -0.8, 2.1] },
  { what: "other", at: [JX + 0.25, FAR + 0.98, JZ - 2], turn: [0.1, 0.12, 0.1], v: [8, 6.4, -3.6], spin: [2.2, 1.6, -1.8] },
  { what: "hull", at: [JX + 0.3, FAR + 1, JZ + 2.2], turn: [0.16, 0.2, 0.36], v: [7, 6.8, 3.8], spin: [-2.4, 1.1, 2.6] },
  // One on its roof, over the place where it would be lowest.
  { what: "other", at: [JX + 0.1, FAR + 2.18, JZ + 0.5], turn: [0.06, 0.34, 3.02], v: [8, 6.6, 1.2], spin: [2.4, -1.3, 1.6] },
  { what: "beam", at: [JX - 0.3, FAR + 0.95, JZ - 0.6], turn: [0.5, 0.12, 0], v: [7, 6, -6], spin: [2, 1.4, 0.4] },
  { what: "beam", at: [JX + 0.55, FAR + 1.25, JZ + 1.2], turn: [-0.42, -0.15, 0], v: [8, 5, 5.4], spin: [-2.4, 0.9, 0.6] },
  { what: "beam", at: [JX - 0.3, FAR + 1, JZ + 4.1], turn: [0.35, 0.1, 0], v: [5, 5.4, 6], spin: [1.8, -1.2, 0.8] },
  { what: "beam", at: [JX - 0.35, FAR + 0.8, JZ - 4.2], turn: [-0.5, 0.1, 0], v: [6, 5, -6.4], spin: [-1.8, 1.4, 1] },
];

export function moves(kit: Kit, site: Site, bounds: readonly [number, number, number, number]): Shown & { draws: readonly string[] } {
  const { view, quick } = kit;
  const river = createRiver(view, IN_THE_RIVER);
  river.lees(CARS);
  const [dabs, halos] = [createDabs(view, 2600), createHalos(view, 150)];
  const [Z, up_] = [HUB.z, 0.019];
  const pools = createPools(view, [
    { x0: -4.55, x1: 4.55, z0: -10.9, z1: 13, y: up_, wet: 0.92 }, { x0: -4.2, x1: 4.2, z0: 13, z1: 34, y: up_, wet: 0.88 }, { x0: -4.34, x1: 4.34, z0: 35.9, z1: 71.9, y: up_, wet: 0.8 },
    { x0: -4.34, x1: 4.34, z0: 93.3, z1: 103.3, y: up_, wet: 0.85 }, { x0: 12.8, x1: 13.8, z0: Z - 4.4, z1: Z + 4.4, y: up_, wet: 0.82 }, { x0: 19.6, x1: 21.5, z0: Z - 4.4, z1: Z + 4.4, y: up_, wet: 0.78 },
    { x0: 51, x1: 65.6, z0: Z - 4.9, z1: Z + 4.9, y: FAR + up_, wet: 0.8 },
    { x0: DOCK.x0, x1: DOCK.x1, z0: DOCK.z0, z1: DOCK.z1, y: DOCK.y + 0.02, wet: 0.94 },
    { x0: 8.6, x1: 23.6, z0: -2.4, z1: 16.6, y: MUD + 0.05, wet: 0.95 }, { x0: 23.6, x1: 35, z0: 7.3, z1: 16.6, y: MUD + 0.05, wet: 0.95 }, { x0: BOW.x0 + 0.2, x1: BOW.x1 - 0.2, z0: BOW.z0 + 0.2, z1: BOW.z1 - 0.2, y: BOW.y + 0.03, wet: 1 },
    { ...STOP, y: DEEP + 0.03, wet: 1 }, { ...TUBE, y: DEEP + 0.034, wet: 0.82 }, { ...HALL, y: DEEP + 0.03, wet: 0.94 }, { ...PASSAGE, y: DEEP + 0.03, wet: 0.95 }, { ...TURN, y: DEEP + 0.031, wet: 0.95 }, ...GUTTERS.map(([x0, x1]) => ({ x0: x0 + 0.12, x1: x1 - 0.12, z0: DOCK.z0, z1: DOCK.z1, y: DOCK.y + 0.024, wet: 0.1 })),
  ]);
  const gaze = new THREE.Vector4();
  createCarried(view, site.edge.mesh, gaze).put(new THREE.Matrix4());
  const [span, hanger, tip] = [createCarried(view, spanMesh(), gaze), createCarried(view, hangerMesh()), createCarried(view, tipMesh(-4.8, 4.8))];
  const halves = [createCarried(view, tipMesh(-4.8, -0.1)), createCarried(view, tipMesh(0.1, 4.8))];
  const necks = [0, 1, 2].map((i) => createCarried(view, neckMesh(i)));
  const falseLamp = createCarried(view, falseLampMesh());
  // The crab itself, asleep in its car, so that nothing changes at the moment it wakes.
  const falseCar = createHerd(view, crab, 1);
  const [lit, dark] = [kit.thing(headMesh(true), LAMPS.length), kit.thing(headMesh(false), LAMPS.length)];
  const [door, swing] = [createCarried(view, doorMesh()), kit.thing(swingMesh(), 1)];
  const glows = { road: { 1: kit.thing(roadGlow(1), ROAD_LAMPS.length), [-1]: kit.thing(roadGlow(-1), ROAD_LAMPS.length) } as Record<number, typeof swing>, tower: kit.thing(towerGlow(), 2) };
  const [arms, spanArms] = [several(() => createCarried(view, armMesh(4.75), gaze), 2), several(() => createCarried(view, armMesh(4.05), gaze), 4)];
  const cable = kit.thing(cableMesh(), 4);
  const cogs = kit.thing(cogMesh(), WINCHES.length * 2);
  const [local, small] = [new THREE.Matrix4(), new THREE.Vector3(0.32, 0.32, 1)];
  const leaves = kit.thing(leafMesh(), 2);
  const wrecks = {
    car: several(() => createCarried(view, wreckMesh("#a56a50", 5, 0.7), gaze), 3), other: several(() => createCarried(view, wreckMesh("#6f98a0", 8, 1), gaze), 3),
    beam: several(() => createCarried(view, beamMesh(3.9, 1), gaze), 5), hull: several(() => createCarried(view, hullMesh(), gaze), 1),
  };
  const arches = createHerd(view, arch, 3);
  const heads = createHerd(view, leviathan, 1);

  // ---------- What is remembered from picture to picture ----------

  let world: World | null = null;
  let drops: Drop[] = [];
  /** How high the arms of the three gates are up, 0 to 1. */
  const up = { barrier: 0, near: 1, far: 0 };
  let [broke, fell, bitten, struck, flashed, blown] = [-99, -99, -99, -99, -99, -99];
  /** When the lamps of the bridge came on again, and when the rain last hit the hut's roof. */
  let [relit, drummed] = [Infinity, 0];
  /** When the great gate began to open, and whether its keeper has been seen in this try. */
  let [opened, kept] = [Infinity, false];
  let dream = 0;
  let nextSwell = 1;
  let [thunder, splashes, quays] = [9, 0, 1];
  const died = LAMPS.map(() => -99);
  const skylight = { above: (view.shared.uAbove!.value as THREE.Vector3), base: new THREE.Vector3() };
  const [place, turn, spin, one, pos] = [new THREE.Matrix4(), new THREE.Euler(0, 0, 0, "YXZ"), new THREE.Quaternion(), new THREE.Vector3(1, 1, 1), new THREE.Vector3()];
  const at = (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, size: THREE.Vector3 = one): THREE.Matrix4 => place.compose(pos.set(x, y, z), spin.setFromEuler(turn.set(rx, ry, rz)), size);

  // ---------- Spray ----------

  const drop = (x: number, y: number, z: number, v: [number, number, number], size: number, lasts: number, color = Math.random() < 0.35 ? FOAM : SPRAY): void => {
    if (drops.length < 1400) drops.push({ at: [x, y, z], v, size, long: 1.8 + Math.random() * 2.2, t: 0, lasts, color });
  };
  const rnd = (much: number): number => (Math.random() - 0.5) * 2 * much;
  /** Water thrown up along a line. */
  const splash = (x: number, y: number, z: number, wide: number, deep: number, count: number, high: number, blown = 1): void => {
    for (let i = 0; i < count * 2; i++) {
      const fast = high * (0.35 + Math.random() * 0.75);
      drop(x + rnd(wide), y + Math.random() * 0.3, z + rnd(deep), [rnd(1.3) + WIND[0] * 0.35 * blown, fast, rnd(1.3) + WIND[1] * 0.3 * blown], 0.022 + Math.random() ** 3 * 0.1, 0.55 + fast * 0.09);
    }
  };
  const collapse = createCollapse(kit, { river, splash, drop }, gaze);
  const far_ = createFar(kit, { river, splash, drop, dabs, halos }, gaze);
  const under = createUnder(kit, { river, splash, drop, dabs, halos }, gaze);
  const flow = (dt: number, eye: V3): void => {
    for (const one_ of drops) {
      one_.t += dt;
      one_.v[1] -= 9.5 * dt;
      one_.v[0] += (WIND[0] - one_.v[0]) * 0.5 * dt;
      for (let i = 0; i < 3; i++) one_.at[i]! += one_.v[i]! * dt;
      const k = one_.t / one_.lasts;
      const far = Math.hypot(one_.at[0] - eye[0], one_.at[1] - eye[1], one_.at[2] - eye[2]);
      const size = one_.size * (0.5 + Math.min(1, k * 4) * 0.7) * (1 - k * k);
      const seen = Math.min(size, Math.max(0, far - 0.8) * 0.013);
      if (seen > 0.006) dabs.add(...one_.at, seen, one_.v, one_.long, one_.color);
    }
    drops = drops.filter(({ t, lasts, at: [, y] }) => t < lasts && y > WATER - 0.5);
  };

  const dry = (x: number, y: number, z: number): boolean => x > 13.6 && x < 19.95 && Math.abs(z - HUB.z) < 2.65 && y < 4 || isUnderRoof(x, y, z);
  const rain = (clock: number, eye: V3, hero: { x: number; y: number; z: number }, hangs = 0, v: Vec3 = [WIND[0], -17, WIND[1]]): void => {
    const [w, h] = [20, 11];
    for (let i = 0; i < 420; i++) {
      const wrap = (n: number, size: number, o: number): number => o + ((((n - o) % size) + size) % size) - size / 2;
      const [x, y, z] = [wrap(dice(i) * w + v[0] * clock, w, eye[0] + w / 2 - w / 2), wrap(dice(i + 500) * h + v[1] * clock, h, eye[1]), wrap(dice(i + 900) * w + v[2] * clock, w, eye[2])];
      const far = Math.hypot(x - eye[0], y - eye[1], z - eye[2]);
      if (far < 1.6 || dry(x, y, z) || dry(eye[0], eye[1], eye[2]) && far < 3 || y < WATER) continue;
      dabs.add(x, y, z, (0.006 + far * 0.0007) * (1 + 1.6 * hangs), v, 24 - 22.4 * hangs, RAIN);
    }
    if (hangs > 0.3) return;
    // Where it hits the road in front of him.
    for (let i = 0; i < 46; i++) {
      const t = (clock * 4.2 + dice(i + 40)) % 1;
      const round = Math.floor(clock * 4.2 + dice(i + 40));
      const [x, z] = [hero.x + (dice(i * 3 + round * 7) - 0.5) * 11, hero.z + (dice(i * 5 + round * 11) - 0.5) * 11];
      if (dry(x, hero.y, z)) continue;
      dabs.add(x, hero.y + 0.03 + t * 0.09, z, 0.016 + t * 0.026, [0, 1, 0], 0.7, FOAM);
    }
  };

  // ---------- Lamps that go out ----------

  /** Every lamp that changes: its light on the ground, and whether it burnt when that was last worked out. */
  interface Switch {
    light: Glim;
    on: boolean;
  }
  const switches = [
    ...LAMPS.map(({ x, z }) => glim(x, 3.8, z, "#ffc470", 1.05, 7.5)), glim(FALSE_LAMP.x, 2.8, FALSE_LAMP.z, "#ff9f58", 1.7, 7.5),
    ...[-1, 1].map((s) => glim(s * 5, 5.4, 34.4, "#ffc878", 0.75, 9)), ...ROAD_LAMPS.map((lamp) => glim(roadLight(lamp)[0], 5.3, lamp.z, "#ffc470", 1.15, 9.5)),
  ].map((light): Switch => ({ light: { ...light, power: light.power * LAMPLIGHT }, on: false }));
  const [FALSE_AT, TOWERS_AT, ROAD_AT] = [LAMPS.length, LAMPS.length + 1, LAMPS.length + 3];
  /** Lamps of the level that a scene has put out. */
  const quenched = new Set<Glim>();
  const his = site.lamps.filter(({ x }) => x > HIS_LAMPS.from && x < HIS_LAMPS.to);
  /** Works out anew the light round one lamp, and lays it into that of the whole level. */
  const relight = ({ light: { x, z, radius } }: Pick<Switch, "light">): void => {
    const cell = 0.4;
    const [x0, x1, z0, z1] = bounds;
    const [wide, deep] = [Math.ceil((x1 - x0) / cell), Math.ceil((z1 - z0) / cell)];
    const [i0, i1, j0, j1] = [Math.max(0, Math.floor((x - radius - x0) / cell)), Math.min(wide, Math.ceil((x + radius - x0) / cell)), Math.max(0, Math.floor((z - radius - z0) / cell)), Math.min(deep, Math.ceil((z + radius - z0) / cell))];
    const part = [x0 + i0 * cell, x0 + i1 * cell - cell / 2, z0 + j0 * cell, z0 + j1 * cell - cell / 2] as const;
    const near = (at: { x: number; z: number }, more: number): boolean => Math.abs(at.x - x) < radius + more && Math.abs(at.z - z) < radius + more;
    const lights = [...site.lamps.filter((one) => !quenched.has(one)), ...switches.filter(({ on }) => on).map(({ light }) => light)].filter((one) => near(one, one.radius));
    const { lamp, toward } = bakeField(lights, site.shades.filter((shade) => near(shade, 14)), part, STOREYS);
    for (const [from, name] of [[lamp, "tLamp"], [toward, "tLampDir"]] as const) {
      const whole = view.shared[name]!.value as THREE.DataTexture;
      const [target, source] = [whole.image.data as unknown as Uint16Array, from.image.data as unknown as Uint16Array];
      const { width } = from.image;
      const rows = from.image.height / STOREYS.count;
      for (let n = 0; n < STOREYS.count; n++) for (let j = 0; j < rows; j++) target.set(source.subarray((n * rows + j) * width * 4, (n * rows + j + 1) * width * 4), ((n * deep + j0 + j) * wide + i0) * 4);
      whole.needsUpdate = true;
      from.dispose();
    }
  };
  /** One that has just been lit flickers before it burns steadily; before its time it is dark. */
  const wakes = (since: number, i: number): number => (since < 0 ? 0 : since > 0.8 ? 1 : Math.sin(since * 60 + i * 9) > 0.8 - since * 2 ? 0.8 : 0);
  const lamps = (w: World<BridgeOwn>, eye: V3, clock: number, hero: { x: number; y: number; z: number; yaw: number }, told: Weather | null): void => {
    const shine: { at: Vec3; strong: number }[] = [];
    const out = w.own.lampsOut;
    const falseShines = !w.off.has("false-lamp");
    // Until the one that was too many is gone, no other light burns as far as one can see.
    const gone = w.beats["lamp-too-many"]!.done !== null;
    const gloom = w.part === PART.promenade && !gone && out === LAMPS.length;
    if (!gone) relit = Infinity;
    else if (relit === Infinity) relit = w.part > PART.promenade ? -99 : clock + 0.4;
    const burns = [
      ...LAMPS.map((_, i) => i >= out), falseShines && w.part === PART.promenade, ...[-1, 1].map(() => w.part === PART.promenade && out < LAMPS.length),
      ...ROAD_LAMPS.map((_, i) => (gone ? clock - relit > i * 0.42 : out < LAMPS.length)),
    ];
    switches.forEach((one, i) => {
      if (one.on === burns[i]) return;
      one.on = burns[i]!;
      relight(one);
    });
    for (const one of his) {
      const isOut = told !== null && told.burns(one.x, one.z) <= 0;
      if (isOut === quenched.has(one)) continue;
      if (isOut) quenched.add(one);
      else quenched.delete(one);
      relight({ light: one });
    }
    lit.clear();
    dark.clear();
    if (w.part <= PART.cars) LAMPS.forEach(({ x, z }, i) => {
      const since = clock - died[i]!;
      // It flares up once more, flickers, and is gone.
      const strong = i >= out ? 1 : since < 0.5 ? (since < 0.14 ? 1.5 : Math.sin(since * 90) > 0.1 ? 0.8 : 0) : 0;
      (strong > 0 ? lit : dark).at(x, 3.72, z, i);
      if (strong > 0) shine.push({ at: [x, 3.72, z], strong });
      halos.add([x, 3.72, z], 0.95 * strong * (1 + 0.03 * Math.sin(clock * 9 + i * 2)), P.lamp);
    });
    lit.show();
    dark.show();
    glows.tower.clear();
    for (const [i, s] of [-1, 1].entries()) if (switches[TOWERS_AT + i]!.on) {
      const [x, y, z] = towerLight(s);
      glows.tower.at(x, y, z);
      halos.add([x, y, z], 0.95, P.lamp);
    }
    glows.tower.show();
    for (const s of [-1, 1]) glows.road[s]!.clear();
    ROAD_LAMPS.forEach((lamp, i) => {
      if (!switches[ROAD_AT + i]!.on) return;
      const strong = gone ? wakes(clock - relit - i * 0.42, i) : 1;
      if (strong === 0) return;
      const [x, y, z] = roadLight(lamp);
      glows.road[lamp.s]!.at(x, y, z);
      halos.add([x, y, z], 0.9 * strong, P.lamp);
      shine.push({ at: [x, y, z], strong });
    });
    for (const s of [-1, 1]) glows.road[s]!.show();
    // The one that is held by a mouth: it breathes.
    const sways = 0.022 * Math.sin(clock * 1.35);
    const held = switches[FALSE_AT]!.on;
    falseLamp.put(held ? at(FALSE_LAMP.x, 0, FALSE_LAMP.z, sways, 0.4, sways * 0.8) : null);
    if (held) {
      halos.add([FALSE_LAMP.x, 2.76, FALSE_LAMP.z], (gloom ? 1.15 : 0.95) + 0.09 * Math.sin(clock * 2.7), hex("#ffa860"));
      shine.push({ at: [FALSE_LAMP.x, 2.76, FALSE_LAMP.z], strong: 1.1 });
    }
    if (!gloom) {
      for (const { at: [x, y, z], size } of site.halos) if (Math.hypot(x - eye[0], z - eye[2]) < 130 && y < -3.2 === hero.y < -3) {
        const burns = told && x > HIS_LAMPS.from && x < HIS_LAMPS.to ? told.burns(x, z) : 1;
        halos.add([x, y, z], size * burns * (1 + 0.02 * Math.sin(clock * 11 + x + z)), P.lamp);
        if (Math.abs(y - hero.y) < 9 && burns > 0) shine.push({ at: [x, y, z], strong: burns });
      }
      for (const [y, size] of [[4.2, 1.15], [11.5, 1.7]] as const) halos.add([HUB.x, y, HUB.z], size, P.lamp);
      shine.push({ at: [HUB.x, 4.2, HUB.z], strong: 0.8 });
    }
    // The muzzle light he carries lies at his feet in the wet, as the lamps do.
    shine.push({ at: [hero.x + Math.sin(hero.yaw) * 0.7, hero.y + 1.1, hero.z + Math.cos(hero.yaw) * 0.7], strong: 0.55 });
    const from = ({ at: [x, , z] }: { at: Vec3 }): number => Math.hypot(x - eye[0], z - eye[2]);
    shine.sort((a, b) => from(a) - from(b));
    pools.mirror(shine);
    collapse.mirror(shine);
  };

  // ---------- The keeper's hut ----------

  const NAIL: Vec3 = [16.7, HUT.high - 0.1, HUB.z];
  const hut = (w: World<BridgeOwn>, clock: number, dt: number, hero: { x: number; y: number; z: number }): void => {
    const open = w.off.has("hut-door");
    const since = dream - blown;
    const inside = dry(hero.x, hero.y + 1, hero.z);
    // Shut, it rattles in every gust; then one of them throws it against the wall, and it comes back a little.
    const gust = Math.max(0, Math.sin(clock * 1.7) + Math.sin(clock * 2.9) - 0.7);
    const turn_ = !open ? 0.035 * gust * Math.abs(Math.sin(clock * 23)) : blown < 0 ? 2.75 : 2.75 * smooth(0, 0.34, since) - 0.5 * Math.sin(Math.min(Math.PI, Math.max(0, since - 0.3) * 4)) * Math.exp(-since) + 0.08 * Math.sin(clock * 2.1);
    door.put(w.part >= PART.span && w.part <= PART.sunken || hero.z > 90 ? at(HUT.x1 + 0.1, 0, HUB.z - HUT.door, 0, turn_) : null);
    const wind = open ? 0.26 * Math.exp(-Math.max(0, since) * 0.4) + 0.1 : 0.07;
    const [rx, rz] = [wind * Math.sin(clock * 3.1), wind * 0.8 * Math.sin(clock * 2.6 + 1)];
    swing.clear();
    swing.put(at(...NAIL, rx, 0, rz));
    swing.show();
    halos.add([NAIL[0] + 0.42 * rz, NAIL[1] - 0.42, NAIL[2] - 0.42 * rx], 0.62, P.lamp);
    if (!inside) return;
    drummed -= dt;
    if (drummed < 0) {
      drummed = 0.07 + Math.random() * 0.16;
      kit.sound("stone", { x: hero.x + rnd(2), y: 3, z: hero.z + rnd(2) }, 0.1 + Math.random() * 0.12, 1.5 + Math.random() * 0.1);
    }
    // What passes outside darkens the wall across from the window: an arch with its fins.
    const coil = w.movers["coil-1"]!.now;
    const up = clamp((coil.y - (WATER - 5)) / 5);
    if (open || up < 0.1) return;
    const wall = HUB.z - HUT.half + 0.13;
    const SHADOW = hex("#7d6434");
    for (let i = 0; i <= 26; i++) {
      const a = (i / 26) * Math.PI;
      for (const [r, size] of [[1.05, 0.13], [1.24, 0.13], [1.42, 0.12], [1.6, i % 2 ? 0.11 : 0.05], [1.74, i % 2 ? 0.07 : 0]] as const) {
        const [x, y] = [coil.x + 0.4 + Math.cos(a) * r, 0.15 + up * 0.35 + Math.sin(a) * r * 1.02 * up];
        if (size === 0 || x < HUT.x0 + 0.15 || x > HUT.x1 - 0.15 || y > HUT.high - 0.25 || y < 0.1) continue;
        dabs.add(x, y, wall, size, [-Math.sin(a), Math.cos(a), 0], 1.5, SHADOW, 0.85);
      }
    }
  };

  // ---------- The serpent beside him ----------

  /** Its blow falls one second into the act. */
  const BITES = BITE.warns - 1;
  let headAct: { act: string; t: number } = { act: "walk", t: 0 };
  const serpent = (w: World<BridgeOwn>, { mover }: Scene, dt: number, up: number): void => {
    arches.clear();
    heads.clear();
    const round = (dream / 1.5) % 1;
    [1, 2, 3].forEach((n, i) => {
      const stands = mover(`coil-${n}`);
      const pose = up < 1 ? { ...stands, y: stands.y - 9 * (1 - up) } : stands;
      const out = clamp((pose.y - (WATER - 5)) / 5);
      if (out < 0.03) {
        river.foam(i * 2, 0, 0, -1, -1);
        river.foam(i * 2 + 1, 0, 0, -1, -1);
        return;
      }
      const moment: Moment = { act: "idle", t: ((round + i * 0.3) % 1) * 1.5, time: dream, seed: i, way: 0, speed: { ahead: 0, left: 0 } };
      arches.add({ x: pose.x, y: pose.y, z: pose.z, heading: pose.turn, scale: 1.08 }, moment);
      const [s, c] = [Math.sin(pose.turn), Math.cos(pose.turn)];
      // The higher it stands, the further apart its two ends are in the water.
      const sunk = (WATER - pose.y) / 1.08;
      const half = sunk < FEET ? FEET * Math.sqrt(Math.max(0, 1 - (sunk / (FEET * 1.06)) ** 2)) * 1.08 : 0;
      for (const [k, e] of [1, -1].entries()) {
        const [x, z] = [pose.x + s * half * e, pose.z + c * half * e];
        const there = sunk < FEET + 1.4;
        river.foam(i * 2 + k, x, z, there ? 0.35 : -1, there ? 0.35 : -1);
        if (there && Math.random() < dt * 26) splash(x, river.at(x, z, dream), z, 0.8, 0.8, 2, 3.4);
      }
    });
    const head = mover("head");
    const out = head.y - (WATER - 8);
    river.foam(6, head.x, head.z, out > 1.5 ? 0.6 : -1, 0.6);
    if (out < 0.6) {
      heads.show();
      arches.show();
      return;
    }
    const { bite } = w.own;
    const next = w.part === PART.gap && bite !== null && bite >= BITES && bite < BITES + 3.5 ? { act: "bite", t: bite - BITES } : { act: w.part === PART.gap ? "idle" : "walk", t: headAct.act === "bite" ? 0 : headAct.t + dt };
    headAct = next;
    heads.add({ x: head.x, y: head.y, z: head.z, heading: head.turn }, { ...next, time: dream, seed: 5, way: 8, speed: { ahead: 0, left: 0 } });
    if (Math.random() < dt * 30) splash(head.x, river.at(head.x, head.z, dream), head.z, 0.9, 0.9, 2, 3.8);
    heads.show();
    arches.show();
  };

  /** Two eels light one another: what comes from the lamp that burns falls on the gills of the dark one, and shows where to shoot. */
  const twoLamps = (w: World<BridgeOwn>, clock: number): void => {
    const eels = w.foes.filter((foe): foe is Eel => foe.beat === "two-lamps" && foe.who === "lampeel");
    const lit = eels.find(({ id }) => id === w.own.pair.lit);
    if (!lit || lit.own.phase !== "up" || (lit.mood === "rise" && lit.t < 0.9)) return;
    const from = lampOf(lit);
    halos.add([from.x, from.y, from.z], 0.5 + 0.05 * Math.sin(clock * 13), hex("#ff8a48"));
    const dark = eels.find((foe) => foe !== lit && foe.own.phase === "up" && (foe.mood !== "rise" || foe.t > 0.9));
    if (!dark) return;
    const lamp = lampOf(dark);
    const to = { x: dark.x + (lamp.x - dark.x) * 0.4, y: lamp.y - 0.2, z: dark.z + (lamp.z - dark.z) * 0.4 };
    const way: Vec3 = [to.x - from.x, to.y - from.y, to.z - from.z];
    for (let i = 0; i < 26; i++) {
      const k = (i / 26 + clock * 0.45) % 1;
      const wide = 0.06 + 0.24 * k;
      const [a, r] = [i * 2.4 + clock * 0.8, wide * (0.4 + 0.6 * dice(i))];
      dabs.add(from.x + way[0] * k + Math.cos(a) * r, from.y + way[1] * k + Math.sin(a) * r, from.z + way[2] * k - Math.cos(a) * r * 0.5, 0.012 + 0.02 * Math.sin(Math.PI * k), way, 7, AMBER, 1.25);
    }
  };

  // ---------- Waves ----------

  const waves = (w: World<BridgeOwn>, dt: number, hero: { x: number; z: number }): void => {
    const { wave } = w.own;
    const { phase, t } = wave;
    const on = w.part === PART.cars;
    if (on && phase === "draw") {
      const k = t / WAVES.draws;
      river.surge(17 - 9.5 * k ** 2.4, 3.1 * smooth(0.12, 0.95, k), 1.15 * smooth(0, 0.6, k));
      if (Math.random() < dt * 60) splash(17 - 9.5 * k ** 2.4 - 0.6, WATER + 2.4 * k, 36 + Math.random() * 36, 0.4, 1.6, 2, 2.6);
    } else if (on && phase === "cross") river.surge(7.5, 2.6 * (1 - smooth(0, 0.6, t)), 0.5 * (1 - smooth(0, 0.7, t)));
    else river.surge(16, 0, 0);
    if (on && phase === "cross") {
      river.breaker(wave.front, 1.5 - 0.35 * (t / WAVES.crosses), 1, w.time);
      // It throws itself over cars and rails.
      for (let i = 0; i < 5; i++) {
        const z = WAVES.from + Math.random() * (WAVES.to - WAVES.from);
        drop(wave.front + rnd(0.5), 0.8 + Math.random() * 0.7, z, [-6 - Math.random() * 5, 1 + Math.random() * 3.4, rnd(1)], 0.08 + Math.random() * 0.14, 0.7);
      }
      for (const { x, z, hw, hd } of CARS) if (Math.abs(wave.front - x - hw) < 0.45) splash(x + hw, 0.7, z, 0.15, hd, 14, 5.2);
    } else {
      const left = on && phase === "calm" && w.own.seen !== undefined ? clamp(1 - t / 1.5) : 0;
      river.breaker(-WAVES.half, 0, w.own.wave.front < 0 || phase !== "calm" ? left : 0, w.time);
      if (left > 0.3 && Math.random() < dt * 90) drop(-5.2, -0.1, WAVES.from + Math.random() * 36, [-1.5, 0.3, 0], 0.09, 0.8);
    }
    // All along the way the river leaps at the bridge from the left.
    nextSwell -= dt;
    if (nextSwell < 0) {
      nextSwell = 0.7 + Math.random() * 1.6;
      if ((w.part <= PART.cars || w.part === PART.gap) && hero.z < 104) {
        const z = hero.z + 3 + Math.random() * 16;
        const x = z < 13 ? 7.3 : 5.5;
        if (z < 104 && !(z > 72 && z < 94)) splash(x, -0.7, z, 0.3, 1.7, 38, 7, 0.7);
      } else if (w.part >= PART.span && w.hero.y > -3) {
        const x = hero.x + 2 + Math.random() * 14;
        const s = Math.random() < 0.6 ? 1 : -1;
        const half = x < 21 ? 4.9 : x < 51 ? 5.4 : x < 66 ? 5.9 : 7.6;
        if (x > 21) splash(x, -1.3, HUB.z + s * half, 1.7, 0.3, 30, 5.6, 0.4);
      }
    }
  };

  // ---------- What swings, tips and breaks ----------

  const gate = (thing: typeof arms, x: number, y: number, z: number, ry: number, raised: number, long: number): void => {
    for (const s of [-1, 1]) {
      // Each arm turns about its post; the one from the other side is turned about.
      place.makeRotationY(ry).setPosition(x, y, z);
      const arm = new THREE.Matrix4().makeTranslation(s * long, 1, 0).multiply(new THREE.Matrix4().makeRotationY(s > 0 ? Math.PI : 0)).multiply(new THREE.Matrix4().makeRotationZ(raised * 1.36));
      thing.put(place.clone().multiply(arm));
    }
  };
  const steel = (w: World<BridgeOwn>, scene: Scene, dt: number): void => {
    const { mover } = scene;
    const ease = (now: number, to: number, rate: number): number => now + clamp(to - now, -rate * dt, rate * dt);
    up.barrier = ease(up.barrier, w.off.has("barrier") ? 1 : 0, 0.9);
    up.near = ease(up.near, w.off.has("span-near") ? 1 : 0, 1.3);
    up.far = ease(up.far, w.off.has("span-far") ? 1 : 0, 0.9);
    arms.clear();
    if (w.part <= PART.cars) gate(arms, 0, 0.05, 34, 0, up.barrier, 4.95);
    arms.show();
    // The great gate gives way once nobody guards it any longer.
    const guarded = w.foes.some(({ who }) => who === "leviathan");
    kept ||= guarded;
    if (kept && !guarded && w.part === PART.gate) {
      if (opened === Infinity) kit.sound("boss-creak", { x: GATE.x - 8, y: 1, z: HUB.z }, 2.2, 0.5);
      opened = Math.min(opened, dream);
    }
    const swung = (1 - smooth(0, 3.2, dream - opened) * 0.86) * (Math.PI / 2);
    leaves.clear();
    for (const s of [-1, 1]) leaves.put(at(GATE.x, GATE.y, HUB.z + s * GATE.wide, 0, s * swung));
    leaves.show();
    // Behind it somebody has left a light on.
    if (opened < dream) for (const [y, size] of [[2.4, 2.6], [5.2, 1.9]] as const) halos.add([GATE.x + 3.4, y, HUB.z], size * smooth(0.3, 2.6, dream - opened), P.lamp);
    const span_ = mover("span");
    // The blow runs through all of it.
    const shudder = (dream - struck < 1.6 ? Math.exp(-(dream - struck) * 3) : 0) * Math.sin(dream * 38);
    span.put(at(span_.x, span_.y + shudder * 0.03, span_.z, shudder * 0.004, span_.turn, 0));
    // Wheels and pinions of its winches run as it turns, and its arms throw up the water.
    cogs.clear();
    WINCHES.forEach(({ a, r }) => {
      const [runs, way_] = [span_.turn * 5, a + span_.turn];
      // One that he backs into would stand between him and the eye.
      const hides = Math.hypot(span_.x + Math.sin(way_) * r - scene.eye[0], span_.z + Math.cos(way_) * r - scene.eye[2]) < 1.6;
      if (!hides) for (const [t, y, big] of [[0, 0.92, true], [0.78, 0.36, false]] as const) {
        local.compose(pos.set(Math.sin(a) * (r - 0.46) + Math.cos(a) * t, y, Math.cos(a) * (r - 0.46) - Math.sin(a) * t), spin.setFromEuler(turn.set(0, a, big ? runs : -runs * 3.1)), big ? one : small);
        cogs.put(new THREE.Matrix4().makeRotationY(span_.turn).setPosition(span_.x, span_.y, span_.z).multiply(local));
      }
      if (w.part >= PART.gap && w.part <= PART.sunken) halos.add([span_.x + Math.sin(way_) * (r + 0.12), 1.74, span_.z + Math.cos(way_) * (r + 0.12)], 0.42, P.lamp);
    });
    cogs.show();
    if (w.own.span.moves) for (const e of [-1, 1]) {
      const way = span_.turn + e * 0.3 + (Math.random() < 0.5 ? Math.PI : 0);
      splash(span_.x + Math.sin(way) * 11.8, WATER + 0.5, span_.z + Math.cos(way) * 11.8, 0.6, 0.6, 180 * dt, 5);
    }
    spanArms.clear();
    const [s, c] = [Math.sin(span_.turn), Math.cos(span_.turn)];
    for (const [e, raised] of [[-1, up.near], [1, up.far]] as const) gate(spanArms, span_.x + s * e * 11.7, span_.y + 0.05, span_.z + c * e * 11.7, span_.turn, raised, SPAN.wide);
    spanArms.show();

    const hangs = mover("hanger");
    const set = w.flags.has("girder-set");
    const swings = 0.02 * Math.sin(dream * 1.1) * (set ? 1 : 0.6);
    hanger.put(w.part <= PART.span ? at(hangs.x, hangs.y, hangs.z, 0, 0, swings) : null);
    cable.clear();
    if (w.part <= PART.span) for (const x of [-1.44, 1.44]) for (const [z, top, zTop] of [[-2.2, 8.15, 75], [2.2, 9.65, 79.4]] as const) {
      // One right before the eye would hide everything.
      if (Math.hypot(hangs.x + x - scene.eye[0], hangs.z + z - scene.eye[2]) < 1.5) continue;
      const [from, to] = [new THREE.Vector3(hangs.x + x, hangs.y + 0.12 + x * swings, hangs.z + z), new THREE.Vector3(-0.8 + x, top, zTop)];
      const way = to.clone().sub(from);
      const long = way.length();
      cable.put(new THREE.Matrix4().compose(from, new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), way.divideScalar(long)), new THREE.Vector3(1, long, 1)));
    }
    cable.show();

    const { floor, rest } = w.own.tip;
    const tilt = Math.atan2(floor.rise ?? 0, floor.hd * 2);
    const there = !w.off.has("tip");
    tip.put(there && w.part <= PART.span ? at(floor.x, rest, floor.z, -tilt) : null);
    const since = dream - bitten;
    halves.forEach((half, i) => {
      if (there || since > 2.4 || since < 0) return half.put(null);
      // Its far half goes with the jaws, the near one tips after it.
      const e = i ? 1 : -1;
      const fall = 5.5 * since ** 2;
      half.put(at(floor.x - since * (i ? 1.8 : 0.5), rest - fall - 0.35 * since, floor.z + e * since * 0.6, -tilt + e * -1.5 * since, 0.5 * since * e, 0.9 * since * e));
    });

    const gone = w.off.has("neck");
    necks.forEach((neck, i) => {
      const t = dream - fell - 0.12 * (2 - i);
      if (!gone || t < 0) return neck.put(gone && fell < 0 ? null : at(66.17 + i * 1.133, FAR, HUB.z));
      neck.put(t > 2 ? null : at(66.17 + i * 1.133, FAR - 5 * t * t, HUB.z, 0.5 * t * (i - 1), 0, (i - 1.3) * 0.9 * t));
    });

    const jammed = !w.off.has("jam");
    const flown = dream - broke;
    for (const thing of Object.values(wrecks)) thing.clear();
    if (jammed || flown < 2.6) for (const { what, at: [x, y, z], turn: [rx, ry, rz], v: [vx, vy, vz], spin: [sx, sy, sz] } of JAMMED) {
      const t = jammed ? 0 : flown;
      const high = y + vy * t - 6 * t * t;
      if (high < WATER - 2) continue;
      wrecks[what].put(at(x + vx * t, high, z + vz * t, rx + sx * t, ry + sy * t, rz + sz * t));
    }
    for (const thing of Object.values(wrecks)) thing.show();
    falseCar.clear();
    if (!w.off.has("false-car") && w.part <= PART.cars) falseCar.add({ x: FALSE_CAR.x, y: 0, z: FALSE_CAR.z, heading: FALSE_CAR.turn + Math.PI }, { act: "wake", t: 0, time: 0, seed: 0, way: 0, speed: { ahead: 0, left: 0 } });
    falseCar.show();
  };

  // ---------- Dangers on the floor ----------

  const dangers = (w: World<BridgeOwn>): void => {
    for (const zone of w.zones) {
      if (zone.kind !== "wave" && zone.kind !== "bite") continue;
      const near = clamp(zone.t / Math.max(0.01, zone.warn));
      const [hw, hd] = [zone.hw ?? 0, zone.hd ?? 0];
      const glow = 0.8 + near;
      if (zone.kind === "bite") {
        if (zone.t >= zone.warn) continue;
        const { floor, rest } = w.own.tip;
        const tilt = Math.atan2(floor.rise ?? 0, floor.hd * 2);
        const on = (x: number, z: number): V3 => [floor.x + x, rest + 0.05 + z * Math.sin(tilt), floor.z + z * Math.cos(tilt)];
        for (const s of [-1, 1]) {
          quick.box(on(s * hw * 0.96, 0), [0.08, 0.03, hd * 2], EMBER, glow, [-tilt, 0, 0]);
          quick.box(on(0, s * hd * 0.98), [hw * 2, 0.03, 0.08], EMBER, glow, [-tilt, 0, 0]);
        }
        const rows = 11;
        for (let i = 0; i < rows; i++) if (i / rows < near) quick.box(on(0, hd * 0.94 - (i + 0.5) * ((hd * 1.88) / rows)), [hw * 1.7, 0.02, 0.2], EMBER, 0.9, [-tilt, 0, 0]);
        continue;
      }
      if (zone.t >= zone.warn) continue;
      const y = zone.y + 0.05;
      const [left, right] = [zone.x + hw, zone.x - hw];
      // Its edges, except where the next piece of it goes on; and streaks that run in from the rail the wave will come over.
      for (const x of [left, right]) quick.box([x, y, zone.z], [0.07, 0.025, hd * 2], EMBER, glow);
      const rows = Math.max(1, Math.round((hd * 2) / 0.95));
      const come = WAVES.half - near * WAVES.half * 2;
      for (let i = 0; i < rows; i++) {
        const z = zone.z - hd + ((i + 0.5) * hd * 2) / rows;
        const to = Math.max(right, come + 0.4 * Math.sin(z * 2.3));
        if (left - to > 0.15) quick.box([(left + to) / 2, y, z], [left - to, 0.02, 0.1 + 0.12 * near], EMBER, 0.65 + near * 0.6);
      }
    }
  };

  // ---------- The storm ----------

  const storm = (dt: number, eye: V3): void => {
    if (skylight.base.lengthSq() === 0) skylight.base.copy(skylight.above);
    thunder -= dt;
    if (thunder < 0) {
      thunder = 13 + Math.random() * 12;
      flashed = dream;
      kit.sound("angel-land", { x: eye[0] + 6, z: eye[2] + 9 }, 0.35, 0.42);
    }
    // Far lightning, one soft rise and a slow fall.
    const since = dream - flashed;
    skylight.above.copy(skylight.base).multiplyScalar(1 + 0.55 * smooth(0, 0.09, since) * Math.exp(-Math.max(0, since - 0.09) * 3.2));
  };

  const answer = (event: Extract<Happening, { kind: "own" }>): void => {
    const { what, x, z } = event;
    const spot = { x, y: event.y, z };
    switch (what) {
      case "lamp-out": {
        const i = LAMPS.findIndex((lamp) => lamp.x === x && lamp.z === z);
        if (i >= 0) died[i] = clockNow;
        kit.sound("fizzle", spot, 1.3, 0.7);
        kit.sound("stone", spot, 0.7, 1.5);
        kit.burst([x, 3.7, z], 12, GOLD, 2.4, 0.05);
        return;
      }
      case "swell":
        splash(5.4, -0.5, z, 0.3, 3, 130, 8);
        kit.sound("wave", spot, 1.4, 0.8);
        return;
      case "wave-draw":
        kit.sound("wave", { ...spot, x: 2 }, 1.6, 0.5);
        kit.sound("boss-creak", { ...spot, x: 3 }, 0.8, 0.6);
        return;
      case "wave-strike":
        for (let i = 0; i < 9; i++) splash(5.1, 0.2, WAVES.from + 2 + i * 4, 0.2, 2, 26, 6.5);
        kit.sound("wave", { ...spot, x: 1 }, 2.4, 0.72);
        kit.sound("angel-land", { ...spot, x: 2 }, 0.7, 0.6);
        kit.shake(0.9);
        return;
      case "wave-hit":
        splash(x, 0.4, z, 0.4, 0.4, 40, 4.5);
        kit.sound("dodge", spot, 1.4, 0.6);
        kit.shake(1.2);
        return;
      case "swept":
        splash(x, event.y, z, 0.5, 0.5, 40, 5);
        kit.sound("wave", spot, 1, 1.2);
        return;
      case "girder-down":
        kit.sound("boss-creak", { ...spot, y: 0 }, 2.4, 0.55);
        return;
      case "girder-set":
        kit.sound("pursuer-slam", spot, 1.6, 0.7);
        kit.shake(0.8);
        kit.burst([x, 0.1, z], 16, hex("#a9b8b2"), 3, 0.08);
        return;
      case "head-up":
        splash(x, WATER, z, 1, 1, 170, 9);
        kit.sound("wave", spot, 2.2, 0.65);
        kit.sound("boss-rise", spot, 1.4, 0.7);
        kit.shake(0.7);
        return;
      case "girder-bitten":
        bitten = dream;
        splash(x, WATER, z, 1, 3, 110, 7);
        kit.sound("boss-snap", spot, 2.4, 0.7);
        kit.sound("pursuer-slam", spot, 1.8, 0.8);
        kit.shake(1.6);
        return;
      case "girder-back":
        splash(x, WATER, z, 1, 3, 60, 5);
        kit.sound("wave", spot, 1.4, 1);
        return;
      case "lamp-passes":
        kit.sound("sight-in", spot, 1, 0.75);
        kit.burst([x, event.y, z], 10, EMBER, 2, 0.06, 2);
        return;
      case "span-draw":
        kit.sound("boss-creak", spot, 2, 0.6);
        return;
      case "span-struck":
        struck = dream;
        splash(x, WATER + 0.6, z, 2, 2, 120, 8);
        kit.sound("pursuer-slam", { ...spot, x: x * 0.4, z: HUB.z + (z - HUB.z) * 0.4 }, 1.8, 0.6);
        kit.sound("boss-creak", { x: HUB.x, y: 0, z: HUB.z }, 1.6, 0.5);
        kit.shake(1.2);
        return;
      case "span-met":
        struck = dream;
        splash(x, WATER + 0.6, z, 2, 3, 90, 7);
        kit.sound("angel-land", { ...spot, x: x * 0.5 }, 1.4, 0.7);
        kit.sound("clock-bell", spot, 1.2, 1.1);
        kit.shake(2);
        return;
      case "hut-coil":
        kit.sound("wave", spot, 1.2, 0.6);
        // Lightning behind it throws its shadow in.
        thunder = 1.7;
        return;
      case "hut-door":
        blown = dream;
        kit.sound("dodge", spot, 1.6, 0.5);
        kit.sound("pursuer-slam", spot, 1, 1.35);
        kit.shake(0.4);
        return;
      case "hammer-again":
        splash(x, FAR, z, 0.8, 0.8, 60, 5);
        kit.sound("wave", spot, 1.4, 0.9);
        return;
      case "gate-broken":
        broke = dream;
        splash(x + 2, WATER, z, 2, 5, 120, 7);
        kit.burst([x, event.y, z], 40, hex("#a5633c"), 8, 0.16);
        kit.burst([x, event.y, z], 24, GOLD, 6, 0.07);
        kit.sound("angel-land", spot, 1.8, 0.85);
        kit.sound("boss-snap", spot, 1.6, 0.8);
        kit.shake(2.2);
        return;
      case "neck-gone":
        fell = dream;
        splash(x, WATER, z, 1.8, 3.4, 150, 7);
        kit.sound("boss-snap", spot, 2, 0.6);
        kit.sound("wave", spot, 1.8, 0.7);
        kit.shake(1.3);
    }
  };
  let clockNow = 0;

  return {
    draws: ["wave", "bite", ...collapse.draws, ...far_.draws, ...under.draws],
    // It comes into the dock behind his back.
    looks: (any) => (any as World<BridgeOwn>).foes.find((foe) => foe.who === "leviathan" && foe.own.pours) ?? null,
    show(scene) {
      const w = scene.w as World<BridgeOwn>;
      const { eye, dt, hero, clock } = scene;
      dream = scene.dream;
      clockNow = clock;
      if (w !== world) {
        world = w;
        drops = [];
        [opened, kept] = [Infinity, false];
        [broke, fell, bitten, struck, blown] = [-99, -99, -99, -99, -99];
        relit = Infinity;
        died.fill(-99);
        Object.assign(up, { barrier: w.off.has("barrier") ? 1 : 0, near: w.off.has("span-near") ? 1 : 0, far: w.off.has("span-far") ? 1 : 0 });
      }
      under.begins();
      dabs.clear();
      halos.clear();
      gaze.set(hero.x, hero.y + 1.15, hero.z, 1);
      const told = weatherIn(w);
      river.draws(told?.low ?? 0, told?.front ?? 0, told?.swell ?? 0, told?.still ?? 0);
      lamps(w, eye, clock, hero, told);
      hut(w, clock, dt, hero);
      steel(w, scene, dt);
      serpent(w, scene, dt, told ? told.coils : 1);
      twoLamps(w, clock);
      if (!told) waves(w, dt, hero);
      dangers(w);
      collapse.show(w, scene);
      far_.show(w, scene);
      under.show(w, scene);
      flow(dt, eye);
      rain(told?.falls ?? clock, eye, hero, told?.hangs, told?.wind);
      // In the scene the river, its spray and the lightning are its own.
      if (told) {
        dabs.show();
        halos.show();
        return;
      }
      storm(dt, eye);
      // The river breaks against the quay, and against the landing, and comes over the rail in rags.
      quays -= dt;
      if (quays < 0 && (w.part === PART.promenade || w.part === PART.gate)) {
        quays = 1.1 + Math.random() * 1.7;
        const ahead = 4 + Math.random() * 9;
        const side = Math.random() < 0.65 ? 1 : -1;
        const [x, z, y] = w.part === PART.promenade ? [side * (hero.z + ahead < 13 ? 7.3 : 5.3), Math.min(33, hero.z + ahead), -0.5] : [Math.min(92, hero.x + ahead), HUB.z + side * 7.3, FAR - 0.4];
        splash(x, y, z, w.part === PART.promenade ? 0.25 : 1.6, w.part === PART.promenade ? 1.6 : 0.25, 150, 8.2);
        kit.sound("wave", { x, y, z }, 0.7, 0.8 + Math.random() * 0.3);
      }
      splashes += dt;
      if (splashes > 5.5) {
        splashes = Math.random() * 2;
        kit.sound("wave", { x: hero.x + rnd(9), y: WATER, z: hero.z + rnd(9) }, 0.5, 0.55 + Math.random() * 0.2);
      }
      dabs.show();
      halos.show();
    },
    happen(event) {
      if (event.kind !== "own") return false;
      if (!collapse.happen(event) && !far_.happen(event) && !under.happen(event)) answer(event);
      return true;
    },
  };
}
