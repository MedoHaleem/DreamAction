import * as THREE from "three";
import { hex, type Rgb } from "../../../src/ui/campaign/town/mesh";
import {
  AISLE, BEHIND, BELT, BOARD, boxNames, CALLED, CELLAR, COUNTER, DRAWER, drawerNames, drawerTurn, FROZEN, LINE, MARIAM, NARROW, type PharmacyOwn, PRESS, ROPE, ROUND, SEATS, SHOTS, shotNames, waiterAt,
} from "../../../src/levels/places/pharmacy-rules";
import { barOf } from "../../../src/levels/bars";
import type { Happening } from "../../../src/levels/world";
import { outOfPose } from "../greybox-shapes";
import { type Mood, setSky } from "../mood";
import type { Kit, Scene, Shown, Thing } from "../things";
import { COLD_TUBES } from "./pharmacy-back";
import { below, relays } from "./pharmacy-below-moves";
import { AMBERS, createLongMoves, isNight, watchThis } from "./pharmacy-long-moves";
import { ASIDES, NIGHTS, RAGE, SKIES } from "./pharmacy-moods";
import type { Ceiling, Lights, Spark } from "./pharmacy-paint";
import { clerk, head, KINDS, NECK, seated, standing } from "./pharmacy-people";
import {
  AMBER, backWall, band, bell, bigDrawer, blades, carton, cog, coldTube, column, counterPiece, door, EMBER, gate, handWheel, herDrawer, knob, ladder, mobile, parcel, piston, press, rack, segment, shot, shutter, slat, wall,
} from "./pharmacy-things";

/** All that moves in the pharmacy: people who wait, shelves, belts, the stamp, drawers, the counter, and the light itself. */

const TAU = Math.PI * 2;
const clamp = (v: number, lo = 0, hi = 1): number => Math.max(lo, Math.min(hi, v));
const soft = (v: number): number => clamp(v) ** 2 * (3 - 2 * clamp(v));
const mix = (a: number, b: number, k: number): number => a + (b - a) * k;
const around = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));
const fract = (v: number): number => v - Math.floor(v);
const chanceOf = (i: number, n = 0): number => fract(Math.sin(i * 127.1 + n * 311.7) * 43758.5453);

/** What the scene in which he meets the last one does with the round hall, instead of the rules: see `scripts/levels/meets/pharmacy.ts`. */
export interface Staging {
  /** How far a large drawer stands out, in metres, and whether the tubes over them burn red. */
  drawer(i: number): number;
  alarm: boolean;
  /** Puts a box of the pile somewhere; `rest` is its place in the pile. False when it is not there. */
  box(i: number, rest: { x: number; y: number; z: number }, at: THREE.Matrix4): boolean;
  /** How far the clerk has gone down, 0..1. */
  clerk: number;
  /** How red the storm over the glass is, and how much of the tubes the floor mirrors. */
  rage: number;
  shine: number;
}
export const staging: { at: ((second: number) => Staging) | null } = { at: null };
const stagedNow = ({ w }: Scene): Staging | null => (w.meet && staging.at ? staging.at(w.meet.t) : null);

// ---------- The air ----------

type Air = Record<"uAirTint" | "uAirHow" | "uBelow" | "uAbove" | "uMoonlight" | "uMoonFrom", readonly number[]>;
const airOf = ({ air, haze, below, above, moon, from }: Mood): Air => ({
  uAirTint: hex(air), uAirHow: [haze.clear, haze.each, haze.most], uBelow: hex(below), uAbove: hex(above), uMoonlight: hex(moon), uMoonFrom: new THREE.Vector3(...from).normalize().toArray(),
});
/** Changes the air on the way from room to room, as the light fails and as the last one rages. */
function breathe({ view }: Kit): (x: number, z: number, light: number, rage: number) => void {
  const nights = NIGHTS.map(({ mood, z, over }) => ({ air: airOf(mood), z, over }));
  const asides = ASIDES.map(({ mood, x, z, open }) => ({ air: airOf(mood), x, z, open: open === true }));
  const red = airOf({ ...NIGHTS.at(-1)!.mood, ...RAGE });
  const street = view.shared.tSky!.value as THREE.Texture;
  setSky(view, SKIES.storm);
  const storm = view.shared.tSky!.value as THREE.Texture;
  setSky(view, SKIES.rage);
  const wild = view.shared.tSky!.value as THREE.Texture;
  view.shared.tSky!.value = street;
  return (x, z, light, rage) => {
    const gaps = asides.map((one) => Math.hypot(Math.max(0, one.x[0] - x, x - one.x[1]), Math.max(0, one.z[0] - z, z - one.z[1])));
    const outside = asides.some(({ open }, i) => open && gaps[i]! < 1.2);
    view.shared.tSky!.value = outside || (z < 0.2 && Math.abs(x) < 9) ? street : rage > 0.02 ? wild : storm;
    for (const name of Object.keys(red) as (keyof Air)[]) {
      const now = [...nights[0]!.air[name]];
      for (const night of nights.slice(1)) {
        const k = soft((z - night.z) / night.over + 0.5);
        for (let n = 0; n < 3; n++) now[n] = mix(now[n]!, night.air[name][n]!, k);
      }
      asides.forEach((one, i) => {
        const k = 1 - soft(gaps[i]! / 2.4);
        if (k > 0) for (let n = 0; n < 3; n++) now[n] = mix(now[n]!, one.air[name][n]!, k);
      });
      for (let n = 0; n < 3; n++) {
        now[n] = mix(now[n]!, red[name][n]!, rage);
        if (name !== "uAirHow" && name !== "uMoonFrom") now[n]! *= mix(name === "uAirTint" ? 0.06 : 0.09, 1, light);
      }
      (view.shared[name]!.value as THREE.Vector3).fromArray(now);
    }
  };
}

// ---------- Who waits ----------

interface Person {
  x: number;
  /** The floor he stands on; 0 when left out. */
  y?: number;
  z: number;
  heading: number;
  kind: number;
  sits: boolean;
  /** The name of the wall that goes when he is somebody else. */
  id?: string;
  turned: number;
  /** He holds a number that will be called, and looks up at the board. */
  called?: boolean;
}
function people(kit: Kit): (scene: Scene, own: PharmacyOwn) => void {
  const all: Person[] = [
    ...Array.from({ length: LINE.count }, (_, i): Person => {
      const alive = (LINE.alive as readonly number[]).includes(i + 1);
      return { ...waiterAt(i + 1), heading: 0.06 * (chanceOf(i) - 0.5), kind: alive ? 1 : [0, 2, 1, 3, 0, 2, 1, 0, 3, 2, 0, 3][i]!, sits: false, id: `standing ${i + 1}`, turned: 0 };
    }),
    ...BEHIND.map(({ x, z }, i): Person => ({ x, z, heading: 0.2 * (chanceOf(i, 2) - 0.5), kind: [3, 0, 1, 2, 1, 3, 0, 2, 0, 3, 1][i]!, sits: false, id: `behind ${i + 1}`, turned: 0 })),
    ...CALLED.map(({ x, z }, i): Person => ({ x, z, heading: 0.12 * (i - 1), kind: [0, 1, 2][i]!, sits: false, id: `called ${i + 1}`, turned: 0, called: true })),
    ...FROZEN.map(({ x, y, z }, i): Person => ({ x, y, z, heading: 0.3 * (chanceOf(i, 8) - 0.5), kind: [1, 0, 3][i]!, sits: false, id: `frozen ${i + 1}`, turned: 0 })),
    ...SEATS.map(({ x, z, heading }, i): Person => ({ x, z, heading, kind: (i * 3 + 1) % KINDS, sits: true, turned: 0 })),
  ];
  const kinds = Array.from({ length: KINDS }, (_, i) => i);
  const [stand, sit, heads] = [kinds.map((k) => kit.thing(standing(k), 14)), kinds.map((k) => kit.thing(seated(k), 8)), kinds.map((k) => kit.thing(head(k), 20))];
  const [at, turn] = [new THREE.Matrix4(), new THREE.Matrix4()];
  let last = 0;
  return ({ w, hero, eye, dream }, own) => {
    const dt = clamp(w.time - last);
    last = w.time;
    const [hall, frozen] = [eye[2] > -12 && eye[2] < 66 && Math.abs(eye[0]) < 15, eye[2] > 134 && eye[2] < 170 && Math.abs(eye[0]) < 15];
    for (const one of [...stand, ...sit, ...heads]) one.clear();
    if (hall || frozen) {
      const everybody = soft((own.board.his ?? 0) / 0.5);
      all.forEach((one, i) => {
        if (one.z > 100 !== frozen) return;
        if (one.id !== undefined && w.off.has(one.id)) return;
        const [dx, dz] = [one.x - hero.x, one.z - hero.z];
        const way = around(Math.atan2(-dx, -dz) - one.heading);
        // Whoever he does not see looks at him. Whoever he looks at has never moved.
        const unseen = Math.abs(around(Math.atan2(dx, dz) - hero.yaw)) > 1 && Math.hypot(dx, dz) < 13;
        if (unseen) one.turned += clamp(clamp(way, -1.35, 1.35) - one.turned, -dt * 1.1, dt * 1.1);
        // Whoever stands between the lens and him, or right before the lens, would hide everything.
        const [sx, sz] = [hero.x - eye[0], hero.z - eye[2]];
        const along = clamp(((one.x - eye[0]) * sx + (one.z - eye[2]) * sz) / Math.max(sx * sx + sz * sz, 0.01));
        if (Math.hypot(one.x - eye[0] - sx * along, one.z - eye[2] - sz * along) < 0.6 && Math.hypot(dx, dz) > 0.45) return;
        const heeds = one.called ? own.board.heads : one.z < 100 ? everybody : 0;
        const looks = mix(one.called ? 0 : one.turned, one.sits ? clamp(way, -1.5, 1.5) : way, heeds);
        const sway = Math.sin(dream * (0.5 + 0.3 * chanceOf(i, 4)) + i * 2.4) * 0.012;
        at.makeRotationY(one.heading).multiply(turn.makeRotationZ(sway)).setPosition(one.x, one.y ?? 0, one.z);
        (one.sits ? sit : stand)[one.kind]!.put(at);
        const [nx, ny, nz] = one.sits ? NECK.seated : NECK.standing;
        at.multiply(turn.makeTranslation(nx, ny, nz)).multiply(turn.makeRotationY(looks)).multiply(turn.makeRotationX(mix(one.called ? -0.42 : 0.24, -0.05, heeds)));
        heads[one.kind]!.put(at);
      });
    }
    for (const one of [...stand, ...sit, ...heads]) one.show();
  };
}

/** The number over the hall: seven strokes for every digit. */
const DIGITS = ["abcdef", "bc", "abged", "abgcd", "fgbc", "afgcd", "afgedc", "abc", "abcdefg", "abcdfg"] as const;
const STROKES: Readonly<Record<string, readonly [x: number, y: number, up: boolean]>> = { a: [0, 1, false], b: [0.5, 0.5, true], c: [0.5, -0.5, true], d: [0, -1, false], e: [-0.5, -0.5, true], f: [-0.5, 0.5, true], g: [0, 0, false] };
function board(kit: Kit): (scene: Scene, own: PharmacyOwn) => void {
  const [lit, unlit] = [kit.thing(segment(true), 14), kit.thing(segment(false), 14)];
  const [at, own_] = [new THREE.Matrix4(), new THREE.Matrix4()];
  return ({ w, clock }, { board: { shows, t: called, his } }) => {
    // His own number blinks as the others did.
    const t = his !== null && his < 9 ? BOARD.counts + his : called;
    lit.clear();
    unlit.clear();
    // It blinks for a while when it has found its number.
    const on = t === null || t < BOARD.counts || t > BOARD.counts + 2.4 || Math.floor((t - BOARD.counts) * 5) % 2 === 0;
    const lame = t === null && fract(clock * 0.37) < 0.03;
    [Math.floor(shows / 10), shows % 10].forEach((digit, n) => {
      for (const [name, [x, y, up]] of Object.entries(STROKES)) {
        at.makeRotationY(Math.PI).setPosition(n === 0 ? 0.75 : -0.75, 4.95, 43 - 0.02).multiply(own_.makeTranslation(x * 0.82, y * 0.74, 0));
        if (up) at.multiply(own_.makeRotationZ(Math.PI / 2));
        at.multiply(own_.makeScale(0.74, 0.95, 1));
        // By night nobody is called any more.
        (on && !lame && !isNight(w) && DIGITS[digit]!.includes(name) ? lit : unlit).put(at);
      }
    });
    lit.show();
    unlit.show();
  };
}

/** The bands between the posts of the queue: they hold him until the heads have turned, and snap back. */
function bands(kit: Kit): Shown {
  const all = kit.thing(band(), ROPE.posts.length * 2);
  const [at, long] = [new THREE.Matrix4(), new THREE.Matrix4()];
  let snapped = -9;
  return {
    show({ w, eye }) {
      all.clear();
      const t = w.off.has("queue belt") ? w.time - snapped : 0;
      if (eye[2] < 50 && t < ROPE.snaps) {
        const ends = [-9.1, ...ROPE.posts, 9.1];
        ends.slice(1).forEach((x, i) => {
          const from = ends[i]!;
          // Every second one runs into the other post, and they flutter on the way.
          const k = (1 - soft(t / ROPE.snaps)) * (x - from);
          const flutter = t > 0 ? Math.sin(t * 60 + i * 2) * 0.12 : 0;
          all.put(at.makeRotationY(i % 2 ? Math.PI : 0).setPosition(i % 2 ? x : from, flutter, ROPE.z).multiply(long.makeScale(Math.max(k, 0.01), 1, 1)));
        });
      }
      all.show();
    },
    happen(event, w) {
      if (event.kind === "own" && event.what === "belts snap") snapped = w.time;
    },
  };
}

// ---------- Everything that is carried by a mover ----------

const doorsOf = (kit: Kit): [Thing, string][] => [
  // Behind the wall of the shop there is the same wall again, and once more; each is stocked a little differently.
  ...([["first", 0], ["second", 1], ["back", 2]] as const).flatMap(([name, nth]): [Thing, string][] => [[kit.thing(backWall(31 + nth * 2, nth)), `${name} wall left`], [kit.thing(backWall(32 + nth * 2, nth)), `${name} wall right`]]),
  [kit.thing(gate(2.05, 0.25, "hall")), "hall gate"], [kit.thing(gate(2.05, 0.25, "steel")), "store gate"],
  [kit.thing(gate(1.5, 0.22, "cold")), "cold door"], [kit.thing(gate(2.05, 0.25, "cold")), "cold gate"], [kit.thing(rack()), "rack"], [kit.thing(herDrawer()), "mariam"], [kit.thing(press()), "press"],
];
function carried(kit: Kit): (scene: Scene, own: PharmacyOwn) => void {
  const single = doorsOf(kit);
  const shelves = [41, 42, 43].map((seed) => kit.thing(mobile(seed), 4));
  const wheels = kit.thing(handWheel(), 24);
  const drawers = kit.thing(shot(), SHOTS.length);
  const parcels = [0, 1, 2].map((kind) => kit.thing(parcel(kind), 3));
  const rod = kit.thing(piston());
  const [asleep, awake, ladders] = [kit.thing(column(false), DRAWER.count), kit.thing(column(true), DRAWER.count), kit.thing(ladder(), 5)];
  const [round, big, knobs, falls] = [kit.thing(wall()), kit.thing(bigDrawer(), DRAWER.count), kit.thing(knob(), 3), kit.thing(shutter())];
  const [at, turn] = [new THREE.Matrix4(), new THREE.Matrix4()];
  const everything = [...single.map(([thing]) => thing), ...shelves, wheels, drawers, ...parcels, rod, round, big, knobs, falls, asleep, awake, ladders];
  let fallen = 0;
  /** Whether a box, a little larger than it is, stands between the eye and his breast: then only the place it stands on is drawn. */
  const hides = ({ x, y, z }: { x: number; y: number; z: number }, eye: readonly number[], hero: { x: number; y: number; z: number }): boolean => {
    const [half, to] = [BELT.box.half + 0.3, [hero.x, hero.y + 1.25, hero.z]];
    let [from, until] = [0, 1];
    for (const [n, lo, hi] of [[0, x - half, x + half], [1, y - 0.3, y + BELT.box.high + 0.3], [2, z - half, z + half]] as const) {
      const way = to[n]! - eye[n]!;
      if (Math.abs(way) < 1e-6) {
        if (eye[n]! < lo || eye[n]! > hi) return false;
        continue;
      }
      const [a, b] = [(lo - eye[n]!) / way, (hi - eye[n]!) / way];
      [from, until] = [Math.max(from, Math.min(a, b)), Math.min(until, Math.max(a, b))];
    }
    return from < until;
  };
  const edges = ({ x, y, z }: { x: number; y: number; z: number }, eye: readonly number[]): void => {
    const { half } = BELT.box;
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) {
      const [c, d] = [-b, a];
      for (const [p, q] of [[[a, 0.03, b], [c, 0.03, d]], [[a, 0.03, b], [a, 0.28, b]]] as const) {
        const [from, to] = [p, q].map(([u, up, v]): [number, number, number] => [x + u * half, y + up, z + v * half]) as [[number, number, number], [number, number, number]];
        // Close to the lens a line would be a bar across the picture.
        if (Math.min(...[from, to].map((at) => Math.hypot(at[0] - eye[0]!, at[1] - eye[1]!, at[2] - eye[2]!))) > 1.7) kit.quick.beam(from, to, 0.02, PALE, 0.4);
      }
    }
  };
  return (scene, own) => {
    const { w, k, clock, eye, hero, mover, dt } = scene;
    const staged = stagedNow(scene);
    for (const one of everything) one.clear();
    const near = (z0: number, z1: number): boolean => eye[2] > z0 && eye[2] < z1 && Math.abs(eye[0]) < 16;
    for (const [thing, name] of single) thing.put(outOfPose(mover(name), at));
    if (near(38, 98)) {
      own.pairs.forEach(({ state, open }, i) => {
        const squeezed = w.zones.some(({ kind, z }) => kind === "squeeze" && Math.abs(z - (NARROW.z0 + NARROW.long * (i + 0.5))) < 1);
        const shake = state === "rattles" || squeezed ? 0.02 : 0;
        for (const side of [1, -1] as const) {
          const { x, y, z } = mover(`shelf ${side > 0 ? "left" : "right"} ${i + 1}`);
          const jump = Math.sin(clock * 71 + i + side) * shake;
          at.makeRotationY(side > 0 ? 0 : Math.PI).setPosition(x + jump, y, z);
          shelves[(i + (side > 0 ? 0 : 1)) % 3]!.put(at);
          // The wheel turns as the shelf goes: nobody is there to turn it.
          for (const end of [-1, 1] as const) {
            at.makeRotationY(end < 0 ? Math.PI : 0).setPosition(x + jump, 1.15, z + end * (NARROW.long / 2 + 0.03)).multiply(turn.makeRotationZ(open * 9 * side * end));
            wheels.put(at);
          }
        }
      });
      SHOTS.forEach(({ side }, i) => {
        const { x, y, z } = mover(shotNames[i]!);
        const { t, out } = own.shots[i]!;
        const jump = t !== null && out < 0.02 && t < 0.7 ? Math.sin(clock * 83) * 0.035 : 0;
        drawers.put(at.makeRotationY(side > 0 ? 0 : Math.PI).setPosition(x + jump, y, z));
      });
    }
    if (near(80, 142)) {
      boxNames.forEach((name, i) => {
        const pose = mover(name);
        if (pose.y > -1.5 && hides(pose, eye, hero)) edges(pose, eye);
        else if (pose.y > -1.5) parcels[i % 3]!.put(outOfPose(pose, at).multiply(turn.makeRotationY(i * Math.PI)));
      });
      const { y, z } = mover("press");
      rod.at(0, y + 3, z);
    }
    if (near(150, 199) && !(eye[1] < -0.9 && eye[2] > 187)) {
      round.put(outOfPose(mover("ring"), at));
      const ring = mover("ring");
      for (const a of [0.52, 1.7, 2.75, 3.93, 5.5]) ladders.put(outOfPose(ring, at).multiply(turn.makeRotationY(a)));
      drawerNames.forEach((name, i) => {
        const pose = mover(name);
        const one = own.wall.open.find(({ drawer }) => drawer === i);
        const rattles = one !== undefined && one.t < 0.8;
        const alarm = (one !== undefined && !one.shut && (!rattles || Math.floor(clock * 9) % 2 === 0)) || (own.wave !== null && own.drawers[i]! > 0.1) || staged?.alarm === true;
        (alarm ? awake : asleep).put(outOfPose(ring, turn).multiply(at.makeRotationY(drawerTurn(i))));
        big.put(outOfPose(pose, at).multiply(turn.makeTranslation(0, 0, staged ? -staged.drawer(i) : rattles ? -0.05 - Math.sin(clock * 77) * 0.05 : 0)));
        if (one && !one.shut) glowing(kit, pose, rattles ? 0.6 + 0.4 * Math.sin(clock * 30) : 1, own.drawers[i]!);
      });
      // The shutter comes down as the wall begins to turn.
      fallen = w.off.has("ring door") ? 0 : Math.min(1, fallen + dt * 2.4);
      if (fallen > 0) falls.put(outOfPose(mover("ring"), at).multiply(turn.makeTranslation(0, 6.1 * (1 - fallen ** 2), 0)));
      for (const bolt of w.bolts) if (bolt.kind === "knob") knobs.at(mix(bolt.was.x, bolt.x, k), bolt.y, mix(bolt.was.z, bolt.z, k), 0, 1 + 0.13 * Math.sin(clock * 9));
    }
    for (const one of everything) one.show();
  };
}

/** Light out of a drawer that is about to open, or stands open: in the crack around its front, and on what lies in it. */
function glowing({ quick }: Kit, { x, z, turn }: { x: number; z: number; turn: number }, much: number, out: number): void {
  const [s, c] = [Math.sin(turn), Math.cos(turn)];
  const at = (u: number, y: number, o: number): [number, number, number] => [x + u * c + o * s, y, z - u * s + o * c];
  const { hw, hd, high } = DRAWER;
  const front = -hd + 0.09;
  const back = Math.min(hd, front + Math.max(0.1, out));
  for (const u of [-hw - 0.02, hw + 0.02]) quick.beam(at(u, 0.06, front), at(u, high, front), 0.05, EMBER, 1.5 + much);
  quick.beam(at(-hw, high + 0.02, front), at(hw, high + 0.02, front), 0.05, EMBER, 1.5 + much);
  // Stripes of it on the floor, out into the hall.
  const far = 0.7 + 1.5 * Math.min(1, out + 0.25 * much);
  for (let i = -3; i <= 3; i++) quick.beam(at(i * 0.27, 0.014, front - 0.12), at(i * 0.42, 0.014, front - 0.12 - far), 0.055, EMBER, 1 + 0.5 * much);
  if (out < 0.2) return;
  // Bars of light on the bottom of it, and a glow at its back where they come from.
  for (let i = 0; i < 4; i++) quick.beam(at(-hw * 0.86, 0.3, front + 0.25 + ((back - front) * i) / 4), at(hw * 0.86, 0.3, front + 0.25 + ((back - front) * i) / 4), 0.045, EMBER, 1.1);
  quick.beam(at(-hw * 0.9, 0.5, back - 0.02), at(hw * 0.9, 0.5, back - 0.02), 0.5, EMBER, 0.9);
}

// ---------- What nobody stops ----------

function machinery(kit: Kit): (scene: Scene, own: PharmacyOwn) => void {
  const { a, b, y } = BELT;
  const [slatA, slatB] = [kit.thing(slat(a.z1 - a.z0), 40), kit.thing(slat(b.half * 2), 26)];
  const small = [60, 64, 65].map((seed) => kit.thing(carton(seed), 40));
  const [cogs, cogsSmall] = [kit.thing(cog(0.95, 14), 4), kit.thing(cog(0.55, 9), 4)];
  const [lit, unlit, fans] = [kit.thing(coldTube(true), 6), kit.thing(coldTube(false), 6), kit.thing(blades(), 4)];
  const things = [slatA, slatB, ...small, cogs, cogsSmall, lit, unlit, fans];
  const [at, turn, scale] = [new THREE.Matrix4(), new THREE.Euler(), new THREE.Vector3()];
  const [spin, place] = [new THREE.Quaternion(), new THREE.Vector3()];
  const box = (i: number, x: number, up: number, z: number, [w, h, d]: readonly [number, number, number], ax: number, ay: number, az: number): void =>
    small[i % 3]!.put(at.compose(place.set(x, up, z), spin.setFromEuler(turn.set(ax, ay, az, "YXZ")), scale.set(w, h, d)));
  return ({ eye, dream, clock }, own) => {
    for (const one of things) one.clear();
    const near = (z0: number, z1: number): boolean => eye[2] > z0 && eye[2] < z1 && Math.abs(eye[0]) < 16;
    if (near(80, 140)) {
      const [stepA, stepB] = [0.5, 0.5];
      const [countA, countB] = [Math.round((a.half * 2) / stepA), Math.round((b.z1 - b.z0) / stepB)];
      for (let i = 0; i < countA; i++) slatA.put(at.makeRotationY(Math.PI / 2).setPosition(-a.half + (((i + fract((own.clock * a.speed) / stepA)) * stepA) % (a.half * 2)), y, (a.z0 + a.z1) / 2));
      for (let i = 0; i < countB; i++) slatB.put(at.makeRotationY(Math.PI).setPosition(0, y, b.z1 - (((i + fract((own.clock * b.speed) / stepB)) * stepB) % (b.z1 - b.z0))));
      // Overhead small ones go the other way, all night.
      for (let i = 0; i < 13; i++) {
        const x = 9 - fract(dream * 0.045 + i / 13) * 18;
        const size = 0.42 + 0.3 * chanceOf(i, 3);
        box(i, x, 3.79 + size * 0.4, 103.5 + (chanceOf(i, 5) - 0.5) * 0.3, [size * 1.2, size * 0.8, size], 0, chanceOf(i, 6) * 0.5, 0);
      }
      for (const [x, up, s] of [[4.7, 5.9, 1], [-4.7, 5.9, -1]] as const) {
        cogs.put(at.makeRotationY(Math.PI).setPosition(x, up, PRESS.z0 - 0.12).multiply(new THREE.Matrix4().makeRotationZ(dream * 0.7 * s)));
        cogsSmall.put(at.makeRotationY(Math.PI).setPosition(x + s * 1.42, up - 0.12, PRESS.z0 - 0.12).multiply(new THREE.Matrix4().makeRotationZ(-dream * 0.7 * s * (14 / 9) + 0.3)));
      }
    }
    if (near(40, 72)) {
      // A shelf that has been emptying itself for years: they sink slower than they should.
      for (let i = 0; i < 30; i++) {
        const t = fract(dream * 0.075 + i / 30 + chanceOf(i) * 0.02);
        const fall = 4.55 * (1 - t ** 1.35);
        const out = Math.sin(Math.min(1, t * 3.2) * Math.PI * 0.5);
        const size = 0.24 + 0.12 * chanceOf(i, 2);
        const grow = Math.min(1, t * 20, (1 - t) * 14);
        box(i, -(AISLE.half + 0.18 - out * (0.3 + 0.22 * chanceOf(i, 7))), fall + 0.1, 54.6 + (chanceOf(i, 1) - 0.5) * (0.7 + 1.5 * t) + Math.sin(t * 5 + 1) * 0.35, [size * 1.35 * grow, size * grow, size * 0.8 * grow], t * 5 * (chanceOf(i, 8) - 0.3), i * 2 + t * 4, t * 6 * (chanceOf(i, 9) - 0.5));
      }
    }
    if (near(130, 172)) {
      for (const { x, z } of COLD_TUBES) (own.light > 0.5 ? lit : unlit).at(x, 4.9, z);
      for (const s of [-1, 1]) for (const u of [-0.62, 0.62]) fans.at(s * 5.6 + u, 4.58, 157.5, clock * 7 * own.light + u);
    }
    for (const one of things) one.show();
  };
}

/** The boxes behind the counter: a pyramid with somebody in it, that gets up and goes. */
const HEAP = [6, 6, 6, 5, 5, 4, 4, 3, 2, 1].map((n, row) => {
  return Array.from({ length: n * n }, (_, i) => [i % n, Math.floor(i / n)] as const).filter(([x, z]) => x === 0 || z === 0 || x === n - 1 || z === n - 1 ).map(([x, z]) => ({ x: (x - (n - 1) / 2) * 0.49 + (chanceOf(x + z * 7, row) - 0.5) * 0.05, y: 0.25 + row * 0.49, z: (z - (n - 1) / 2) * 0.49 }));
}).flat();
function counter(kit: Kit): Shown {
  const boxes = [66, 67, 68, 69, 70, 71].map((seed) => kit.thing(carton(seed), HEAP.length));
  const goods = HEAP.map((_, i) => boxes[Math.floor(chanceOf(i, 9) * boxes.length) % boxes.length]!);
  const [pieces, him] = [kit.thing(counterPiece(), COUNTER.pieces), kit.thing(clerk())];
  const [at, spin, turn, place, scale] = [new THREE.Matrix4(), new THREE.Quaternion(), new THREE.Euler(), new THREE.Vector3(), new THREE.Vector3()];
  let gathers: { x: number; z: number; since: number } | null = null;
  return {
    show(scene) {
      const { w, eye, hero, dream } = scene;
      const staged = stagedNow(scene);
      for (const one of [...boxes, pieces, him]) one.clear();
      if (eye[2] > 146 && eye[2] < 200) {
        for (let i = 0; i < COUNTER.pieces; i++) {
          if (w.off.has(`counter ${i + 1}`)) continue;
          const a = ((i + 0.5) / COUNTER.pieces) * TAU;
          pieces.put(at.makeRotationY(a).setPosition(Math.sin(a) * COUNTER.r, 0, ROUND.z + Math.cos(a) * COUNTER.r));
        }
        if (!w.off.has("pile")) gathers = null;
        const t = gathers ? Math.max(0, w.time - gathers.since) : 0;
        if (!w.off.has("pile") || (gathers && t < 2.6)) {
          HEAP.forEach(({ x, y, z }, i) => {
            if (staged) {
              if (staged.box(i, { x, y, z: ROUND.z + z }, at)) goods[i]!.put(at);
              return;
            }
            const late = 0.35 * chanceOf(i, 1) + (5 - y) * 0.1;
            const k = gathers ? soft((t - late) / 1.35) : 0;
            const shiver = gathers ? 0.02 * Math.sin(t * 60 + i) * clamp(1 - k * 3) : 0;
            const [tx, ty, tz] = [(gathers?.x ?? 0) + (chanceOf(i, 2) - 0.5) * 1.6, 0.3 + chanceOf(i, 3) * 2.6, (gathers?.z ?? 0) + (chanceOf(i, 4) - 0.5) * 1.6];
            const size = 0.465 * (gathers ? clamp((2.6 - t) * 5) : 1);
            at.compose(place.set(mix(x, tx, k) + shiver, mix(y, ty, k) + Math.sin(k * Math.PI) * (1.6 + chanceOf(i, 5) * 1.8), mix(ROUND.z + z, tz, k)), spin.setFromEuler(turn.set(k * 7 * (chanceOf(i, 6) - 0.5), 0.1 * (chanceOf(i, 7) - 0.5) + k * 6, k * 5 * (chanceOf(i, 8) - 0.5))), scale.setScalar(size));
            goods[i]!.put(at);
          });
        }
        // He stands on the side from which one comes, and follows with his hood.
        const sink = staged?.clerk ?? (gathers ? soft(t / 0.9) : 0);
        if (sink < 1 && !(w.off.has("pile") && !gathers)) {
          const a = clamp(around(Math.atan2(hero.x, hero.z - ROUND.z) - Math.PI), -0.7, 0.7) + Math.PI;
          him.at(Math.sin(a) * 1.92, -sink * 2.1 + Math.sin(dream * 0.9) * 0.015, ROUND.z + Math.cos(a) * 1.92, a);
        }
      }
      for (const one of [...boxes, pieces, him]) one.show();
    },
    happen(event, w) {
      if (event.kind === "own" && event.what === "heap gathers") gathers = { x: event.x, z: event.z, since: w.time };
    },
  };
}

// ---------- Small lights, and what is under the shelves ----------

function sparks(kit: Kit): (scene: Scene, own: PharmacyOwn) => void {
  const { quick } = kit;
  const mint = hex("#aef0cf");
  return ({ w, clock, eye }, { under, press: stamp, mariam }) => {
    const { runner } = under;
    if (runner && w.part === 2) {
      const x = runner.side * (AISLE.half + 0.15);
      const shut = Math.sin(clock * 3.1) > 0.96;
      if (runner.slit === null) {
        // Two coals that run along in the dark, and what they kick up.
        if (!shut) for (const o of [-0.17, 0.17]) quick.box([x - runner.side * 0.1, 0.4 + Math.abs(Math.sin(clock * 17)) * 0.06, runner.z + o], [0.06, 0.12, 0.16], EMBER, 3.2);
        // Its shine on the wet floor runs along with it.
        for (let i = 0; i < 6; i++) quick.box([runner.side * (AISLE.half - 0.12 - i * 0.17), 0.012, runner.z + Math.sin(i * 2.3 + clock * 6) * 0.09], [0.1, 0.008, (0.95 - i * 0.13) * (0.9 + 0.1 * Math.sin(clock * 21 + i))], EMBER, 1.5 - i * 0.2);
        for (let i = 0; i < 5; i++) {
          const t = fract(clock * 2.6 + i / 5);
          quick.box([x - runner.side * 0.2, 0.06 + t * 0.3, runner.z - Math.sign(runner.to - runner.z || 1) * (0.3 + t * 0.9)], [0.05 * (1 - t), 0.05 * (1 - t), 0.05], hex("#9fc4b4"), 0, [t * 4, i, 0]);
        }
      } else {
        const k = clamp(runner.slit / 0.35);
        const beat = 1.6 + Math.sin(clock * 24) * 0.6;
        // Light from below the shelf, in lines, as through a door that is not quite shut.
        for (const [n, y] of [0.03, 0.2, 0.38, 0.56, 0.74, 0.86].entries()) quick.box([runner.side * (AISLE.half + 0.02), y, runner.to + Math.sin(clock * 9 + n * 2) * 0.05], [0.03, n === 0 || n === 5 ? 0.055 : 0.022, (n === 0 || n === 5 ? 2 : 1.7 - 0.12 * n) * k], EMBER, beat + 0.6);
        // They throw their stripes far out onto the floor, wider and wider.
        for (let n = -3; n <= 3; n++) {
          const [from, to] = [runner.side * (AISLE.half - 0.02), runner.side * (AISLE.half - 0.05 - 1.85 * k)];
          quick.beam([from, 0.014, runner.to + n * 0.27], [to, 0.014, runner.to + n * 0.36], 0.05, EMBER, beat * 0.8);
        }
      }
    }
    // Two lamps on the press: they burn while it is about to come down.
    if (eye[2] > 84 && eye[2] < 142) {
      const t = stamp === null ? 0 : stamp % PRESS.every;
      const warns = stamp !== null && t > PRESS.warns && t < PRESS.lifts;
      for (const x of [-PRESS.half - 0.3, PRESS.half + 0.3]) for (const z of [PRESS.z0 - 0.33, PRESS.z1 + 0.33]) {
        quick.box([x, 3.72, z], [0.34, 0.12, 0.2], hex("#16352c"));
        quick.box([x, 3.88, z], [0.22, 0.24, 0.16], warns ? EMBER : mint, warns ? (Math.floor(clock * 8) % 2 ? 3.2 : 1.2) : 0.35);
      }
    }
    // Round her drawer hangs breath, and one line of light.
    if (mariam !== null && eye[2] > 132 && eye[2] < 150) for (let i = 0; i < 7; i++) {
      const t = fract(clock * 0.22 + i / 7);
      quick.box([MARIAM.x - 0.3 - chanceOf(i) * 0.9, 0.25 + t * 0.9, MARIAM.z + (chanceOf(i, 1) - 0.5) * 0.7 + Math.sin(t * 5 + i) * 0.08], [0.035 * (1 - t), 0.035 * (1 - t), 0.035], hex("#e6f7f4"), 1.2, [t * 3, i, 0]);
    }
  };
}

const PALE: Rgb = hex("#cfe6d6");
const GOLD: Rgb = hex("#ffd08a");
const MINT: Rgb = hex("#c9f7e2");
const RED: Rgb = hex("#ff4a22");
export interface Room {
  ceiling: Ceiling;
  lights: Lights;
  uCold: { value: THREE.Vector4 };
}
export function createMoves(kit: Kit, { ceiling, lights, uCold }: Room): Shown & { draws: readonly string[] } {
  const queue = bands(kit);
  const [folk, count, moved, runs, desk, small, air] = [people(kit), board(kit), carried(kit), machinery(kit), counter(kit), sparks(kit), breathe(kit)];
  const [under, calls, long] = [below(kit), relays(kit), createLongMoves(kit)];
  const [leaf, ringer] = [kit.thing(door()), kit.thing(bell())];
  const at = new THREE.Matrix4();
  let [rung, rage, last] = [-9, 0, 0];
  const show = (scene: Scene): void => {
    const own = scene.w.own as PharmacyOwn;
    const { w, hero, eye } = scene;
    const dt = clamp(w.time - last);
    last = w.time;
    folk(scene, own);
    count(scene, own);
    queue.show(scene);
    moved(scene, own);
    runs(scene, own);
    desk.show(scene);
    small(scene, own);
    under(scene, own);
    // The door opens for him by itself.
    const ajar = soft((hero.z + 3.4) / 2.2);
    const rings = w.time - rung;
    leaf.clear();
    ringer.clear();
    if (eye[2] < 30) {
      leaf.at(-0.83, 0, 0.18, -ajar * 1.72);
      ringer.put(at.makeRotationZ(rings < 0 || rings > 6 ? 0 : Math.sin(rings * 21) * 0.75 * Math.exp(-rings * 1.3)).setPosition(-0.35, 2.36, 0.5));
    }
    leaf.show();
    ringer.show();
    const boss = w.foes.find(({ who }) => who === "wrongname");
    // What comes out of the parcels is cold; the red goes down with the counter, and little of it comes back.
    const least = boss?.own.form === 1 ? 0 : 0.35;
    const wants = boss ? (least + (least ? 0.65 : 0.3) * (1 - clamp(boss.health / barOf(boss).health))) * (own.caves !== null && least ? 0.4 : 1) : 0;
    rage += (wants - rage) * (1 - Math.exp(-dt * 0.9));
    const staged = stagedNow(scene);
    const red = staged?.rage ?? rage;
    ceiling.rage(red);
    const inMiddle = Math.abs(eye[0]) < 9.4;
    const inCold = inMiddle && eye[2] > 137 && eye[2] < 166;
    // Down in the shaft and the passage the air is that of the cellar, although the hall lies over them.
    const down = eye[2] > 176 ? eye[2] + 18 * soft((-eye[1] - 0.2) / 1.6) : eye[2];
    const inCellar = eye[2] > CELLAR.z0 - 2 && eye[1] < 2;
    const left = inCold ? own.light : inCellar ? own.cellar : 1;
    // At his second visit the hall lies in its night light.
    const night = isNight(w) ? 0.32 : 1;
    air(eye[0], down, inMiddle && eye[2] > 9 && eye[2] < 44 ? mix(0.35, 1, night) : left, red);
    if (staged) uCold.value.set(165.4, 199, staged.shine, 0);
    else if (inCellar) uCold.value.set(CELLAR.z0, CELLAR.z1, own.cellar, 0);
    else uCold.value.set(137.4, 165.4, own.light, 0);
    const list: Spark[] = [{ x: hero.x, z: hero.z, radius: 3, power: inCold || inCellar ? mix(0.34, 0.55, left) : 0.3, color: GOLD }];
    calls(scene, own, list);
    long.show(scene, list);
    // The first form smoulders; round the second there is only the light of its bottle.
    if (boss && least) list.push({ x: boss.x, z: boss.z, radius: 6, power: 0.7 * rage + 0.15 * Math.sin(scene.clock * 3), color: RED });
    else if (boss) list.push({ x: boss.x, z: boss.z, radius: 4.2, power: 0.9 + 0.12 * Math.sin(scene.clock * 4), color: AMBER });
    if (own.caves !== null && own.shutter === null) list.push({ x: 0, z: ROUND.z, radius: 5.5, power: 0.9 * clamp(own.caves - 1.4), color: GOLD });
    const { runner } = own.under;
    if (runner) list.push(runner.slit === null ? { x: runner.side * 3, z: runner.z, radius: 1.5, power: 0.75, color: RED } : { x: runner.side * 2.7, z: runner.to, radius: 2.8, power: 1, color: RED });
    // Those who are called stand in a light of their own, that flashes with the number.
    if (own.board.t !== null && own.board.his === null) list.push({ x: 0.2, z: 40.4, radius: 6, power: 0.5 + (own.board.t > BOARD.counts && Math.floor((own.board.t - BOARD.counts) * 5) % 2 === 0 ? 0.7 : 0), color: MINT });
    // A pool before every drawer that opens: red, and amber as soon as its knob can be shot.
    for (const { drawer, knob: amber, shut, t } of own.wall.open) {
      if (shut) continue;
      const { x, z, turn } = scene.mover(drawerNames[drawer]!);
      const far = DRAWER.hd + 1.3;
      list.push({ x: x - Math.sin(turn) * far, z: z - Math.cos(turn) * far, radius: 3.4, power: clamp(t * 3) * 2.4 * (0.85 + 0.15 * Math.sin(scene.clock * 14)), color: amber === null ? RED : AMBER });
    }
    lights.show(list, [mix(0.05, 1, own.light), mix(0.05, 1, own.cellar), night]);
  };
  return {
    show, looks: watchThis, draws: ["knob", "relay", ...AMBERS],
    happen(event, w) {
      if (event.kind === "own" && event.what === "bell") rung = w.time;
      desk.happen?.(event, w);
      queue.happen?.(event, w);
      return long.happen(event, w) || sounds(kit, event);
    },
  };
}

// ---------- Sounds ----------

function sounds(kit: Kit, event: Happening): boolean {
  if (event.kind !== "own") return false;
  const { what, x, y, z } = event;
  const here = { x, y, z };
  const loud = event.loud ?? 1;
  const play = (name: string, much = 1, pace = 1): void => kit.sound(name, here, much * loud, pace);
  const pale: Rgb = hex("#dcebdf");
  switch (what) {
    case "bell": play("clock-bell", 0.55, 1.6); return true;
    case "shelf slides": play("boss-creak", 0.8, 0.75); play("boss-hand", 0.4, 0.6); return true;
    case "shelf stands": play("stone", 0.8, 0.6); kit.shake(0.12); return true;
    case "shelf rattles": play("teeth-chatter", 0.7, 0.6); return true;
    case "shelf slams": play("pursuer-slam", 0.9, 0.85); kit.shake(0.3); kit.burst([x, 0.3, z], 10, pale, 2.6, 0.07); return true;
    case "rack turns": play("boss-creak", 0.5, 1.2); return true;
    case "board counts": play("clock-tick", 0.8, 1.3); return true;
    case "now serving": play("twelve", 0.45, 1.5); play("phone-ring", 0.4, 1.4); return true;
    case "heads turn": play("boss-snap", 0.9, 0.7); play("sight-in", 0.7, 0.6); return true;
    case "belts snap": play("slash", 0.8, 1.5); play("reload", 0.8, 1.3); return true;
    case "his number": play("twelve", 0.5, 1.3); play("boss-snap", 0.9, 0.6); play("sight-in", 0.8, 0.5); return true;
    case "board calls": play("phone-ring", 0.35, 1.7); play("clock-tick", 0.8, 0.9); return true;
    case "relay shuts": play("reload", 0.6, 1.2); return true;
    case "board shorts": play("boss-snap", 0.8, 1.5); play("fizzle", 0.9, 1.3); kit.shake(0.2); kit.burst([x, y, z - 0.2], 20, hex("#a8ffd2"), 4, 0.05); kit.burst([x, y, z - 0.2], 10, AMBER, 3, 0.06); return true;
    case "press is done": play("twelve", 0.4, 1.5); play("clock-bell", 0.5, 1.2); return true;
    case "it rings": play("phone-ring", 1, 1); return true;
    case "goes under": play("slash", 0.7, 0.7); kit.burst([x, 0.2, z], 8, pale, 2, 0.05); return true;
    case "runs under": play("teeth-chatter", 0.5, 1.4); return true;
    case "slit glows": play("sight-out", 0.8, 1.3); play("windup", 0.6, 1.4); return true;
    case "comes out": play("slash", 1, 0.8); kit.burst([x, 0.3, z], 14, pale, 3.4, 0.07); kit.shake(0.15); return true;
    case "dives": play("dodge", 0.7, 0.8); return true;
    case "drawer rattles": play("teeth-chatter", 0.8, 0.8); return true;
    case "drawer shoots": play("boss-snap", 1, 0.8); kit.burst([x, y + 0.4, z], 10, pale, 3, 0.08); return true;
    case "drawer opens": play("boss-creak", 0.8, 1.1); return true;
    case "drawer shuts": play("stone", 0.7, 1.1); return true;
    case "drawer slams": play("pursuer-slam", 0.8, 1.3); kit.shake(0.2); return true;
    case "drawer waits": play("weak", 0.6, 0.8); return true;
    case "drawer strikes him": play("boss-hand", 1, 0.8); kit.shake(0.6); kit.burst([x, 1.6, z], 26, pale, 5, 0.12); return true;
    case "crawls out": play("boss-slump", 0.6, 1.4); return true;
    case "box lands": play("boss-slump", 0.55, 1.2); kit.burst([x, y + 0.1, z], 5, hex("#6f8d80"), 1.8, 0.05); return true;
    case "box sinks": play("empty", 0.5, 0.6); return true;
    case "press warns": play("reload", 0.9, 0.6); return true;
    case "press lands": play("boss-land", 0.9, 0.9); kit.shake(0.45); for (const s of [-1, 1]) kit.burst([x, 0.1, z + s * 1.6], 9, hex("#9fc4b4"), 3.4, 0.06); return true;
    case "press lifts": play("boss-rise", 0.45, 1.3); return true;
    case "press flattens": play("boss-hand", 1, 0.7); kit.burst([x, 0.4, z], 22, pale, 4, 0.09); return true;
    case "her drawer opens": play("boss-creak", 0.6, 1.5); play("clock-bell", 0.35, 1.5); return true;
    case "light flickers": play("sight-out", 0.5, 1.6); return true;
    case "light fails": play("fizzle", 0.9, 0.7); return true;
    case "light returns": play("sight-in", 0.5, 1.4); return true;
    case "ring turns": play("boss-whirl", 0.7, 0.55); play("boss-creak", 0.9, 0.55); kit.shake(0.2); return true;
    case "ring stands": play("stone", 1, 0.5); kit.shake(0.35); return true;
    case "heap gathers": play("boss-rise", 1, 0.7); play("boss-whirl", 0.8, 0.7); kit.shake(0.5); return true;
    case "counter breaks": play("boss-hand", 0.9, 0.9); kit.shake(0.35); kit.burst([x, y, z], 24, hex("#93cfb5"), 4.4, 0.11); kit.burst([x, y, z], 8, AMBER, 3, 0.04); return true;
    case "counter sinks": play("boss-creak", 1, 0.45); play("boss-whirl", 0.6, 0.45); kit.shake(0.5); return true;
    case "floor gives way": {
      play("boss-land", 1, 0.55); play("boss-slump", 1, 0.6); play("collapse-burst", 0.7, 0.6); kit.shake(1.2);
      for (let i = 0; i < 6; i++) kit.burst([Math.sin(i) * 2.6, 0.2, z + Math.cos(i) * 2.6], 14, i % 2 ? pale : hex("#6f8d80"), 4.6, 0.12);
      return true;
    }
    case "shutter falls": play("boss-creak", 1, 1.5); return true;
    case "shutter shuts": play("pursuer-slam", 1.1, 0.7); kit.shake(0.5); kit.burst([x, y, z + 0.3], 18, hex("#d8eef2"), 3.6, 0.07); return true;
    default: return false;
  }
}
