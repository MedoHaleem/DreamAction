import * as THREE from "three";
import { BOARDS, CHAINS, CLOCKS, COVER, DEG, DIAL, HANDS, HOUSE, MASTERS, PENDULUM, PERCHES, TREADS, TURN, Y } from "../../../src/levels/places/stairwell-plan";
import { FOES } from "../../../src/levels/foes";
import { ESCAPE, HOLD, LEAPS, type Tower } from "../../../src/levels/places/stairwell-rules";
import type { Happening, Pose } from "../../../src/levels/world";
import { hex, PaintMesh, random } from "../../../src/ui/campaign/town/mesh";
import { outOfPose } from "../greybox-shapes";
import { type Mood, setMood } from "../mood";
import type { Kit, Place, Scene, Thing } from "../things";
import { dialGlass, halos, river, type Smoke, smoke } from "./stairwell-glass";
import { type Hold, staging } from "./stairwell-hold";
import { FACE } from "./stairwell-hours";
import { type Lights, P, type Site, siteOf } from "./stairwell-kit";
import { LAMPS, RIVER } from "./stairwell-outside";
import { ANCHORS, atticDoor, caseLeaf, fightWheel, grille, HEART, LID, lid, littleLeaf, MASTER, rideWheel, TALLY } from "./stairwell-rooms";
import { beyond, whereIs } from "./stairwell-beyond";
import { board, drawbridge, tread } from "./stairwell-ways";
import { bars, clockBird, clockHand, clockHeart, hand, hanger, idleWheel, patchEdge, patchFill, pendulum, pivot, spring } from "./stairwell-works";

/** Everything in the clock tower that moves, comes or goes. */

const [EMBER, GOLD, IRON] = [hex("#ff4a22"), hex("#ffd75e"), hex("#cfd8f0")];
const clamp = (v: number, low: number, high: number): number => Math.max(low, Math.min(high, v));
const smooth = (a: number, b: number, v: number): number => {
  const k = clamp((v - a) / (b - a), 0, 1);
  return k * k * (3 - 2 * k);
};
/** Beats gone by, as the works know them: each jerks past its mark a little and settles. */
const ticked = (t: number): number => {
  const part = t - Math.floor(t);
  return Math.floor(t) + smooth(0, 0.16, part) * 1.12 - smooth(0.16, 0.34, part) * 0.12;
};
/** Goes once around while a chain or a door swings itself out. */
const settling = (t: number, fast: number, soft: number): number => Math.exp(-t * soft) * Math.cos(t * fast);

/** Wheels that turn for nobody: where, how big, which way they go, and whether they stand against the wall. */
const IDLE: readonly { r: number; deg: number; y: number; size: number; beat: number; upright?: boolean }[] = [
  // Under the broken stair and beside it.
  { r: 12.9, deg: -150, y: -5, size: 2, beat: 18 }, { r: 12.6, deg: -135.6, y: -5.2, size: 1.25, beat: -28.8 }, { r: 12.3, deg: -164.6, y: -5.25, size: 1.3, beat: -27.7 },
  // High on the wall across from the attic.
  { r: 14.85, deg: -214, y: 6.2, size: 2.1, beat: 12, upright: true }, { r: 14.8, deg: -202.6, y: 7.7, size: 1.15, beat: -21.9, upright: true }, { r: 14.8, deg: -224.4, y: 4.3, size: 1.2, beat: -21, upright: true },
  { r: 14.85, deg: -286, y: 7.6, size: 1.7, beat: -14, upright: true }, { r: 14.8, deg: -277.2, y: 6.2, size: 0.95, beat: 25, upright: true },
  // Below the works and in the room of the dial.
  { r: 14, deg: -92, y: -14.2, size: 1.7, beat: 15 }, { r: 13.6, deg: -196, y: -14.4, size: 2.1, beat: -15 }, { r: 13.9, deg: -210, y: -14.6, size: 1.35, beat: 23.3 },
  { r: 15.8, deg: -252, y: -17.4, size: 2.3, beat: 10, upright: true }, { r: 15.75, deg: -264.5, y: -15.9, size: 1.3, beat: -17.7, upright: true }, { r: 15.8, deg: -174, y: -16.3, size: 1.9, beat: -12, upright: true },
];

/** Purple smoke creeps through the windows and winds around the ways, where nobody has to see through it. */
const SMOKE: readonly Smoke[] = [
  { points: [P(14.6, -30, 3.2), P(12.4, -27, 5), P(9.5, -36, 6.2), P(6.4, -52, 6.4), P(5, -74, 6.9)], wide: 1, curl: 1.4, face: -60 },
  { points: [P(14.7, -107, 1.6), P(13.5, -120, 2.6), P(12.8, -140, 3.4), P(12.2, -158, 3.5)], wide: 0.95, curl: -1.5, face: -145 },
  { points: [P(14.6, -183, 0.6), P(13.2, -196, 2.4), P(12.9, -212, 2.7), P(12.4, -226, 3.8)], wide: 1.1, curl: 1.5, face: -215 },
  { points: [P(14.6, -268, 3.6), P(12, -262, 3.2), P(9, -250, 2.2), P(6.6, -232, 1.7), P(5.6, -205, 2.4)], wide: 1.25, curl: -1.5, face: -235 },
  { points: [P(14.6, -304, 4.2), P(12.4, -314, 5), P(12, -322, 5.6), P(11.4, -328, 6.4)], wide: 0.9, curl: 1.4, face: -330 },
  { points: [P(14.7, -250, -0.2), P(14.2, -258, 0.7), P(12.6, -264, 1.5), P(10.8, -266, 3.2)], wide: 0.95, curl: 1.5, face: -200 },
  { points: [P(8.6, -84, -4.6), P(7.4, -110, -5.6), P(7.6, -136, -6), P(6.4, -160, -6.6)], wide: 1, curl: -1.5, face: -140 },
  { points: [P(5.9, -318, -8.6), P(5.4, -290, -9.4), P(4.6, -258, -8.2), P(4.2, -220, -7.4)], wide: 0.9, curl: 1.4, face: -260 },
  { points: [P(14.6, -223, -8.7), P(13.6, -206, -7.6), P(13.7, -190, -7.4), P(13.4, -176, -6.9)], wide: 1, curl: -1.4, face: -190 },
  { points: [P(14.7, -104, -8.2), P(13.8, -118, -7), P(13.6, -132, -7.3), P(13.4, -146, -7.2)], wide: 0.95, curl: 1.5, face: -130 },
  { points: [P(4.6, -40, -15), P(5.6, -80, -15.6), P(6.6, -130, -15), P(8.4, -165, -15.9)], wide: 1.1, curl: -1.5, face: -130 },
  { points: [P(15, -300, -17.6), P(13.6, -286, -17.2), P(13.4, -270, -17.4), P(13, -254, -17.6)], wide: 0.75, curl: 1.3, face: -270 },
  { points: [P(15.2, -149, -16.8), P(14, -160, -16.4), P(14, -176, -17.6), P(13.6, -190, -17.4)], wide: 1, curl: -1.4, face: -175 },
];

export function moves(kit: Kit, lights: Lights["halos"], mood: Mood, deep: Pick<Mood, "air" | "below" | "above" | "moon">): ReturnType<NonNullable<Place["create"]>> {
  const { quick, view } = kit;
  let seed = 100;
  const thing = (build: (site: Site) => void, most = 1): Thing => {
    const site = siteOf(seed++);
    build(site);
    return kit.thing(site.mesh, most);
  };
  const of = (mesh: PaintMesh, most = 1): Thing => kit.thing(mesh, most);

  const glass = dialGlass(view, DIAL.r + 0.04);
  river(view, RIVER.line, RIVER.wide, LAMPS);
  const fumes = smoke(view, SMOKE);
  const shines = halos(view, lights);

  const far = beyond({ kit, thing });
  let sunk = "";
  /** The further down he is, the more of the light is that of the dial. */
  function light(eye: Scene["eye"], dt: number, held?: Hold["mood"]): void {
    const k = Math.round(smooth(-8.5, -18.5, eye[1]) * 64) / 64;
    const between = (a: string, b: string): string => `#${new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString()}`;
    const own: Mood = { ...mood, air: between(mood.air, deep.air), below: between(mood.below, deep.below), above: between(mood.above, deep.above), moon: between(mood.moon, deep.moon) };
    const there = far.mood(own, eye, dt);
    const key = held ? "" : `${k} ${there.key}`;
    if (!held && key === sunk) return;
    sunk = key;
    setMood(view, held ? held(own) : there.mood);
  }

  // ---------- What a mover carries ----------

  const carried: readonly (readonly [string, Thing])[] = [
    ["attic-door", thing(({ mesh }) => atticDoor(mesh))], ["grille", thing(({ mesh }) => grille(mesh))],
    ["case-outer", thing(({ mesh }) => caseLeaf(mesh, -1))], ["case-inner", thing(({ mesh }) => caseLeaf(mesh, 1))],
    ["hatch", of(bars(TURN.hatch))], ["grate", of(bars(TURN.grate))], ["drawbridge", thing(drawbridge)],
    ["wheel-a", thing((site) => rideWheel(site, "a"))], ["wheel-b", thing((site) => rideWheel(site, "b"))], ["wheel-c", thing((site) => fightWheel(site, COVER))],
    ...Array.from({ length: BOARDS.count }, (_, i) => [`board-${i}`, thing((site) => board(site, i))] as const),
  ];
  const treads = Array.from({ length: TREADS }, (_, i) => thing((site) => tread(site, i)));
  const [scythe, calmScythe] = [of(pendulum(true)), of(pendulum(false))];
  const hands = (["minute", "hour"] as const).map((name) => ({ name, calm: of(hand(name, false)), hot: of(hand(name, true)) }));
  const hub = of(pivot());
  const chains = CHAINS.map((spot, i) => {
    const long = ANCHORS[i]! - spot.y - 0.1;
    return { whole: of(hanger(long)), long, rest: of(hanger(long - 2.4)), end: of(hanger(1.9)), cut: null as number | null };
  });
  const wheel = of(idleWheel(), IDLE.length);

  // ---------- The clocks ----------

  const lids = thing(({ mesh }) => lid(mesh), CLOCKS.length);
  const [longs, shorts] = [of(clockHand(0.1), CLOCKS.length + 4), of(clockHand(0.17), CLOCKS.length + 4)];
  const leaves = thing(({ mesh }) => littleLeaf(mesh), 24);
  const birds = [of(clockBird(false), CLOCKS.length), of(clockBird(true), CLOCKS.length)] as const;
  const springs = of(spring(), CLOCKS.length);
  const hearts = [of(clockHeart(HEART.r0, HEART.r1, true), MASTERS.length), of(clockHeart(HEART.r0, HEART.r1, false), MASTERS.length)] as const;
  const rows = [0, 1, 2, 3].map((row) => {
    const { hw, hd } = CLOCKS[row]!.patch;
    return { edge: of(patchEdge(hw, hd), CLOCKS.length / 4), fill: of(patchFill(hw, hd), CLOCKS.length / 4) };
  });
  const ajar = CLOCKS.map(() => 0);
  const dead = CLOCKS.map(() => null as number | null);

  const all: readonly Thing[] = [...carried.map(([, one]) => one), ...treads, scythe, calmScythe, ...hands.flatMap(({ calm, hot }) => [calm, hot]), hub, ...chains.flatMap(({ whole, rest, end }) => [whole, rest, end]), wheel, lids, longs, shorts, leaves, ...birds, springs, ...hearts, ...rows.flatMap(({ edge, fill }) => [edge, fill]), ...far.things];

  const [m, n, o] = [new THREE.Matrix4(), new THREE.Matrix4(), new THREE.Matrix4()];
  const put = (one: Thing, pose: Pose): void => one.put(outOfPose(pose, m));
  /** A clock hand on a face: `turn` runs as clocks do, `out` in front of the face. */
  const point = (one: Thing, front: THREE.Matrix4, turn: number, long: number, out: number): void => one.put(o.copy(front).multiply(n.makeRotationZ(-turn)).multiply(n.makeScale(long, long, 1)).multiply(n.makeTranslation(0, 0, out)));
  const onWall = (r: number, deg: number, y: number, out: THREE.Matrix4): THREE.Matrix4 => out.makeRotationY((deg + 180) * DEG).setPosition(...P(r, deg, y));
  const [front, turned] = [new THREE.Matrix4(), new THREE.Matrix4()];
  const TAU = Math.PI * 2;
  /** Almost twelve. */
  const HOUR = (11.95 / 12) * TAU;
  const [from, to, eye, up] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(0, 1, 0)];

  function gallery({ w, dt, hero }: Scene, tower: Tower): void {
    if (w.part > 4 && (hero.y < Y.gears - 1 || whereIs(hero.x, hero.y, hero.z) !== null)) return;
    const minute = tower.round * TAU;
    for (const [i, clock] of CLOCKS.entries()) {
      const state = tower.clocks[i]!;
      const thrown = tower.struck !== null && tower.birds.includes(i);
      const open = state.bolt !== null || state.zone !== null || (thrown && tower.struck! < 0.95);
      ajar[i] = clamp(ajar[i]! + (open || state.silent ? dt / 0.14 : -dt / 0.3), 0, 1);
      if (state.silent) dead[i] = (dead[i] ?? 0) + dt;
      else dead[i] = null;
      if (clock.leads) {
        // It beats with the tower, and harder the nearer it is to its end.
        const { heart } = state;
        const beats = heart ? 1 + (0.04 + 0.05 * (1 - Math.min(1, heart.health! / 24))) * Math.exp(-(tower.t % 1) * 5) : 1;
        hearts[state.silent ? 1 : 0].put(onWall(14.98 - HEART.out, clock.deg, clock.y, m).multiply(n.makeScale(beats, beats, 1)));
      }
      onWall(14.675, clock.deg, clock.y, front);
      // The lid turns on its left side; one that was shot hangs by it, askew.
      const swing = state.silent ? 1.9 + 0.5 * settling(dead[i]!, 9, 2.2) : ajar[i]! * 2.05;
      const tilt = state.silent ? -0.5 * (1 - settling(dead[i]!, 7, 2.6)) : 0;
      front.multiply(n.makeTranslation(-LID, 0, 0)).multiply(n.makeRotationY(-swing)).multiply(n.makeRotationZ(tilt)).multiply(n.makeTranslation(LID, 0, 0));
      lids.put(front);
      point(longs, front, state.silent ? Math.PI * 0.94 : minute, 0.2, 0.03);
      point(shorts, front, state.silent ? Math.PI * 1.05 : HOUR - (1 - tower.round) * 0.2, 0.135, 0.025);
      const heading = clock.heading;
      const base = from.set(...P(14.66, clock.deg, clock.y));
      if (state.bolt) {
        const out = smooth(0, 0.16, state.bolt.t) * (0.44 + 0.03 * Math.sin(state.bolt.t * 21 + i));
        to.set(base.x + Math.sin(heading) * out, base.y, base.z + Math.cos(heading) * out);
        birds[0].put(m.makeRotationY(heading).setPosition(to));
        springs.put(m.makeRotationY(heading).multiply(n.makeScale(1, 1, Math.max(0.05, out - 0.1))).setPosition(base));
      } else if (thrown) {
        const t = tower.struck!;
        const far = t < 0.1 ? smooth(0, 0.1, t) : t < 0.32 ? 1 : 1 - smooth(0.32, 0.9, t);
        const { patch } = clock;
        to.set(patch.x, patch.y + 0.25, patch.z).lerp(base, 1 - far);
        if (far < 0.02) continue;
        eye.copy(to).multiplyScalar(2).sub(base);
        m.lookAt(eye, to, up).setPosition(to);
        birds[1].put(m);
        const long = to.distanceTo(base);
        springs.put(o.copy(m).multiply(n.makeScale(0.95, 0.95, Math.max(0.05, long))).setPosition(base));
      }
      const { zone } = state;
      if (!zone) continue;
      const { edge, fill } = rows[clock.row]!;
      const near = clamp(zone.t / zone.warn, 0.04, 1);
      const { hw, hd } = CLOCKS[clock.row]!.patch;
      const [wide, deep] = [clock.patch.hw / hw, clock.patch.hd / hd];
      edge.put(m.makeRotationY(clock.patch.turn).scale(eye.set(wide, 1, deep)).setPosition(clock.patch.x, clock.patch.y + 0.045, clock.patch.z));
      fill.put(m.makeRotationY(clock.patch.turn).scale(eye.set(near * wide, 1, near * deep)).setPosition(clock.patch.x, clock.patch.y + 0.035, clock.patch.z));
    }
    onWall(MASTER.r - 0.26, MASTER.deg, MASTER.y, front);
    point(longs, front, minute, 0.5, 0.02);
    point(shorts, front, HOUR, 0.34, 0.01);
    // Around it, gold for each of the twelve that is silent.
    const done = MASTERS.filter((i) => tower.clocks[i]!.silent).length;
    for (let i = 0; i < MASTERS.length; i++) {
      const turn = ((i + 0.5) / MASTERS.length) * TAU;
      from.set(Math.sin(turn) * 0.78, Math.cos(turn) * 0.78, 0.04).applyMatrix4(front);
      quick.box([from.x, from.y, from.z], [0.09, 0.09, 0.05], i < done ? GOLD : hex("#2a2230"), i < done ? 1.7 : 0, [0, MASTER.deg * DEG, 0]);
    }
  }
  function twelveDoors({ w }: Scene, tower: Tower): void {
    if (w.part > 1) return;
    onWall(HOUSE.r - 0.02, HOUSE.deg, HOUSE.y, front);
    point(longs, front, (ticked(tower.t) / 60) * TAU - 0.35, 1.08, 0.1);
    point(shorts, front, HOUR, 0.72, 0.09);
    const wide = tower.doors.open * 2.1;
    for (let hour = 0; hour < 12; hour++) {
      const turn = ((hour + 1) * TAU) / 12;
      const [x, y] = [Math.sin(turn) * HOUSE.doors, Math.cos(turn) * HOUSE.doors];
      for (const side of [-1, 1]) {
        turned.copy(front).multiply(n.makeTranslation(x + side * 0.225, y, 0.075));
        if (side > 0) turned.multiply(n.makeRotationZ(Math.PI));
        leaves.put(turned.multiply(n.makeRotationY(-wide)));
      }
    }
  }

  /** The great face over the dial goes on to midnight as the Toll grows weaker, and reaches it with the end. */
  let minutes = -10;
  let told = 0;
  function moonface({ w }: Scene): void {
    const since = Math.max(0, w.time - told);
    told = w.time;
    if (w.part < 3) return;
    const bell = w.foes.find(({ who }) => who === "bell");
    const wish = w.won !== null ? 0 : bell ? -1 - 5 * clamp(bell.health / FOES.bell.tune.health, 0, 1) : w.beats.hands!.done !== null ? -6 : w.beats.hands!.begun !== null ? -8 : -10;
    // Only a new try turns them back.
    minutes = bell || w.beats.hands!.done === null ? Math.min(wish, minutes + since * 1.4) : Math.max(minutes, Math.min(wish, minutes + since * 1.4));
    onWall(FACE.r, FACE.deg, FACE.y, front);
    // Seen from behind they go the other way round.
    point(longs, front, (-minutes / 60) * TAU, 1.95, 0.3);
    point(shorts, front, (-minutes / 720) * TAU, 1.2, 0.27);
  }

  function chainsOf({ w, clock, dt }: Scene, tower: Tower, inner: Pose): void {
    if (w.part < 1) return;
    const sunk = Y.hanging - inner.y;
    for (const [i, one] of chains.entries()) {
      const state = tower.chains[i]!;
      const { x, z } = CHAINS[i]!;
      const y = ANCHORS[i]! - 0.3;
      if (!state.cut) {
        one.cut = null;
        const drawn = (one.long + sunk - 0.3) / one.long;
        // The first one is as good as through, whether its cuckoo is still there or not.
        const held = state.foe !== null && (state.foe >= 0 || state.sure);
        // At every blow its links leap, and shiver for a moment.
        const jerk = held && state.hacks > 0 ? Math.max(0, 1 - (tower.t % 1) / 0.45) ** 2 : 0;
        const [aside, along] = [jerk * 0.07 * Math.sin(tower.t * 70), jerk * 0.05 * Math.cos(tower.t * 55)];
        one.whole.put(m.makeRotationZ(jerk * 0.012 * Math.sin(tower.t * 60)).multiply(n.makeScale(1, drawn, 1)).setPosition(x + aside, y + jerk * 0.06, z + along));
        if (held) hacked(i, state.hacks, sunk, clock, aside, along);
        continue;
      }
      one.cut = (one.cut ?? 0) + dt;
      const swing = 0.16 * settling(one.cut, 2.1, 0.25);
      one.rest.put(m.makeRotationX(swing).multiply(n.makeRotationZ(swing * 0.7)).setPosition(x, y, z));
      if (one.cut < 1.6) one.end.put(m.makeRotationX(one.cut * 2.4).multiply(n.makeRotationZ(one.cut * 1.3)).setPosition(x * (1 - one.cut * 0.12), Y.hanging + 2 - 9 * one.cut ** 2, z * (1 - one.cut * 0.12)));
    }
  }

  /** Where a chain is being hacked through, it glows further with every blow, and five marks around its foot count them. */
  function hacked(i: number, hacks: number, sunk: number, clock: number, aside: number, along: number): void {
    const { x, z } = CHAINS[i]!;
    const mid = PERCHES[i]!.y - 0.15 - sunk * 0.5;
    const flicker = Math.sin(clock * 24) * 0.25;
    for (let k = -hacks; k <= hacks; k++) {
      const near = 1 - Math.abs(k) / (hacks + 1);
      quick.box([x + aside, mid + k * 0.17, z + along], [0.1 + near * hacks * 0.022, 0.13, 0.1 + near * hacks * 0.022], EMBER, near * (0.5 + hacks * 0.42) + flicker * near, [0, (k % 2) * 0.8 + 0.4, 0]);
    }
    const y = Y.hanging - sunk + 0.07;
    for (let k = 0; k < 5; k++) {
      const from = (k / 5) * TAU + 0.12;
      quick.hoop([x, y, z], 0.62, k < hacks ? 0.16 : 0.05, EMBER, k < hacks ? 1.7 + flicker : 0.5, 4, from, from + TAU / 5 - 0.24);
    }
  }

  /** A lamp for each beat, over the hatch that goes down with them. */
  function tally({ w }: Scene, tower: Tower): void {
    const { begun, done } = w.beats.chains!;
    if (w.part < 8 || begun === null || tower.gates.hatch >= 1) return;
    const lit = done !== null ? HOLD.seconds : Math.floor(w.time - begun);
    for (let i = 0; i < HOLD.seconds; i++) {
      const [x, y, z] = P(TALLY.r0 + ((TALLY.r1 - TALLY.r0) * (i + 0.5)) / HOLD.seconds, TALLY.deg, TALLY.y);
      quick.box([x, y, z], [0.36, 0.13, 0.09], i < lit ? GOLD : hex("#2a2230"), i < lit ? 1.7 : 0, [0, TALLY.deg * DEG, 0]);
    }
  }

  /** The big hand is about to go on by a tick: the field that it will cross fills up from the hand, and where it will stop is a line. */
  function goesOn(turn: number, tick: number, clock: number): void {
    const [full, wide] = [Math.min(1, tick / ESCAPE.warn), ESCAPE.turns * DEG];
    if (tick >= ESCAPE.warn) return;
    const [y, long] = [Y.dial + 0.06, HANDS.minute.long];
    const beats = 0.75 + 0.35 * Math.sin(clock * 16);
    for (let i = 0; i < 9; i++) {
      const r = 2 + (i * (long - 2)) / 8;
      quick.hoop([0, y, 0], r, 0.05, EMBER, 0.55, 6, turn, turn + wide);
      quick.hoop([0, y + 0.01, 0], r - 0.32, 0.34, EMBER, beats * (0.5 + 0.9 * full), 6, turn, turn + wide * full);
    }
    const [end, middle] = [turn + wide, long / 2 + 0.6];
    quick.box([Math.sin(end) * middle, y + 0.02, Math.cos(end) * middle], [0.12, 0.03, long - 1.2], EMBER, 1.5, [0, end, 0]);
  }

  /** Gold: here he can leap now. */
  function leaps({ w, clock, hero }: Scene, tower: Tower): void {
    for (const one of LEAPS) {
      if (Math.hypot(one.from.x - hero.x, one.from.z - hero.z) > 9 || Math.abs(one.from.y - hero.y) > 2) continue;
      if ("id" in one && one.id !== undefined ? w.off.has(one.id) : Math.abs(tower.swing - 12) < 2.4) continue;
      const [a, b] = [one.from, one.to];
      const heading = Math.atan2(b.x - a.x, b.z - a.z);
      const high = 0.9;
      for (let i = 0; i < 7; i++) {
        const k = (i + ((clock * 1.6) % 1)) / 7;
        quick.box([a.x + (b.x - a.x) * k, a.y + 0.25 + Math.sin(k * Math.PI) * high, a.z + (b.z - a.z) * k], [0.09, 0.05, 0.34], GOLD, 1.5 * Math.sin(k * Math.PI) + 0.5, [-Math.cos(k * Math.PI) * 0.7, heading, 0]);
      }
      quick.hoop([b.x, b.y + 0.04, b.z], 0.55, 0.07, GOLD, 1.5, 16);
    }
  }

  // Dust in the light of the windows, and sparks that rise from the dial.
  const next = random(7);
  const motes = Array.from({ length: 34 }, () => ({ r: 1 + next() * 13, deg: next() * 360, y: next(), fast: 0.4 + next() * 0.9, hot: next() < 0.6 }));
  function air({ eye: [, ey] }: Scene, dream: number): void {
    for (const [i, { r, deg, y, fast, hot }] of motes.entries()) {
      const high = hot ? Y.dial + ((y * 14 + dream * fast) % 14) : ey - 4 + ((y * 9 + dream * fast * 0.2) % 9);
      if (hot && ey > -4) continue;
      const [x, , z] = P(r + Math.sin(dream * 0.7 + i) * 0.5, deg + dream * fast * 3, 0);
      const small = hot ? 0.035 * (1 - (high - Y.dial) / 15) : 0.018;
      quick.box([x, high, z], [small, small, small], hot ? hex("#ff8a3a") : IRON, hot ? 1.7 : 0.45, [dream + i, i, 0]);
    }
  }

  return {
    draws: ["clock-bird", "clock-heart", "molten", "sandfall", "sack", "pin", "claw"],
    show(scene) {
      const { w, k, clock } = scene;
      const hold = w.meet ? (staging.at?.(w.meet.t) ?? null) : null;
      const mover = (name: string): Pose => hold?.mover?.(name, scene.mover(name)) ?? scene.mover(name);
      const tower = w.own as Tower;
      for (const one of all) one.clear();
      for (const [name, one] of carried) {
        const pose = mover(name);
        if ((name === "wheel-b" && pose.y < Y.gears - 2.9) || (name === "hatch" && tower.gates.hatch >= 1)) continue;
        put(one, pose);
      }
      for (const [i, one] of treads.entries()) {
        const out = tower.treads[i]!;
        if (out <= 0) continue;
        const [x, , z] = P((1 - out) * 6.6, TURN.landing + ((TURN.gallery[0] - TURN.landing) * (i + 0.5)) / TREADS, 0);
        one.put(m.makeTranslation(x, out >= 1 ? 0 : Math.sin(out * 40) * 0.015, z));
      }
      // Its swing belongs to the clock of the rules, and between two steps it goes on evenly.
      const blade = mover("pendulum");
      const swung = Math.sign(tower.swing || 1) * Math.hypot(blade.x, blade.z);
      const swing = hold?.swing ? hold.swing(swung) : swung;
      // Over the gallery it goes through its notch and touches nobody: there it does not burn.
      if (swing !== null) (swing > 0 ? scythe : calmScythe).put(m.makeRotationY(PENDULUM.deg * DEG).multiply(n.makeRotationX(-Math.asin(clamp(swing / PENDULUM.long, -1, 1)))).setPosition(0, PENDULUM.pivot, 0));
      const { run, warn, move, tick } = tower.hands;
      const flashes = warn > 0 && Math.sin(clock * 16) > -0.2;
      const live = run > 0.02 || move !== null || (tick === null && flashes);
      for (const { name, calm, hot } of hands) put(live || (name === "minute" && tick !== null && (flashes || tick >= ESCAPE.warn)) ? hot : calm, mover(`hand-${name}`));
      if (tick !== null) goesOn(mover("hand-minute").turn, tick, clock);
      hub.at(0, Y.dial, 0);
      const own = ticked(Math.max(0, tower.t - (1 - k) / 60));
      const beats = hold?.beats?.(own) ?? own;
      for (const { r, deg, y, size, beat, upright } of IDLE) {
        m.makeRotationY(deg * DEG);
        if (upright) m.multiply(n.makeRotationX(-Math.PI / 2));
        wheel.put(m.multiply(n.makeRotationY(beats * beat * DEG)).multiply(n.makeScale(size, upright ? 1.6 : 1.3, size)).setPosition(...P(r, deg, y)));
      }
      gallery(scene, tower);
      twelveDoors(scene, tower);
      moonface(scene);
      chainsOf(scene, tower, mover("board-0"));
      tally(scene, tower);
      leaps(scene, tower);
      air(scene, hold?.dust?.(scene.dream) ?? scene.dream);
      light(scene.eye, scene.dt, hold?.mood);
      far.show(scene, tower);
      const heat = smooth(-19.6, -12.5, scene.eye[1]);
      glass.heat(hold?.heat?.(heat) ?? heat);
      glass.bears(hold?.glass);
      shines.visible = hold?.lamps ?? true;
      fumes.visible = hold?.smoke ?? true;
      for (const one of all) one.show();
    },
    happen(event: Happening): boolean | void {
      if (event.kind !== "own") return;
      if (far.happen(event)) return true;
      const { what } = event;
      const at = { x: event.x, y: event.y, z: event.z };
      const play = (sound: string, loud: number, pace = 1): true => {
        kit.sound(sound, at, loud, pace);
        return true;
      };
      const dust = (count: number, high = 0): void => kit.burst([at.x, at.y + high, at.z], count, hex("#aab2cc"), 3, 0.09);
      switch (what) {
        case "tick": return play("clock-tick", 0.34);
        case "tock": return play("clock-tick", 0.34, 0.8);
        case "town-clock": return play("clock-bell", 0.55, 0.75);
        case "whoosh": return play("clock-scythe", 0.8, 0.85);
        case "blade": return play("slash", 1.3, 0.8);
        case "gears": return play("clock-heart", 0.5, 1.2);
        case "door": return play("boss-creak-1", 0.9, 1.2);
        case "doors": return play("clock-bell", 0.8, 1.5);
        case "doors-shut": return play("teeth-bite", 0.6, 1.3);
        case "clocks-open": return play("windup", 1.1, 1.3);
        case "clocks-strike":
          kit.shake(0.8);
          return play("hour", 1.2, 1.3);
        case "silenced":
          kit.burst([at.x, at.y, at.z], 9, hex("#ecc060"), 3, 0.06);
          return play("weak-1", 0.5, 1.2);
        case "master-silenced":
          kit.burst([at.x, at.y, at.z], 22, hex("#ffb02e"), 5, 0.08);
          kit.burst([at.x, at.y, at.z], 10, hex("#ecc060"), 3, 0.07);
          kit.sound("clock-bell", at, 0.7, 1.7);
          return play("weak-1", 1.3);
        case "clocks-silenced":
          kit.shake(0.6);
          return play("clock-bell", 1.3, 0.7);
        case "tread":
          kit.shake(0.4);
          dust(8, 0.1);
          return play("stone-1", 1.3, 0.6);
        case "opens-grille": return play("boss-creak-2", 1.2, 0.9);
        case "opens-case": return play("boss-creak-3", 1.2, 1);
        case "opens-drawbridge": return play("boss-creak-1", 1.3, 0.8);
        case "opens-hatch": return play("boss-creak-2", 1.2, 0.8);
        case "chain-hacked":
          kit.burst([at.x, at.y, at.z], 9, IRON, 3.4, 0.05);
          kit.burst([at.x, at.y, at.z], 10, EMBER, 4.2, 0.045);
          return play("stone-2", 1.1, 1.5);
        case "chain-saved": return play("clock-tick", 0.8, 0.6);
        case "chain-cut":
          kit.shake(1.4);
          kit.burst([at.x, at.y + 1, at.z], 22, IRON, 5, 0.07);
          return play("boss-snap", 1.6, 0.8);
        case "grate":
          kit.shake(0.9);
          dust(14);
          return play("pursuer-slam", 1.1, 1.3);
        case "hands-warn": return play("windup", 1.2, 0.7);
        case "hand-warns": return play("windup", 1.3, 1.15);
        case "hand-ticks":
          kit.shake(1.1);
          kit.sound("clock-heart", at, 1.5, 0.6);
          return play("boss-snap", 1.3, 0.75);
        case "hands-start": return play("clock-heart", 1.3, 0.7);
        case "hand-hit": return play("hit-1", 1.2, 0.8);
        case "bell-struck":
          kit.shake(1.6);
          return play("clock-bell", 1.8, 0.7);
      }
      return undefined;
    },
  };
}

