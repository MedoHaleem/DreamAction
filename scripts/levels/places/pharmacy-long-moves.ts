import * as THREE from "three";
import { hex, type Rgb } from "../../../src/ui/campaign/town/mesh";
import { DRIP, dripFrom, dripTurn, JARS, LAB_BEAT } from "../../../src/levels/places/pharmacy-lab";
import type { LongOwn } from "../../../src/levels/places/pharmacy-long";
import { PANS, SCALES, SCALES_BEAT } from "../../../src/levels/places/pharmacy-scales";
import { BANKS, stackNames, stairNames } from "../../../src/levels/places/pharmacy-stacks";
import { crowdNames, GALLERY, GONE, GRILLE, RAMP, SHELF } from "../../../src/levels/places/pharmacy-tops";
import { PAPER, SLIDE, TUBES, VALVES } from "../../../src/levels/places/pharmacy-tubes";
import { BELL, DUCT, STARE, WATCHERS } from "../../../src/levels/places/pharmacy-watched";
import { GLASS, POPPIES } from "../../../src/levels/places/pharmacy-garden";
import { PART } from "../../../src/levels/places/pharmacy-way";
import type { Happening, World } from "../../../src/levels/world";
import { outOfPose } from "../greybox-shapes";
import type { Kit, Scene, Thing } from "../things";
import { HER_WINDOW, OUTLOOK } from "./pharmacy-grows";
import { amberHandle, archiveDoor, beam, counterBell, deadTube, glassBell, grille, heavyCapsule, LEAF, leafDoor, packet, pan, paperCapsule, rollingStair, skyCross, stack, tallShelf, watcher, wheelOf } from "./pharmacy-long-things";
import { head, KINDS, mariam, NECK, standing } from "./pharmacy-people";
import type { Spark } from "./pharmacy-paint";
import { EMBER } from "./pharmacy-things";

/** All that moves in the rooms that he seeks and collects in. */

type V3 = [number, number, number];
const clamp = (v: number, lo = 0, hi = 1): number => Math.max(lo, Math.min(hi, v));
const soft = (v: number): number => clamp(v) ** 2 * (3 - 2 * clamp(v));
const mix = (a: number, b: number, k: number): number => a + (b - a) * k;
const fract = (v: number): number => v - Math.floor(v);
const chanceOf = (i: number, n = 0): number => fract(Math.sin(i * 127.1 + n * 311.7) * 43758.5453);
const AMBER: Rgb = hex("#ffb02e");
const BRASS: Rgb = hex("#a88a4c");

const HALF = Math.PI / 2;
/** She is a little larger than life: he has to know her from ten metres off. */
const HER = new THREE.Vector3(1.42, 1.42, 1.42);

/** Whether the eye is in a stretch of the level, from x to x and z to z. */
const isIn = ({ eye }: Scene, x0: number, x1: number, z0: number, z1: number): boolean => eye[0] > x0 && eye[0] < x1 && eye[2] > z0 && eye[2] < z1;

// ---------- Doors ----------

/** Doors by their names in the rules: the middle of their foot, whether they lie across z, and their colour. */
const DOORS: readonly (readonly [id: string, x: number, y: number, z: number, alongZ: boolean, color: number])[] = [
  ["archive gate", 40.15, 0, 97.05, true, 0], ["ladder gate", 46, 5, 74.25, false, 0], ["slide hatch", 46, 5, 49.85, false, 1], ["drip door", 38.15, 0, 24, true, 1], ["jar door", 21, 0, 15.85, false, 1],
  ["scales door", 14.75, 0, 3.95, true, 1], ["staff door", 9.6, 0, 36, true, 0], ["side door", -9.25, 0, 131.4, true, 0], ["poppy door", -34.15, 0, 119, true, 0], ["loft door", -38.85, 0, 142.5, true, 1], ["shelves door", -16.85, 0, 157, true, 0],
];
function doors(kit: Kit): (scene: Scene) => void {
  const kinds = ["#2c5a4b", "#6d5434"].map((color) => kit.thing(leafDoor(color), 6));
  const open = DOORS.map((): number | null => null);
  const [at, turn] = [new THREE.Matrix4(), new THREE.Matrix4()];
  return ({ w, dt, eye }) => {
    for (const one of kinds) one.clear();
    DOORS.forEach(([id, x, y, z, alongZ, color], i) => {
      const goal = w.off.has(id) ? 1 : 0;
      open[i] = open[i] === null ? goal : open[i]! + clamp(goal - open[i]!, -dt * 2.4, dt * 1.2);
      if (open[i]! > 0.98 || Math.hypot(eye[0] - x, eye[2] - z) > 34) return;
      const wide = id === "slide hatch" ? 4 / LEAF.wide : 1.02;
      kinds[color]!.put(at.makeRotationY(alongZ ? HALF : 0).setPosition(x, y + soft(open[i]!) * (LEAF.high - 0.05), z).multiply(turn.makeScale(wide, 1, 1)));
    });
    for (const one of kinds) one.show();
  };
}

// ---------- Archive and stairs ----------

function archive(kit: Kit): (scene: Scene, own: LongOwn) => void {
  const kinds = [71, 72, 73].map((seed) => kit.thing(stack(seed), 3));
  const [door, stairs, wheel] = [kit.thing(archiveDoor()), kit.thing(rollingStair(), 2), kit.thing(wheelOf(false), 2)];
  const [at, turn] = [new THREE.Matrix4(), new THREE.Matrix4()];
  const things = [...kinds, door, stairs, wheel];
  return (scene, own) => {
    const { clock, mover } = scene;
    for (const one of things) one.clear();
    if (isIn(scene, -16, 56, 66, 112)) {
      door.put(outOfPose(mover("archive door"), at));
      if (scene.eye[0] > 6) {
        stackNames.forEach((name, i) => {
          const bank = own.stacks.banks[Math.floor(i / 4)]!;
          const pose = mover(name);
          outOfPose(pose, at).setPosition(pose.x + (bank.rolls ? Math.sin(clock * 67 + i) * 0.012 : 0), pose.y, pose.z);
          kinds[i % 3]!.put(at);
        });
        for (const name of stairNames) stairs.put(outOfPose(mover(name), at));
        BANKS.forEach(({ wheel: { x, y, z } }, i) => {
          const { amber, at: places } = own.stacks.banks[i]!;
          if (amber === null) wheel.put(at.makeTranslation(x - 0.16, y, z).multiply(turn.makeRotationX(places[1]! * 3.2)));
        });
      }
    }
    for (const one of things) one.show();
  };
}

// ---------- Tubes, laboratory ----------

/** A place so far along a line of corners, 0..1, and which way it goes on. */
function along(points: readonly { x: number; y: number; z: number }[], k: number): { x: number; y: number; z: number; way: number } {
  const long = points.slice(1).map((b, i) => Math.hypot(b.x - points[i]!.x, b.y - points[i]!.y, b.z - points[i]!.z));
  let left = clamp(k) * long.reduce((sum, v) => sum + v, 0);
  let i = 0;
  while (i < long.length - 1 && left > long[i]!) left -= long[i++]!;
  const [a, b] = [points[i]!, points[i + 1]!];
  const t = clamp(left / long[i]!);
  return { x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), z: mix(a.z, b.z, t), way: Math.atan2(b.x - a.x, b.z - a.z) };
}
function works(kit: Kit): (scene: Scene, own: LongOwn, sparks: Spark[]) => void {
  const { quick } = kit;
  const [paper, heavy, bells] = [kit.thing(paperCapsule()), kit.thing(heavyCapsule(), 3), kit.thing(glassBell(), 9)];
  const at = new THREE.Matrix4();
  const things = [paper, heavy, bells];
  return (scene, own, sparks) => {
    const { w, clock, dream } = scene;
    for (const one of things) one.clear();
    if (isIn(scene, 24, 60, 14, 80)) {
      const p = along(PAPER, own.tubes.paper);
      paper.at(p.x, p.y + Math.sin(dream * 5) * 0.012, p.z, p.way);
      sparks.push({ x: p.x, z: p.z, radius: 4.4, power: 0.9 + 0.1 * Math.sin(dream * 4), color: hex("#ffd890") });
      own.tubes.valves.forEach(({ runs }, i) => {
        if (runs === null) return;
        const { from, to } = VALVES[i]!;
        const long = Math.hypot(to.x - from.x, to.z - from.z);
        const k = clamp(runs / long);
        const [x, z] = [mix(from.x, to.x, k), mix(from.z, to.z, k)];
        heavy.at(x, TUBES.y + 1.1, z, Math.atan2(to.x - from.x, to.z - from.z));
        for (let n = 1; n < 9; n++) quick.box([x - ((to.x - from.x) / long) * (0.9 + n * 0.34), TUBES.y + 1.1 + (chanceOf(n, Math.floor(clock * 20)) - 0.5) * 0.7, z - ((to.z - from.z) / long) * (0.9 + n * 0.34)], [0.12, 0.12, 0.12], hex("#dff6ec"), 0.8, [n, clock * 5, 0]);
      });
      // Loose pills that go down the chute with him.
      if (own.tubes.slides) for (let n = 0; n < 12; n++) {
        const t = fract(clock * 1.3 + n / 12);
        const z = w.hero.z - 0.4 - t * 1.8;
        quick.box([w.hero.x + (chanceOf(n) - 0.5) * 1.5, ((z - SLIDE.z0) / (SLIDE.z1 - SLIDE.z0)) * 5 + 0.12 + Math.sin(t * Math.PI) * 0.3, z], [0.12, 0.08, 0.08], n % 2 ? hex("#dcebdf") : hex("#d8745c"), 0, [t * 9, n, 0]);
      }
    }
    if (isIn(scene, 22, 50, 14, 34)) DRIP.rows.forEach((x, i) => {
      // What falls when a row lets go, and what hangs at every neck until then.
      const t = (own.lab.drip - dripFrom(i) - DRIP.warn + 0.45 + dripTurn) % dripTurn;
      for (let n = 0; n < 10; n++) {
        const z = DRIP.z0 + 0.55 + n * 0.62;
        const fall = t < 0.5 ? 2.85 * (t / 0.5) ** 2 : 0;
        quick.box([x, 2.86 - fall, z], [0.06, t < 0.5 ? 0.2 : 0.08 + 0.05 * Math.sin(clock * 5 + n), 0.06], hex("#ffd070"), 1.6);
      }
    });
    if (isIn(scene, 8, 40, 6, 40)) JARS.tables.forEach(({ x, z }, i) => {
      // One between the lens and him would put him behind bars.
      const [sx, sz] = [w.hero.x - scene.eye[0], w.hero.z - scene.eye[2]];
      const beside = clamp(((x - scene.eye[0]) * sx + (z - scene.eye[2]) * sz) / Math.max(sx * sx + sz * sz, 0.01));
      if (Math.hypot(x - scene.eye[0] - sx * beside, z - scene.eye[2] - sz * beside) < 0.75) return;
      const k = own.lab.lids[i]!;
      const rattles = i === JARS.rattles && w.beats[LAB_BEAT.jars]!.begun !== null && w.beats[LAB_BEAT.jars]!.done === null && Math.sin(clock * 1.7) > 0.3;
      const jump = rattles ? Math.abs(Math.sin(clock * 38)) * 0.05 : 0;
      at.makeRotationZ(k * 1.1 + (rattles ? Math.sin(clock * 41) * 0.05 : 0)).setPosition(x + k * 0.7, JARS.top[1] + 0.03 + jump + Math.sin(k * Math.PI) * 0.7, z);
      bells.put(at);
    });
    for (const one of things) one.show();
  };
}

// ---------- The scales ----------

function balance(kit: Kit): (scene: Scene, own: LongOwn) => void {
  const { quick } = kit;
  const [bar, pans, white] = [kit.thing(beam()), kit.thing(pan(), 2), kit.thing(packet())];
  const [at, turn] = [new THREE.Matrix4(), new THREE.Matrix4()];
  // The beam lies along its own x, from the second pan to the first.
  const way = Math.atan2(-(PANS[0].z - PANS[1].z), PANS[0].x - PANS[1].x);
  let lean = 0;
  return (scene, own) => {
    for (const one of [bar, pans, white]) one.clear();
    if (isIn(scene, 6, 42, -16, 24)) {
      const { w, dt, clock } = scene;
      const { sinks, tips } = own.scales;
      const thrown = tips.map((t) => (t === null ? 0 : Math.sin(clamp(t / 1.4) * Math.PI)));
      const goal = (sinks[1]! - sinks[0]!) * 0.075 + (thrown[0]! - thrown[1]!) * 0.26;
      lean += (goal - lean) * Math.min(1, dt * (thrown[0]! + thrown[1]! > 0 ? 14 : 3));
      const sway = Math.sin(clock * 0.7) * 0.006;
      at.makeRotationY(way).multiply(turn.makeRotationZ(lean + sway)).setPosition(SCALES.x, SCALES.beam + 0.3, SCALES.z);
      bar.put(at);
      quick.beam([SCALES.x, SCALES.beam + 0.8, SCALES.z], [SCALES.x, 12, SCALES.z], 0.11, BRASS);
      // One shaft of light from the eye of the dome, in long strokes.
      for (let n = 0; n < 18; n++) {
        const [a, far] = [n * 2.4, 0.4 + 0.6 * chanceOf(n, 3)];
        const top: V3 = [SCALES.x + Math.sin(a) * 1.3 * far, 11.4, SCALES.z + Math.cos(a) * 1.3 * far];
        const foot: V3 = [SCALES.x + Math.sin(a) * 3.4 * far, 0, SCALES.z + Math.cos(a) * 3.4 * far];
        const from = fract(chanceOf(n, 5) + clock * 0.035) * 0.8;
        const [p, q] = [from, from + 0.16 + 0.1 * chanceOf(n, 6)].map((t): V3 => [mix(top[0], foot[0], t), mix(top[1], foot[1], t), mix(top[2], foot[2], t)]);
        quick.beam(p!, q!, 0.022 * Math.sin((from / 0.8) * Math.PI), hex("#9fe8cc"), 0.5);
      }
      PANS.forEach(({ x, z, r }, i) => {
        const s = i === 0 ? 1 : -1;
        const end: V3 = [SCALES.x + s * Math.cos(way) * 4.5, SCALES.beam + 0.3 + s * Math.sin(lean + sway) * 4.5, SCALES.z - s * Math.sin(way) * 4.5];
        // Thrown, it stands on one edge for a moment and tips out what stood on it.
        const tilt = thrown[i]! * 0.62;
        const up = thrown[i]! * 1.5;
        const out = way + (i === 0 ? 0 : Math.PI);
        at.makeRotationY(out).multiply(turn.makeRotationZ(tilt)).setPosition(x, 0.02 - sinks[i]! * 0.01 + up, z);
        pans.put(at);
        for (const a of [0.5, 0.5 + (Math.PI * 2) / 3, 0.5 + (Math.PI * 4) / 3]) {
          const p = new THREE.Vector3(Math.sin(a) * (r - 0.06), 0.12, Math.cos(a) * (r - 0.06)).applyMatrix4(at);
          const [dx, dy, dz] = [end[0] - p.x, end[1] - p.y, end[2] - p.z];
          // Links, every second one turned: a chain, and thick enough to hold a room.
          const links = 15;
          for (let n = 0; n < links; n++) {
            const [f, t] = [(n + 0.08) / links, (n + 0.92) / links];
            quick.beam([p.x + dx * f, p.y + dy * f, p.z + dz * f], [p.x + dx * t, p.y + dy * t, p.z + dz * t], n % 2 ? 0.13 : 0.08, hex("#dcb65e"), 0.35);
          }
        }
        if (i === 1 && w.beats[SCALES_BEAT.dispenser]!.begun === null) white.at(x + 0.4, 0.06, z - 0.3, 0.6);
      });
    }
    for (const one of [bar, pans, white]) one.show();
  };
}

// ---------- The hall a second time, and over it ----------

/** The tubes of the waiting hall, as `pharmacy-front.ts` hangs them: at his second visit only three of them burn, and one of these flickers. */
const HALL_TUBES = Array.from({ length: 6 }, (_, i): (readonly [number, number])[] => [[i === 5 ? -0.4 : -3.4, 12.6 + i * 5.7], ...(i === 3 ? [] : [[4.1, 13.8 + i * 5.7] as const])]).flat();
const BURN: readonly number[] = [4, 9];
const FLICKERS = 6;
/** Whether the waiting hall lies in its night light. */
export const isNight = (w: World): boolean => w.part === PART.windows || w.part === PART.tops;
/** The tall shelf at the end of the hall: it rattles, leans, loses its goods, falls over its own foot and lies against the stump at the gallery. */
const SPILT = Array.from({ length: 26 }, (_, n) => {
  // Most of it ends up beside the slope, where he sees it.
  const side = n % 3 !== 0;
  return { u: (chanceOf(n) - 0.5) * 2.6, up: 1.4 + 6 * chanceOf(n, 1), at: SHELF.warns * (0.35 + 0.75 * chanceOf(n, 2)), x: side ? RAMP.x1 + 0.12 + 0.75 * chanceOf(n, 3) : -8.8 + 2.5 * chanceOf(n, 3), z: 15.6 + 6.4 * chanceOf(n, 4), size: 0.22 + 0.2 * chanceOf(n, 5) };
});
function topples(kit: Kit, stands: Thing, lies: Thing, t: number | null, clock: number, sparks: Spark[]): void {
  const x = (RAMP.x0 + RAMP.x1) / 2;
  const down = Math.PI / 2 - Math.atan2(GALLERY.y, RAMP.z1 - RAMP.z0);
  const end = SHELF.warns + SHELF.falls;
  const leans = t === null ? 0 : 0.075 * soft(t / SHELF.warns);
  const falls = t === null || t < SHELF.warns ? 0 : clamp((t - SHELF.warns) / SHELF.falls) ** 2.2;
  const bounce = t !== null && t > end && t < end + 0.45 ? Math.sin(((t - end) / 0.45) * Math.PI) * 0.035 : 0;
  const shake = t !== null && t < SHELF.warns ? Math.sin(clock * 57) * 0.012 * clamp(t * 2) : 0;
  const lain = t !== null && t >= end;
  (lain ? lies : stands).put(new THREE.Matrix4().makeRotationX(mix(leans, down, falls) - bounce).setPosition(x + shake, 0, RAMP.z0));
  if (t === null) return;
  // A light on it while it falls, and a small one at its foot afterwards: the way begins there.
  sparks.push({ x, z: lain ? RAMP.z0 : 17, radius: lain ? 4 : 6.5, power: lain ? 0.5 : 0.9 * clamp(t * 2), color: hex("#ffd890") });
  SPILT.forEach((one, n) => {
    const k = clamp((t - one.at) / 0.75);
    if (k <= 0) return;
    const { size } = one;
    kit.quick.box([mix(x + one.u, one.x, k), mix(one.up, size * 0.38, k * k), mix(RAMP.z0 + SHELF.deep + 0.2, one.z, k)], [size, size * 0.75, size * 0.7], n % 3 ? hex("#b9cdc0") : hex("#8ea99c"), 0.4, [n + (1 - k) * 6, n * 1.7, k < 1 ? k * 5 : 0].map((v, i) => (k < 1 ? v : i === 1 ? v : 0)) as V3);
  });
}
function hallAgain(kit: Kit): { show(scene: Scene, own: LongOwn, sparks: Spark[]): void; rises(w: World): void } {
  const kinds = Array.from({ length: KINDS }, (_, i) => i);
  const [bodies, heads] = [kinds.map((k) => kit.thing(standing(k), 8)), kinds.map((k) => kit.thing(head(k), 8))];
  const [stands, lies, bars, dead] = [kit.thing(tallShelf(0.94)), kit.thing(tallShelf(0.2)), kit.thing(grille()), kit.thing(deadTube(), HALL_TUBES.length)];
  const [at, turn] = [new THREE.Matrix4(), new THREE.Matrix4()];
  const things: readonly Thing[] = [...bodies, ...heads, stands, lies, bars, dead];
  let since: number | null = null;
  return {
    rises: (w) => void (since = w.time),
    show(scene, own, sparks) {
      const { w, eye, hero, mover, dream, clock } = scene;
      for (const one of things) one.clear();
      if (isIn(scene, -16, 16, -16, 74)) {
        if (isNight(w)) {
          const fails = Math.sin(clock * 2.3) > 0.4 && Math.sin(clock * 31) > 0;
          HALL_TUBES.forEach(([x, z], i) => {
            const burns = BURN.includes(i) || (i === FLICKERS && !fails);
            if (!burns) dead.at(x, 6.1, z);
            else sparks.push({ x, z, radius: 7.5, power: 0.75, color: hex("#9df2d0") });
          });
        }
        if (!w.off.has("crowd")) crowdNames.forEach((name, i) => {
          if (own.tops.crowd[i]!.steps === GONE) return;
          const { x, y, z, turn: heading } = mover(name);
          // Whoever stands right before the lens would hide everything.
          if (Math.hypot(x - eye[0], z - eye[2]) < 0.8) return;
          const kind = (i * 5 + 2) % KINDS;
          const step = own.tops.crowd[i]!.t < 0.22 ? 0.09 : 0;
          at.makeRotationY(heading).multiply(turn.makeRotationX(step)).multiply(turn.makeRotationZ(Math.sin(dream * 0.6 + i * 2.4) * 0.012)).setPosition(x, y, z);
          bodies[kind]!.put(at);
          const far = Math.max(0.5, Math.hypot(hero.x - x, hero.z - z));
          at.multiply(turn.makeTranslation(...NECK.standing)).multiply(turn.makeRotationX(-Math.atan2(hero.y, far) * 0.9 + 0.04));
          heads[kind]!.put(at);
        });
        if (isNight(w)) topples(kit, stands, lies, own.tops.ramp, clock, sparks);
      }
      if (isIn(scene, -16, 44, 78, 140)) {
        const up = since !== null ? soft((w.time - since) / 1.4) : w.off.has("grille") ? 1 : 0;
        if (!w.off.has("grille")) since = w.flags.has("grille up") ? since : null;
        bars.at(0, up * (GRILLE.high - 0.1), GRILLE.z);
      }
      for (const one of things) one.show();
    },
  };
}

// ---------- Where it grows, and what does not want to be looked at ----------

function outside(kit: Kit): (scene: Scene, own: LongOwn, sparks: Spark[]) => void {
  const { quick } = kit;
  const [lit, dark, first, second, bell, her] = [kit.thing(skyCross(true)), kit.thing(skyCross(false)), kit.thing(watcher(0)), kit.thing(watcher(1)), kit.thing(counterBell(false)), kit.thing(mariam())];
  const things = [lit, dark, first, second, bell, her];
  const at = new THREE.Matrix4();
  return (scene, own, sparks) => {
    const { w, eye, clock, hero, mover } = scene;
    for (const one of things) one.clear();
    // Once in three seconds it goes out for a moment, as long as he has not reached the counter.
    const sky = w.part < PART.round && fract(clock / 3) > 0.12 ? lit : dark;
    if (eye[0] < -11 || eye[2] < 0 || eye[2] > 165) sky.at(0, 21, 181.5, eye[0] < -11 ? 0.5 : 0);
    else if (Math.abs(eye[0]) < 9 && eye[1] > 5.2 && eye[2] > 64 && eye[2] < OUTLOOK.end.z - 1) {
      // Within a window it stands small and close, where the line from his eye to it goes through the pane. Here it hangs lower than it is, or the roof would hide it.
      const k = (OUTLOOK.end.z - 0.14 - eye[2]) / (181.5 - eye[2]);
      sky.at(eye[0] * (1 - k), mix(eye[1], 9.5, k), OUTLOOK.end.z - 0.14, 0, k);
    } else if (Math.abs(eye[0]) < 9 && eye[1] < 6 && eye[2] > 64 && eye[2] < 114) {
      const k = (OUTLOOK.roof.y - 0.15 - eye[1]) / (25.5 - eye[1]);
      const z = mix(eye[2], 181.5, k);
      if (z > 106 && z < 126) sky.at(eye[0] * (1 - k), mix(eye[1], 21, k), z, 0, k);
    }
    if (isIn(scene, -38, -10, 110, 140) && own.garden.rain > 0) {
      const much = clamp(own.garden.rain * 1.5);
      for (let n = 0; n < 110 * much; n++) {
        const t = fract(clock * (1.5 + 0.5 * chanceOf(n, 2)) + chanceOf(n, 3));
        const [x, z] = [clamp(hero.x + (chanceOf(n) - 0.5) * 16, GLASS.x0 + 0.3, GLASS.x1 - 0.3), clamp(hero.z + (chanceOf(n, 1) - 0.4) * 17, GLASS.z0 + 0.3, GLASS.z1 - 0.3)];
        const y = 4.5 * (1 - t);
        if (y < 0.25) quick.box([x, 0.02, z], [0.26 * (0.4 + t), 0.01, 0.26 * (0.4 + t)], hex("#bfe8ee"), 0.6, [0, n, 0]);
        else quick.beam([x, y, z], [x + 0.03, Math.min(4.5, y + 0.5), z], 0.014, hex("#cfeef2"), 0.7);
      }
    }
    if (isIn(scene, -60, -32, 112, 138)) {
      // Mariam at her window: she follows him with her eyes, one hand on the pane.
      const way = Math.atan2(hero.x - HER_WINDOW.x, hero.z - HER_WINDOW.z);
      her.put(at.makeRotationY(clamp(way, HALF - 0.45, HALF + 0.45) + 0.03 * Math.sin(clock * 0.6)).scale(HER).setPosition(HER_WINDOW.x - 0.62, HER_WINDOW.y0 - 1.05 + 0.012 * Math.sin(clock * 1.4), HER_WINDOW.z + 0.08));
      // The haze over a bed that breathes: it swells, and thins out again.
      for (const { x, z, t, warn, lasts, kind, id } of w.zones) {
        if (kind !== "poppy") continue;
        const k = t < warn ? 0.25 * (t / warn) : soft((t - warn) * 2.5) * soft((warn + lasts - t) * 2.2);
        for (let n = 0; n < 11; n++) {
          const a = n * 2.4 + id + clock * 0.35;
          const d = (0.25 + 1.25 * chanceOf(n, 5)) * k;
          const size = (0.3 + 0.3 * chanceOf(n, 6)) * k;
          quick.box([x + Math.sin(a) * d, 0.5 + 1.2 * chanceOf(n, 7) * k + 0.1 * Math.sin(clock * 2 + n), z + Math.cos(a) * d], [size, size * 0.6, size], n % 3 ? hex("#d88a84") : hex("#ff6a4a"), 0.7, [n, clock * 0.8 + n, 0]);
        }
      }
      sparks.push({ x: POPPIES.x, z: POPPIES.z, radius: 5, power: 0.35 + 0.1 * Math.sin(clock * 1.3), color: hex("#7dedbb") });
    }
    if (isIn(scene, -40, -4, 136, 163)) {
      [first, second].forEach((one, i) => {
        const { x, y, z } = mover(WATCHERS[i]!.name);
        const stare = own.watched.stare[i]!;
        const angry = clamp((stare - STARE.warns) / (STARE.throws - STARE.warns));
        const shake = own.watched.moves[i] ? Math.sin(clock * 73) * 0.02 : Math.sin(clock * 61) * 0.035 * angry;
        one.at(x + shake, y, z);
        if (stare < 0.3) return;
        // Its pupils begin to glow and grow on the side where he stands; then its brows come down.
        const { hw, hd } = WATCHERS[i]!;
        const lies = hw > hd;
        const side = lies ? Math.sign(hero.z - z) : Math.sign(hero.x - x);
        const out = Math.min(hw, hd) + 0.33;
        const at = (u: number, up: number, o = out): V3 => (lies ? [x + shake + u, y + up, z + side * o] : [x + side * o, y + up, z + u]);
        const size = 0.1 + 0.16 * clamp(stare / STARE.throws);
        const glow = 0.5 + 2.4 * clamp(stare / STARE.warns) * (angry > 0 ? 0.8 + 0.2 * Math.sin(clock * 22) : 0.6);
        for (const s of [-1, 1]) {
          quick.box(at(s * 0.42, 2.17), lies ? [size, size, 0.05] : [0.05, size, size], EMBER, glow);
          if (angry > 0) quick.beam(at(s * 0.16, 2.34), at(s * 0.7, 2.44 + 0.16 * angry), 0.05, EMBER, glow);
        }
        sparks.push({ x: x + (lies ? 0 : side * 1.2), z: z + (lies ? side * 1.2 : 0), radius: 3.4, power: 0.25 + 1.3 * angry, color: EMBER });
      });
      // What it throws: boxes off its top, in a bow to the place that is marked on the floor.
      for (const { kind, x, y, z, t, warn, id } of w.zones) {
        if (kind !== "goods" || t > warn) continue;
        const from = WATCHERS.reduce((a, b) => (Math.hypot(a.x - x, a.z - z) < Math.hypot(b.x - x, b.z - z) ? a : b));
        for (let n = 0; n < 9; n++) {
          const k = clamp((t / warn - 0.12 * chanceOf(n, 4)) / (1 - 0.12 * chanceOf(n, 4)));
          const [a, d] = [n * 2.4 + id, STARE.r * 0.75 * Math.sqrt(chanceOf(n, 5))];
          const u = (chanceOf(n) - 0.5) * 2.6;
          const [x0, z0] = from.hw > from.hd ? [from.x + u, from.z] : [from.x, from.z + u];
          const size = 0.24 + 0.2 * chanceOf(n, 6);
          quick.box([mix(x0, x + Math.sin(a) * d, k), mix(4.3, y + 0.15, k * k) + Math.sin(k * Math.PI) * 0.7, mix(z0, z + Math.cos(a) * d, k)], [size, size * 0.8, size * 0.7], n % 3 ? hex("#c9d8cd") : hex("#7f9a8e"), 0.45, [n + k * 7, k * 5, n]);
        }
      }
      if (hero.x > -18 && hero.y < -0.4) for (let n = 0; n < 6; n++) {
        const t = fract(clock * 0.34 + n / 6);
        quick.box([hero.x + Math.sin(hero.yaw) * (0.3 + t * 0.6) + (chanceOf(n) - 0.5) * 0.2, hero.y + 1.58 + t * 0.2, hero.z + Math.cos(hero.yaw) * (0.3 + t * 0.6)], [0.09 * (1 - t), 0.06 * (1 - t), 0.09 * (1 - t)], hex("#e6f7f4"), 0.6, [t * 2, n, 0]);
      }
      if (hero.x > DUCT.x0 - 3) sparks.push({ x: -12.1, z: DUCT.z0 + 1, radius: 3.4, power: 0.4, color: hex("#ffd08a") });
    }
    if (eye[2] > 150 && Math.abs(eye[0]) < 16 && w.part === PART.round && own.watched.bell === null && !w.off.has("counter floor") && !w.off.has("pile")) bell.put(at.makeTranslation(BELL.x, BELL.y, BELL.z));
    for (const one of things) one.show();
  };
}

// ---------- Amber ----------

const HANDLES: Readonly<Record<string, number>> = { brake: 1, valve: 1.25, tap: 1, catch: 1.5 };
/** Kinds that are drawn here, and not by the page. */
export const AMBERS = ["wheel", "bell", ...Object.keys(HANDLES)];
function ambers(kit: Kit): (scene: Scene, sparks: Spark[]) => void {
  const [wheel, handle, bell] = [kit.thing(wheelOf(true), 2), kit.thing(amberHandle(), 4), kit.thing(counterBell(true))];
  const at = new THREE.Matrix4();
  return ({ w, clock, hero }, sparks) => {
    for (const one of [wheel, handle, bell]) one.clear();
    for (const { kind, x, y, z } of w.bolts) {
      if (!AMBERS.includes(kind) || Math.hypot(x - hero.x, z - hero.z) > 40) continue;
      const beat = 1 + 0.08 * Math.sin(clock * 8);
      if (kind === "wheel") wheel.put(at.makeScale(beat, beat, beat).setPosition(x - 0.16, y, z));
      else if (kind === "bell") bell.at(x, y, z, 0, beat);
      else handle.at(x, y, z, Math.atan2(hero.x - x, hero.z - z), HANDLES[kind]! * beat);
      sparks.push({ x, z, radius: 2.8, power: 0.7 + 0.2 * Math.sin(clock * 8), color: AMBER });
    }
    for (const one of [wheel, handle, bell]) one.show();
  };
}

/** The tall shelf while it falls: nobody should miss how the way comes about. */
export const watchThis = (w: World): { x: number; z: number } | null => {
  const t = w.part === PART.windows ? (w.own as LongOwn).tops.ramp : null;
  return t !== null && t < SHELF.warns + SHELF.falls ? { x: (RAMP.x0 + RAMP.x1) / 2, z: 16 } : null;
};
export interface LongMoves {
  show(scene: Scene, sparks: Spark[]): void;
  happen(event: Happening, w: World): boolean;
}
export function createLongMoves(kit: Kit): LongMoves {
  const [leaves, stacks, tubes, scales, hall, grows, lit] = [doors(kit), archive(kit), works(kit), balance(kit), hallAgain(kit), outside(kit), ambers(kit)];
  return {
    show(scene, sparks) {
      const own = scene.w.own as LongOwn;
      leaves(scene);
      stacks(scene, own);
      tubes(scene, own, sparks);
      scales(scene, own);
      hall.show(scene, own, sparks);
      grows(scene, own, sparks);
      lit(scene, sparks);
    },
    happen(event, w) {
      if (event.kind !== "own") return false;
      if (event.what === "grille rises") hall.rises(w);
      return sounds(kit, event);
    },
  };
}

function sounds(kit: Kit, { what, x, y, z, loud = 1 }: Extract<Happening, { kind: "own" }>): boolean {
  const play = (name: string, much = 1, pace = 1): void => kit.sound(name, { x, y, z }, much * loud, pace);
  const pale: Rgb = hex("#dcebdf");
  switch (what) {
    case "wheel turns": play("reload", 0.8, 0.8); play("boss-snap", 0.6, 1.4); kit.burst([x, y, z], 12, AMBER, 3, 0.05); return true;
    case "brake breaks": case "valve bursts": case "tap bursts": case "catch breaks": play("boss-snap", 0.9, 1.2); kit.burst([x, y, z], 16, AMBER, 3.6, 0.06); if (what !== "brake breaks") kit.burst([x, y, z], 12, pale, 4.4, 0.05); return true;
    case "stacks roll": play("boss-creak", 0.9, 0.6); play("boss-whirl", 0.4, 0.5); kit.shake(0.12); return true;
    case "stacks stand": play("stone", 0.9, 0.6); kit.shake(0.2); return true;
    case "stacks crush": play("pursuer-slam", 1, 0.8); kit.shake(0.4); kit.burst([x, 1, z], 22, pale, 4, 0.09); return true;
    case "stair rolls": play("boss-creak", 0.4, 1.2); return true;
    case "stair stands": play("stone", 0.8, 0.9); kit.shake(0.15); return true;
    case "capsule strikes": play("boss-hand", 0.8, 1.1); kit.shake(0.2); kit.burst([x, y, z], 14, pale, 4, 0.07); return true;
    case "capsule lands": play("pursuer-slam", 0.7, 1.2); kit.shake(0.25); kit.burst([x, y, z], 14, BRASS, 3.4, 0.06); return true;
    case "pills run": play("teeth-chatter", 0.8, 1.5); play("dodge", 0.7, 0.7); return true;
    case "row drips": play("fizzle", 0.3, 1.6); return true;
    case "lid rattles": play("teeth-chatter", 0.5, 1.7); return true;
    case "lid lifts": play("clock-bell", 0.4, 1.9); return true;
    case "catch creaks": play("boss-creak", 0.7, 1.3); return true;
    case "pan falls": play("clock-bell", 0.8, 0.5); play("boss-land", 0.9, 0.9); kit.shake(0.6); kit.burst([x, 0.5, z], 26, BRASS, 4.6, 0.09); return true;
    case "tall shelf leans": play("boss-creak", 0.9, 0.6); play("teeth-chatter", 0.7, 0.6); return true;
    case "goods spill": play("boss-slump", 0.7, 1.1); play("teeth-chatter", 0.6, 0.9); kit.burst([x, y, z], 10, pale, 2.4, 0.06); return true;
    case "tall shelf tips": play("boss-creak", 1, 0.45); play("boss-whirl", 0.5, 0.5); return true;
    case "tall shelf lies": play("boss-slump", 0.8, 0.7); play("boss-land", 0.9, 0.7); kit.shake(0.7); kit.burst([x, 0.2, z], 24, pale, 4, 0.09); return true;
    case "crowd steps": play("boss-snap", 0.5, 0.6); play("stone", 0.4, 1.5); return true;
    case "pair sinks": play("boss-creak", 0.9, 0.5); kit.shake(0.15); return true;
    case "grille takes": play("clock-tick", 0.9, 0.9); play("reload", 0.6, 1.3); return true;
    case "grille rises": play("boss-creak", 0.9, 0.9); play("clock-bell", 0.4, 1.4); return true;
    case "shelf stares": play("teeth-chatter", 0.7, 0.6); play("sight-in", 0.6, 0.6); return true;
    case "shelf throws": play("boss-creak", 0.8, 1.3); play("slash", 0.6, 0.7); return true;
    case "goods land": play("boss-slump", 0.8, 1); play("pursuer-slam", 0.4, 1.3); kit.shake(0.2); kit.burst([x, y + 0.2, z], 16, pale, 3.2, 0.08); return true;
    case "rain begins": play("fizzle", 0.9, 0.5); play("sight-in", 0.4, 1.6); return true;
    case "poppies open": play("sight-out", 0.35, 0.7); return true;
    case "counter bell": play("clock-bell", 0.8, 1.5); kit.burst([x, y, z], 8, AMBER, 2, 0.04); return true;
    default: return false;
  }
}
