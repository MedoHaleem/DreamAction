import { BRIDGES, CRANE, DECK, FRONT, HOLES, LEANS, TANKS, TWIN, VALVES, WHEELS } from "../../../src/levels/places/train-line";
import { ROOF } from "../../../src/levels/places/train-plan";
import { clamp, type Happening, smooth } from "../../../src/levels/world";
import { hex, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { INK, look } from "./train-brush";
import { SIDES } from "./train-cars";
import { cask, craneMast, footbridge, jib, link, MAST_TOP, pinRing, puff, tongue, valveWheel, weight, wheelset } from "./train-hangs";
import { fract, hash, type Now, set, type Tools } from "./train-tools";

/** What the burning half of the dark train and the tank wagons have to move: flames and smoke, wheels on a hook, casks, bridges, the crane, valves and their steam. */

const X = TWIN.x;
const [EMBER, GOLD, STEEL, STEAM] = [hex("#ff4a22"), hex("#ffd75e"), hex("#8f8ba6"), hex("#dfe4ff")];
/** How far the jib is lifted before the crane has come round: then it lies on the tanks. */
const LIFTED = 0.62;
/** Where it burns: x from the middle of the dark train, y, z, size. Nothing burns where he has to stand. */
const FLAMES: readonly (readonly [number, number, number, number])[] = [
  ...DECK.crates.flatMap(([x, z], i): [number, number, number, number][] => (i === 1 ? [] : [[x - X, 1.15, z, 1.1], [x - X + 0.3, 1.1, z + 0.3, 0.7]])),
  ...[178.5, 183, 190.2, 195.6].map((z, i): [number, number, number, number] => [i % 2 ? 4.5 : -4.5, 3.1, z, 1.5]), [4.45, 2.75, 184.2, 0.8], [4.45, 2.75, 187.8, 0.7],
  ...[222.6, 226.4, 231, 235.2, 240.4].map((z, i): [number, number, number, number] => [-4.15, 0.65, z, 0.9 + 0.3 * (i % 2)]), ...[223.4, 228.2, 233, 237.4, 241.4].map((z, i): [number, number, number, number] => [4.2, 2.9 + 0.5 * (i % 2), z, 1.3 + 0.3 * (i % 3)]),
  ...[224.8, 229.6, 234.6, 239.6].map((z): [number, number, number, number] => [4.1, ROOF - 0.02, z, 1.2]), ...[227, 233, 241.6].map((z): [number, number, number, number] => [-4.05, ROOF - 0.05, z, 0.95]), [3.6, 0.1, 252, 0.7],
];

export interface Ahead {
  show(now: Now): void;
  happen(event: Extract<Happening, { kind: "own" }>): boolean;
}
export function createAhead({ kit, thing, far }: Tools): Ahead {
  const { quick } = kit;
  const flames = thing(tongue, FLAMES.length);
  const smokes = far(puff, 22);
  const steams = far((b) => {
    for (const [x, y, z, r] of [[0, 0, 0, 1], [0.6, 0.3, 0.2, 0.7], [-0.6, 0.2, -0.2, 0.75], [0.1, 0.6, -0.4, 0.6]] as const) b.lathe(x, y, z, Array.from({ length: 6 }, (_, i): [number, number] => [Math.sin((i / 5) * Math.PI) * r, -Math.cos((i / 5) * Math.PI) * r]), look(r === 1 ? "#cfd6f4" : "#e8ecff", 2, { glow: 0.3 }), 9);
  }, 90);
  const [wheels, pin, links] = [thing(wheelset), thing(pinRing), thing(link, 40)];
  const casks = thing(cask, LEANS.lanes.length);
  const bridges = far((b) => footbridge(b, BRIDGES.low), 4);
  const [turning, arm, balance] = [thing(craneMast), thing(jib), thing(weight)];
  const [shut, open] = [thing(valveWheel(true), 4), thing(valveWheel(false), 4)];
  /** Bridges on their way, by their metre of the line. */
  let passing: number[] = [];
  let known: Now["w"] | null = null;

  function burns({ front, clock, eye }: Now): void {
    FLAMES.forEach(([x, y, z, size], i) => flames.put(set(X + x, y, z - front, i * 1.3, -0.45 - 0.12 * Math.sin(clock * 5 + i), 0, [size, size * (0.8 + 0.25 * Math.sin(clock * (8 + (i % 5)) + i * 2)), size])));
    // Its smoke streams back above it, higher than anybody stands.
    for (let i = 0; i < 20; i++) {
      const age = fract(hash(i) + clock * 0.17);
      const from = 200 + 44 * hash(i + 7);
      const [x, y, z] = [X - 5 + 8 * hash(i + 3) - 6 * age, 7.6 + 9 * age + hash(i + 5), from - 46 * age];
      if (Math.hypot(x - eye[0], y - eye[1], z - front - eye[2]) < 6) continue;
      smokes.put(set(x, y, z - front, i, clock * 0.4 + i, 0, 0.7 + 3.4 * age * (1 - 0.5 * age)));
    }
  }

  function hook({ w, front, dream }: Now): void {
    const { x, y, since } = w.own.wheels;
    const isBeforeCrane = w.beats.turntable!.begun === null;
    const lands = since !== null && since > WHEELS.falls ? Math.exp(-(since - WHEELS.falls) * 6) * 0.08 * Math.sin((since - WHEELS.falls) * 30) : 0;
    if (!isBeforeCrane) return;
    const roll = since === null ? -x * 0.06 : lands;
    wheels.put(set(X + x, y, WHEELS.z - front, Math.PI / 2 + 0.2 * Math.sin(dream * 0.8), 0, roll));
    const held = since === null || since > WHEELS.falls + WHEELS.lies;
    if (since === null) pin.put(set(X + x, y + 1.75, WHEELS.z - front, 0, 0, roll));
    // The chain runs up to the jib that stands over the deck.
    const [from, to] = [held ? y + 1.95 : WHEELS.y + 1.95, CRANE.y + 2.6];
    const n = Math.floor((to - from) / 0.27);
    for (let i = 0; i < n; i++) links.put(set(X + x * (1 - i / n), from + i * 0.27 + 0.2, WHEELS.z - front, 0, 0, x * 0.2));
  }

  function crane({ w, front, mover, dream }: Now): void {
    const { turn } = mover("crane");
    const round = clamp((CRANE.begins - turn) / (CRANE.begins - CRANE.ends), 0, 1);
    turning.put(set(X, CRANE.y, CRANE.z - front, turn));
    const nod = -LIFTED * (1 - round ** 1.5);
    const [sin, cos] = [Math.sin(turn), Math.cos(turn)];
    /** From the crane's own metres to those of the train. */
    const out = (x: number, y: number, z: number): Vec3 => [X + x * cos + z * sin, CRANE.y + y, CRANE.z - front - x * sin + z * cos];
    const { from, to, drop, half } = CRANE.jib;
    const [hx, hy, hz] = out(0, 0, from);
    arm.put(set(hx, hy, hz, turn, nod));
    const slope = nod + Math.atan2(drop, to - from);
    for (const s of SIDES) for (const far_ of [2.4, 6]) quick.beam(out(s * 0.3, MAST_TOP, -0.7), out(s * half, -Math.sin(slope) * far_, from + Math.cos(slope) * far_), 0.05, STEEL, 0.15);
    // The weight hangs over their heads, trembles before a jerk, and comes down with it.
    const t = w.beats.turntable!.done === null ? (w.own.clocks.turntable ?? null) : null;
    const jerk = t === null ? undefined : CRANE.turns.find((at) => t > at - CRANE.warns && t < at + CRANE.lasts + 0.5);
    const low = jerk === undefined || t === null ? 0 : smooth(jerk - 0.35, jerk + 0.1, t) * (1 - smooth(jerk + CRANE.lasts, jerk + CRANE.lasts + 0.5, t));
    const shakes = jerk !== undefined && t !== null && t < jerk ? 0.05 * Math.sin(dream * 60) : 0;
    const [wx, wy, wz] = out(shakes, 2.9 - 2.75 * low, -CRANE.weight.r);
    balance.put(set(wx, wy, wz, turn));
  }

  /** A bridge is seen long before it is there, and its shadow runs over the roof towards him. */
  function low({ w, hero, eye, clock }: Now): void {
    const { own: o } = w;
    if (o.bridge !== null) {
      const at = o.rolled + hero.z + o.bridge * o.speed;
      const last = passing.length - 1;
      if (last >= 0 && Math.abs(passing[last]! - at) < 40) passing[last] = at;
      else passing.push(at);
      const near = 1 - o.bridge / BRIDGES.warns;
      const z = Math.min(FRONT.leaning[1], hero.z + 0.4 + o.bridge * 6);
      for (let i = 0; i < 3; i++) quick.box([X, ROOF + 0.035, z + i * 0.5], [7.8, 0.03, 0.16 - i * 0.04], EMBER, (1 + 1.4 * near) * (1 - i * 0.28));
      // Where he is safe it shines gold.
      const glow = 1.1 + 0.8 * near * (0.5 + 0.5 * Math.sin(clock * 16));
      const [a, c] = HOLES.x;
      for (const hole of HOLES.z) {
        for (const s of SIDES) quick.box([(a + c) / 2, ROOF + 0.03, hole + s * (HOLES.half + 0.05)], [c - a, 0.03, 0.08], GOLD, glow);
        quick.box([c + 0.05, ROOF + 0.03, hole], [0.08, 0.03, HOLES.half * 2 + 0.1], GOLD, glow);
      }
    }
    passing = passing.filter((at) => at - o.rolled > eye[2] - 150);
    for (const at of passing) bridges.at(0, 0, at - o.rolled);
  }

  function valves({ w, clock }: Now): void {
    const { own: o } = w;
    VALVES.at.forEach(([x, z], i) => {
      const since = o.valves[i] ?? null;
      const s = Math.sign(x);
      (since === null && o.ambers[`valve ${i}`]?.bolt != null ? shut : open).put(set(x, VALVES.y, z, since === null ? 0 : Math.min(since, 1.4) * 9));
      if (since === null || since > VALVES.warns + VALVES.lasts + 0.6) return;
      const [blows, fades] = [smooth(0, VALVES.warns, since), 1 - smooth(VALVES.warns + VALVES.lasts, VALVES.warns + VALVES.lasts + 0.6, since)];
      const reach = since < VALVES.warns ? 0.16 : 1;
      for (let n = 0; n < 24; n++) {
        const age = fract(hash(n + i * 40) + clock * 1.5);
        const size = (0.09 + 0.42 * age) * fades * (reach < 1 ? 0.4 * blows : 1);
        if (size < 0.03) continue;
        steams.put(set(x - s * age * TANKS.half * 2 * reach, ROOF + 0.75 + 0.7 * age * (hash(n + 3) * 1.5 - 0.3) * reach + 0.25 * (1 - reach), z + (hash(n + 9) - 0.5) * VALVES.half * 1.5 * age, n, n * 2, 0, size));
      }
      for (let n = 0; n < 8; n++) {
        const age = fract(hash(n + i * 31) + clock * 2.4);
        quick.box([x - s * age * TANKS.half * 2 * reach, ROOF + 0.5 + 1.2 * hash(n + 60), z + (hash(n + 70) - 0.5) * 1.8], [0.9 * reach, 0.03, 0.03], STEAM, 0.7 * fades * Math.sin(age * Math.PI));
      }
    });
  }

  return {
    show(now) {
      const { w, front, hero, mover } = now;
      if (w !== known) [known, passing] = [w, []];
      if (front < 300) {
        burns(now);
        hook(now);
        crane(now);
        low(now);
        LEANS.lanes.forEach((_, i) => {
          const { x, y, z } = mover(`cask ${i}`);
          casks.put(set(x, y + 0.45, z - front, 0, 0, -(x - X) / 0.45));
        });
      }
      if (hero.z > 150) valves(now);
    },
    happen({ what, x, y, z, loud = 1 }) {
      const from = { x, y, z };
      switch (what) {
        case "pin breaks":
          kit.sound("boss-snap", from, 1.8 * loud, 1.2);
          kit.burst([x, y, z], 14, hex("#ffb02e"), 5, 0.08);
          break;
        case "wheels land":
          kit.sound("boss-land", from, 1.7, 0.7);
          kit.sound("clock-bell", from, 1.6, 0.4);
          kit.burst([x, 0.1, z], 26, INK.planks.color, 6, 0.12);
          kit.shake(1.8);
          break;
        case "bridge passes":
          kit.sound("boss-sweep", from, 2, 0.8);
          kit.shake(0.7);
          break;
        case "crane creaks":
          kit.sound("boss-creak", from, 2, 0.5);
          break;
        case "crane turns":
          kit.sound("pursuer-slam", from, 1.6, 0.6);
          kit.sound("boss-sweep", from, 1.2, 0.6);
          kit.burst([X, y + 0.1, CRANE.z], 16, hex("#ffd9a0"), 6, 0.07);
          kit.shake(1.1);
          break;
        case "steam":
          kit.sound("boss-snap", from, 1.1, 1.6);
          kit.sound("boss-sweep", from, 1.8 * loud, 1.7);
          break;
        default:
          return false;
      }
      return true;
    },
  };
}
export const AHEAD_DRAWS = ["amber", "bridge"] as const;
