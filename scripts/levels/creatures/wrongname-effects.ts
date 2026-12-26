import * as THREE from "three";
import type { V3 } from "../../../src/arena/fight";
import { BOXES as THROWS, BREAKS, COLLAPSE, CRACKS, HAMMER, LABEL, LOW_SHARE, RAIN, RISE, SWAT, swatAngle, swatStep } from "../../../src/levels/foes/wrongname";
import { hex, PaintMesh, random, type Rgb, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import type { Foe, World, Zone } from "../../../src/levels/world";
import { FORM } from "../../../src/levels/bars";
import { lerp, smooth } from "../../arena/creatures/rig";
import type { Effects } from "../things";
import { stroke } from "./wrongname-acts";
import { createDoseEffects, DOSE_CUES, DOSE_DRAWS } from "./wrongname-dose-effects";
import { BOXES, looseBox, SPARE } from "./wrongname-shape";

const [EMBER, HOT, DEEP, AMBER, CARD, MINT, DUST, STONE] = [hex("#ff4a22"), hex("#ff3814"), hex("#b0200f"), hex("#ffb02e"), hex("#3f385c"), hex("#97c7c2"), hex("#8c96b8"), hex("#26213d")];
const DRAWS = ["wrong-crack", "wrong-crack-end", "wrong-rise", "wrong-stamp", "wrong-rain", "wrong-line", "wrong-slant", "wrong-box", "wrong-crate", ...DOSE_DRAWS] as const;

interface Mark {
  x: number;
  y: number;
  z: number;
  turn: number;
  /** The dream's second at which it came to be. */
  since: number;
  seed: number;
}
/** What is heard while he gathers and while he settles; the blows themselves are answered in `happen`. */
const CUES: Readonly<Record<string, readonly (readonly [second: number, sound: string, loud: number, pace: number])[]>> = {
  hammer: [[0.3, "boss-creak", 1, 0.62], [HAMMER.hits + 0.25, "stone", 0.7, 0.55], [HAMMER.hits + 1.3, "boss-creak", 0.9, 0.75]],
  swat: [[0.5, "boss-creak", 1, 0.9], [1.5, "boss-creak", 1.1, 1.05], [SWAT.blows[1].to + 0.5, "pursuer-slam", 0.6, 1.3]],
  boxes: [...THROWS.throws.map(({ at, side }) => [at - (side ? 0.4 : 0.62), side ? "boss-snap" : "boss-creak", 1.2, side ? 0.6 : 0.55] as const), [THROWS.throws[2].at + 0.4, "pursuer-slam", 0.7, 1.1]],
  collapse: [0, 1, 2, 3, 4, 5].map((i) => [COLLAPSE.pours + 0.1 + i * 0.18, "stone", 0.8, 1.1 + 0.25 * (i % 3)] as const),
  rain: [[0.55, "boss-rise", 0.7, 1.4], [RAIN.stamps + 0.35, "boss-creak", 0.9, 1.3]],
  rise: [
    ...[0.5, 0.62, 0.8, 0.94, 1.12, 1.24].map((at, i) => [at, "stone", 0.9, 0.8 + 0.2 * (i % 3)] as const), [RISE.stacks, "boss-up", 1.6, 0.8], [RISE.stacks + RISE.lasts, "pursuer-slam", 1.1, 0.8],
    ...RISE.strikes.map((at, i) => [at, "slash", 1.5, 0.75 + 0.12 * i] as const), [RISE.covers, "pursuer-slam", 1.3, 1.05],
  ],
  cracks: [[0.05, "boss-creak", 1.4, 0.7], [0.45, "boss-creak", 1.5, 0.95], [CRACKS.bursts, "boss-snap", 1.7, 0.7], [CRACKS.bursts + 0.02, "boss-fall", 1.2, 1.3], [CRACKS.bursts + 0.62, "stone", 1, 0.8]],
  // It falls in on itself; then for a while nothing is heard but what lands far below.
  breaks: [[0.05, "boss-creak", 1.5, 0.6], [0.5, "boss-creak", 1.6, 0.9], [BREAKS.implodes - 0.15, "boss-whirl", 1.3, 0.7], [BREAKS.implodes, "boss-fall", 1.7, 0.8], [BREAKS.falls, "pursuer-slam", 1.8, 0.5], [BREAKS.falls + 0.1, "stone", 1.6, 0.5], [BREAKS.gone, "pursuer-slam", 1.2, 0.6], [BREAKS.gone + 0.25, "stone", 1, 0.8]],
  label: [[LABEL.strokes[1] - LABEL.warns, "windup", 1.1, 1.45], [LABEL.strokes[1] + 0.1, "pursuer-slam", 0.6, 1.2]],
  ...DOSE_CUES,
};
const UP = new THREE.Vector3(0, 1, 0);
const wave = (v: number): number => Math.abs(Math.sin(v * 127.1) * 43758.5) % 1;

/**
 * The stroke with which he writes: many bristles of fire beside each other, from his left (+x) to his right, close together
 * where the brush set down and torn apart where it left the paper. Tongues hang back from it.
 */
function brushed(seed: number): PaintMesh {
  const mesh = new PaintMesh();
  const roll = random(seed);
  const half = LABEL.long / 2;
  const blend = (a: Rgb, b: Rgb, k: number): Rgb => [0, 1, 2].map((i) => lerp(a[i]!, b[i]!, k)) as unknown as Rgb;
  const middle = (x: number): number => 0.07 * Math.sin(x * 0.9 + seed) + 0.03 * Math.sin(x * 2.7 + seed * 2);
  // One id for all of it, or each bristle would get a dark edge.
  const id = mesh.freshId();
  type Ring = readonly [at: Vec3, wide: number, deep: number];
  /** A pipe with four sides through these places, its corners along two directions across it. */
  const pipe = (rings: readonly Ring[], color: Rgb, glow: number, [first, second]: readonly [Vec3, Vec3]): void => {
    const corner = ([at, wide, deep]: Ring, i: number): Vec3 => {
      const [a, b] = [[wide, 0, -wide, 0][i % 4]!, [0, deep, 0, -deep][i % 4]!];
      return [at[0] + first[0] * a + second[0] * b, at[1] + first[1] * a + second[1] * b, at[2] + first[2] * a + second[2] * b];
    };
    for (let n = 1; n < rings.length; n++) for (let i = 0; i < 4; i++) {
      const [a, b, c, d] = [corner(rings[n - 1]!, i), corner(rings[n]!, i), corner(rings[n]!, i + 1), corner(rings[n - 1]!, i + 1)];
      mesh.quad(a, b, c, d, { color, id, glow });
    }
  };
  const bristles = 12;
  for (let n = 0; n < bristles; n++) {
    const lane = (n / (bristles - 1)) * 2 - 1;
    const [starts, ends] = [half - 0.9 * lane * lane * roll() - 0.1 * roll(), -half + (0.2 + 2.8 * roll()) * (0.2 + Math.abs(lane))];
    const color = blend(EMBER, DEEP, Math.abs(lane) ** 2 * 0.8 + roll() * 0.15);
    const [back, thick, segments] = [-0.1 * roll(), 0.8 + roll() * 0.6, 11];
    pipe(Array.from({ length: segments + 1 }, (_, i): Ring => {
      const k = i / segments;
      const x = lerp(starts, ends, k);
      // It thins out as the brush runs dry.
      const spread = 0.24 * (0.5 + 0.5 * Math.sin(Math.PI * Math.min(1, k * 0.8 + 0.1))) + 0.09 * k * k;
      const wide = lerp(0.0155, 0.0095, k) * Math.min(1, k * 9 + 0.05) * Math.min(1, (1 - k) * 3.5 + 0.03) * thick;
      return [[x, middle(x) + lane * spread + 0.016 * Math.sin(k * 17 + n), back], wide, wide * 1.4];
    }), color, 1, [[0, 1, 0], [0, 0, 1]]);
  }
  // Small tongues that curl back from it as it runs, none of them higher than a hand is long.
  for (let i = 0; i < 34; i++) {
    const x = lerp(half - 0.4, -half + 0.4, (i + roll() * 0.8) / 34);
    const [long, wide, up] = [0.2 + 0.34 * roll(), 0.009 + 0.011 * roll(), 0.2 + 0.5 * roll()];
    const y = middle(x) + 0.12 * roll();
    pipe([
      [[x, y, -0.05], wide * 1.3, wide], [[x + 0.14 * (roll() - 0.2), y + up * long * 0.45, -0.1 - long * 0.45], wide * 0.8, wide * 0.7], [[x + 0.4 * roll(), y + up * long * 1.1, -0.1 - long * 0.85], 0.006, 0.006],
    ], blend(EMBER, DEEP, 0.2 + roll() * 0.7), 0.75, [[1, 0, 0], [0, 0.75, 0.66]]);
  }
  return mesh;
}

/** From his knuckles to where the stroke is being written: a metre along y, thick at the hand and drawn out to threads. */
function drawnOut(): PaintMesh {
  const mesh = new PaintMesh();
  const [roll, id] = [random(31), mesh.freshId()];
  for (let n = 0; n < 7; n++) {
    const [round, out, ends] = [n * 2.4, n ? 0.05 + 0.07 * roll() : 0, n ? 0.6 + 0.4 * roll() : 1];
    const rings = [0, 0.12, 0.35, 0.65, 1].map((k): readonly [Vec3, number] => {
      const from = out * (1 - k * 0.7);
      return [[Math.sin(round + k * 1.6) * from, k * ends, Math.cos(round + k * 1.6) * from], (n ? 0.034 : 0.06) * [0.5, 1, 0.8, 0.5, 0.06][Math.round(k * 4.2)]!];
    });
    for (let k = 1; k < rings.length; k++) for (let i = 0; i < 4; i++) {
      const at = ([p, r]: readonly [Vec3, number], c: number): Vec3 => [p[0] + Math.sin((c * Math.PI) / 2) * r, p[1], p[2] + Math.cos((c * Math.PI) / 2) * r];
      const [a, b] = [rings[k - 1]!, rings[k]!];
      mesh.quad(at(a, i), at(a, i + 1), at(b, i + 1), at(b, i), { color: n % 3 === 2 ? DEEP : EMBER, id, glow: 0.95 });
    }
  }
  return mesh;
}

/** Fire that shoots out of the floor: three tongues, each leaning its own way, a metre high at most. */
function flames(seed: number): PaintMesh {
  const mesh = new PaintMesh();
  const [roll, id] = [random(seed), mesh.freshId()];
  for (let n = 0; n < 3; n++) {
    const [x, z, high, wide, lean] = [(n - 1) * 0.26 + (roll() - 0.5) * 0.1, (roll() - 0.5) * 0.2, n === 1 ? 1 : 0.5 + roll() * 0.25, 0.1 + roll() * 0.05, (roll() - 0.5) * 0.5 + (n - 1) * 0.16];
    const rings = [[0, 0.75], [0.16, 1], [0.42, 0.72], [0.72, 0.34], [1, 0.02]] as const;
    const at = (k: number, i: number): Vec3 => {
      const [up, thick] = rings[k]!;
      const round = (i / 5) * Math.PI * 2 + k * 0.35 + n;
      return [x + lean * up * up * high + Math.sin(up * 6 + n * 2) * 0.05 + Math.sin(round) * wide * thick, up * high, z + Math.cos(round) * wide * thick * 0.8];
    };
    for (let k = 1; k < rings.length; k++) for (let i = 0; i < 5; i++) {
      const color = k === 1 ? HOT : k === 2 ? EMBER : DEEP;
      mesh.quad(at(k - 1, i), at(k - 1, i + 1), at(k, i + 1), at(k, i), { color, id, glow: 1.05 - k * 0.08 });
    }
  }
  return mesh;
}

/** The crack, the boxes that he throws and that rain, the strokes of his name, and what all of it sounds like. */
export const effects: Effects = (kit) => {
  const { quick, burst, sound, shake } = kit;
  const flying = [SPARE, [58, 40, 46] as const, [44, 56, 48] as const].map((size, i) => kit.thing(looseBox(size, 900 + i * 13, i === 1 ? "tape" : "tear", "tblr"), 14));
  /** The one that he throws out of a shoulder, and the one off his back. */
  const thrown = kit.thing(looseBox(SPARE, 930, "tape print", "tblr", true), 6);
  const crate = kit.thing(looseBox(BOXES.hunchL!.size, 960, "seam scuff", "tblr", true), 3);
  const strokes = [3, 8, 14].map((seed) => kit.thing(brushed(seed), 6));
  const fires = [5, 12].map((seed) => kit.thing(flames(seed), 30));
  const trail = kit.thing(drawnOut(), 3);
  const dose = createDoseEffects(kit);
  const things = [...flying, thrown, crate, ...strokes, ...fires, trail];
  const heard = new Map<number, { attack: string | null; at: number }>();
  const [place, turn, spot, size] = [new THREE.Matrix4(), new THREE.Quaternion(), new THREE.Vector3(), new THREE.Vector3()];
  let eye: V3 = [0, 99, 0];
  /** What comes down beside the eye would hide him, his foe and every mark on the floor: it shrinks away before it does. */
  const clear = ([x, y, z]: V3, scale: number): number => smooth(1.5 + scale * 0.35, 2.7 + scale * 0.45, Math.hypot(x - eye[0], y - eye[1], z - eye[2]));
  const box = (i: number, at: V3, x: number, y: number, z: number, scale = 1): void => {
    const seen = scale * clear(at, scale);
    if (seen > 0.02) flying[i % flying.length]!.put(place.compose(spot.set(...at), turn.setFromEuler(new THREE.Euler(x, y, z)), size.setScalar(seen)));
  };
  let [cracks, fallen, rings, dream]: [Mark[], Mark[], (Mark & { r: number })[], number] = [[], [], [], 0];
  /** Boxes that broke off him, on their way to the floor. */
  let flung: (Mark & { vx: number; vy: number; vz: number; scale: number })[] = [];
  /** What is still to be heard and seen of his end, by the dream's second. */
  let soon: (readonly [at: number, what: () => void])[] = [];
  let world: World | null = null;
  const markOf = ({ x, y, z }: { x: number; y: number; z: number }, way = 0): Mark => ({ x, y, z, turn: way, since: dream, seed: wave(x * 3.1 + z * 7.7) });

  /** Its outline in ember, and a floor that fills until it hurts. */
  const circle = ({ x, y, z, r = 1, t, warn }: Zone, count: number): void => {
    const k = Math.min(1, t / Math.max(0.01, warn));
    quick.hoop([x, y + 0.04, z], r, 0.09, EMBER, 1.1 + 0.7 * k, count);
    for (const share of [0.35, 0.7]) if (k > share * 0.5) quick.hoop([x, y + 0.03, z], r * share * Math.min(1, k * 1.05), r * 0.3 * k, DEEP, 0.35 + 0.5 * k, Math.round(count * 0.6));
    quick.hoop([x, y + 0.05, z], Math.max(0.05, r * k), 0.05, HOT, 1.3, Math.round(count * 0.8));
  };
  const slab = ({ x, y, z, turn: way = 0, hw = 1, hd = 0.5, t, warn }: Zone, last: boolean): void => {
    const k = Math.min(1, t / warn);
    const [c, s] = [Math.cos(way), Math.sin(way)];
    const at = (left: number, on: number, up = 0.035): V3 => [x + c * left + s * on, y + up, z - s * left + c * on];
    const hot = t >= warn;
    for (const side of [-1, 1]) quick.box(at(side * hw, 0), [0.07, 0.03, hd * 2], EMBER, hot ? 1.6 : 1 + k * 0.5, [0, way, 0]);
    if (last) quick.box(at(0, hd), [hw * 2, 0.03, 0.07], EMBER, 1 + k, [0, way, 0]);
    // The line along which the floor is about to break.
    const jag = (v: number): number => (wave(Math.round(v * 2) * 0.37 + way) - 0.5) * hw * 0.8;
    const along = x * s + z * c;
    for (const on of [-0.25, 0.25]) quick.box(at(jag(along + on), on), [hw * 1.7 * k, 0.025, 0.42], hot ? HOT : DEEP, hot ? 1.6 : 0.3 + k * 0.8, [0, way + (jag(along + on * 3) - jag(along + on)) * 0.7, 0]);
    // Fire shoots out of it.
    if (hot) for (let i = 0; i < 2; i++) {
      const high = (0.6 + 0.6 * wave(i * 3 + along)) * Math.sin(Math.PI * Math.min(1, (t - warn) / 0.22 + 0.22));
      if (high > 0.05) fires[(i + Math.round(along * 2)) & 1]!.put(place.compose(spot.set(...at((wave(i + along) - 0.5) * hw * 0.7, (i - 0.5) * 0.5, 0)), turn.setFromEuler(new THREE.Euler(0, way + wave(along + i) * 3, 0)), size.set(1, high, 1)));
    }
  };
  /** A stroke of fire twelve metres long, from so high on his left to so high on his right. */
  const fire = ({ t, lasts }: { t: number; lasts: number }, x: number, y: number, z: number, way: number, left: number, right: number, drawn = 1): void => {
    const [c, s] = [Math.cos(way), Math.sin(way)];
    // Once it is past him it runs over the eye behind him, and goes out before it fills the picture.
    const before = Math.abs((x - eye[0]) * s + (z - eye[2]) * c);
    const fade = (1 - smooth(lasts - 0.3, lasts, t)) * smooth(1, 2.6, before);
    if (fade < 0.02) return;
    const slope = Math.atan2(left - right, LABEL.long);
    // While he still writes it, it reaches from its left end as far as he has come.
    const shift = ((1 - drawn) * LABEL.long) / 2;
    const flicker = 1 + 0.12 * Math.sin(t * 37);
    turn.setFromEuler(new THREE.Euler(0, way, slope, "YXZ"));
    size.set((1 / Math.cos(slope)) * drawn, Math.max(0.02, fade * flicker * 1.15), Math.max(0.02, fade * (1.15 - 0.15 * Math.sin(t * 29))));
    // Three of them take turns: fire is never twice the same.
    strokes[Math.floor(t * 13) % strokes.length]!.put(place.compose(spot.set(x + c * shift, y + lerp(left, right, drawn / 2) + 0.03 * Math.sin(t * 23), z - s * shift), turn, size));
    // The light on the floor under it shows where it is, and how high.
    for (let i = 0; i < 10 * drawn; i++) {
      const k = (i + 0.5) / 10;
      const low = Math.max(0, 1 - lerp(left, right, k) / 2.6);
      const out = (0.5 - k) * LABEL.long;
      if (low > 0.05) quick.box([x + c * out, y + 0.025, z - s * out], [LABEL.long / 10, 0.02, 0.2 + 0.35 * low], DEEP, (0.1 + 0.4 * low) * fade, [0, way, 0]);
    }
  };

  const strikes = (foe: Foe, x: number, y: number, z: number): void => {
    const { attack, at, heading } = foe;
    const [c, s] = [Math.cos(heading), Math.sin(heading)];
    const spotAt = (left: number, on: number, up: number): V3 => [x + c * left + s * on, y + up, z - s * left + c * on];
    if (attack === "hammer" && at > 0.3 && at < HAMMER.hits) circle({ ...spotOf(spotAt(0, HAMMER.ahead, 0)), r: HAMMER.reach, t: at - 0.3, warn: HAMMER.hits - 0.3 } as Zone, 26);
    if (attack === "swat") for (const { from, to, side } of SWAT.blows) {
      const starts = from - (side > 0 ? 0.6 : 0.62);
      if (at < starts || at > to) continue;
      const k = smooth(starts, from, at);
      // Where he will stand when the arm passes the middle.
      const middle = spotAt(0, 0.85 * SWAT.step - (swatStep(at) - (side > 0 ? 0 : SWAT.step)), 0.04);
      const [a, b] = side > 0 ? [SWAT.ends, SWAT.begins] : [-SWAT.begins, -SWAT.ends];
      quick.hoop(middle, SWAT.reach, 0.1, EMBER, 1 + k, 24, heading + a, heading + b);
      // It fills in the direction in which the arm will come.
      const goes = lerp(side > 0 ? b : a, side > 0 ? a : b, k);
      const [lo, hi] = side > 0 ? [goes, b] : [a, goes];
      if (hi - lo > 0.1) for (const r of [1.6, 2.5]) quick.hoop([middle[0], y + 0.03, middle[2]], r, 0.75, DEEP, 0.3 + 0.35 * k, 14, heading + lo, heading + hi);
    }
    // The air that a sweeping fist tears along, a sickle that thins out behind it.
    if (attack === "swat") for (const [i, { from, to }] of SWAT.blows.entries()) {
      if (at < from || at > to + 0.14) continue;
      let before: V3 | null = null;
      for (let n = 0; n < 9; n++) {
        const angle = swatAngle(Math.min(to, at) - n * 0.016, i as 0 | 1);
        if (angle === null) break;
        const fades = (1 - n / 9) * (at > to ? 1 - (at - to) / 0.14 : 1);
        const edge = spotAt(Math.sin(angle) * 3.2, Math.cos(angle) * 3.2, 1.15);
        if (before) {
          quick.beam(before, edge, 0.13 * fades, EMBER, 1.5 * fades + 0.3);
          const [a, b] = [before, edge].map(([px, py, pz]) => [lerp(x, px, 0.8), py + 0.3, lerp(z, pz, 0.8)] as V3) as [V3, V3];
          quick.beam(a, b, 0.3 * fades, CARD, 0.7);
        }
        before = edge;
      }
    }
    // A few small ones come down on himself, and bounce off his arms.
    if (attack === "rain") for (let i = 0; i < 4; i++) {
      const lands = RAIN.stamps + RAIN.first + [0, 0.42, 0.7, 0.98][i]!;
      const since = at - lands;
      if (since < -0.5 || since > 0.75) continue;
      const [side, on] = [[-0.5, 0.6, -0.1, 0.9][i]!, [0.7, 0.4, 0.9, 0.6][i]!];
      const out = Math.max(0, since) * 2.6;
      const up = since < 0 ? 4.95 - since * 9 * (0.6 - since) : 4.95 + since * 3.4 - 9 * since * since;
      if (up > 0.15) box(i, spotAt(side + Math.sign(side) * out, on + out * 0.25, up), since * 9 + i, i, since * 6, 0.62);
    }
    if (attack === "label") for (const [i, when] of LABEL.strokes.entries()) {
      const starts = when - LABEL.warns;
      if (at < starts || at > when) continue;
      // The line on the floor from which the fire will run, filled the way he is going to write; of the slanting one only what hurts.
      const [begins, long] = i === 0 ? [LABEL.long / 2, LABEL.long] : [LABEL.long * LOW_SHARE - LABEL.long / 2, LABEL.long * LOW_SHARE];
      const k = smooth(starts, when - LABEL.takes * 0.4, at);
      const middle = begins - long / 2;
      for (const side of [-1, 1]) quick.box(spotAt(middle, LABEL.from + side * 0.32, 0.035), [long, 0.03, 0.06], EMBER, 1 + 0.6 * k, [0, heading, 0]);
      for (const side of [-1, 1]) quick.box(spotAt(middle + (side * long) / 2, LABEL.from, 0.035), [0.06, 0.03, 0.7], EMBER, 1 + 0.6 * k, [0, heading, 0]);
      quick.box(spotAt(begins - (long * k) / 2, LABEL.from, 0.03), [long * k, 0.03, 0.56], DEEP, 0.4 + 0.5 * k, [0, heading, 0]);
      quick.box(spotAt(begins - long * k, LABEL.from, 0.04), [0.16, 0.04, 0.6], HOT, 1.7, [0, heading, 0]);
      // And where it will run to.
      for (let n = 0; n < 3; n++) {
        const on = ((at - starts) * 2.6 + n) % 3;
        quick.box(spotAt(middle, LABEL.from + 0.7 + on * 1.2, 0.03), [long * (1 - on * 0.05), 0.02, 0.07], EMBER, 0.9 * (1 - on / 3) * k + 0.05, [0, heading, 0]);
      }
      const now = stroke(at);
      if (!now) continue;
      const [left, right] = i === 0 ? [LABEL.up, LABEL.up] : [LABEL.high, LABEL.low];
      const [bx, , bz] = spotAt(0, LABEL.from, 0);
      if (now.share > 0.02) fire({ t: at, lasts: 99 }, bx, y, bz, heading, left, right, now.share);
      // From his knuckles to where it is just being written.
      const [tip, point] = [spotAt(now.tip[0], now.tip[2], now.tip[1]), spotAt((0.5 - now.share) * LABEL.long, LABEL.from, lerp(left, right, now.share))];
      const reach = new THREE.Vector3(point[0] - tip[0], point[1] - tip[1], point[2] - tip[2]);
      const far = reach.length();
      if (far > 0.1) trail.put(place.compose(spot.set(...tip), turn.setFromUnitVectors(UP, reach.divideScalar(far)), size.set(1 + 0.15 * Math.sin(at * 70), far, 1 + 0.15 * Math.cos(at * 61))));
      for (let n = 0; n < 5; n++) quick.box([point[0] + (wave(n + at * 40) - 0.5) * 0.5, point[1] + wave(n * 3 + at * 31) * 0.5, point[2] + (wave(n * 7 + at * 17) - 0.5) * 0.4], [0.05, 0.05, 0.05], EMBER, 1.1, [n, at * 20, 0]);
    }
  };
  const spotOf = ([x, y, z]: V3): { x: number; y: number; z: number } => ({ x, y, z });

  /** What he is doing by name, and for how long. */
  const clockOf = (foe: Foe): readonly [string | null, number] =>
    foe.own?.between ? ["breaks", foe.t] : foe.own?.shows > 0 ? ["shows", FORM.shows - foe.own.shows] : foe.own?.cracks != null ? ["cracks", foe.own.cracks] : foe.mood === "rise" ? ["rise", foe.t] : [foe.attack, foe.attack === null ? 0 : foe.at];
  const beside = ({ x, y, z, heading }: Foe, left: number, up: number, on: number): V3 => [x + Math.cos(heading) * left + Math.sin(heading) * on, y + up, z - Math.sin(heading) * left + Math.cos(heading) * on];
  const arrives = (foe: Foe, passed: (when: number) => boolean): void => {
    for (let i = 0; i < 7; i++) if (passed(0.45 + i * 0.12)) burst([foe.x + Math.sin(i * 2.4) * 1.3, foe.y + 0.15, foe.z + Math.cos(i * 2.4) * 1.3], 7, DUST, 3.5, 0.22);
    if (passed(0.9)) shake(0.5);
    if (passed(RISE.stacks)) burst([foe.x, foe.y + 0.6, foe.z], 18, EMBER, 5, 0.14);
    if (passed(RISE.stacks + RISE.lasts)) {
      burst([foe.x, foe.y + 0.1, foe.z], 22, DUST, 6, 0.25);
      rings.push({ ...markOf(foe), r: 2.4 });
      shake(1.2);
    }
    RISE.strikes.forEach((when, i) => {
      if (!passed(when)) return;
      const side = i % 2 ? -1 : 1;
      burst(beside(foe, side * 0.4, 4, 1.1), 9, EMBER, 4.5, 0.13);
      burst(beside(foe, side * 0.4, 4, 1.1), 5, CARD, 3.5, 0.18);
      shake(0.45);
    });
    if (passed(RISE.covers)) {
      burst(beside(foe, 0, 2.4, 1.4), 9, DUST, 3, 0.18);
      shake(0.5);
    }
  };
  /** He falls in on himself, and the floor gives way under it. */
  const caves = (foe: Foe, passed: (when: number) => boolean): void => {
    const { implodes, falls, gone } = BREAKS;
    if (passed(implodes)) {
      burst([foe.x, foe.y + 1.6, foe.z], 34, EMBER, 6, 0.15);
      rings.push({ ...markOf(foe), r: 2.8 });
      shake(1.4);
    }
    for (let i = 0; i < 6; i++) if (passed(falls + i * 0.07)) burst([foe.x + Math.sin(i * 2.4) * 2.6, foe.y + 0.2, foe.z + Math.cos(i * 2.4) * 2.6], 12, DUST, 5, 0.24);
    if (passed(falls)) shake(1.8);
    if (passed(gone + 0.05)) {
      burst([foe.x, foe.y + 0.4, foe.z], 30, DUST, 5, 0.26);
      shake(0.9);
    }
  };
  /** Boxes fly off him, away from whoever stands before him, and sparks out of the place where they were. */
  const loses = (foe: Foe): void => {
    const from = [[-0.5, 3.8, -0.5, 1.9], [-0.9, 3.6, 0, 0.7], [-0.2, 4.2, -0.4, 0.6]] as const;
    for (const [i, [left, up, on, scale]] of from.entries()) {
      const [x, y, z] = beside(foe, left, up, on);
      const [side, back] = [-3 + i * 0.5 + (wave(i * 3.3) - 0.5) * 1.5, 1.4 - i * 0.6];
      const [c, s] = [Math.cos(foe.heading), Math.sin(foe.heading)];
      flung.push({ ...markOf({ x, y, z }), vx: c * side + s * back, vy: 3.2 + 1.8 * wave(i * 5.1), vz: -s * side + c * back, scale });
    }
    const [mx, my, mz] = beside(foe, -0.5, 3.8, -0.3);
    burst([mx, my, mz], 26, EMBER, 7, 0.16);
    burst([mx, my, mz], 16, CARD, 6, 0.25);
    rings.push({ ...markOf(foe), r: 2 });
    shake(1.1);
  };
  /** After the mark sparks rise out of him. */
  const smoulders = (foe: Foe): void => {
    const mark = foe.mood === "rise" || (foe.attack === "collapse" && foe.at > COLLAPSE.falls && foe.at < COLLAPSE.bursts) ? 0 : (foe.own?.phase ?? 0) * 2;
    for (let i = 0; i < mark * 6; i++) {
      const age = (dream * (0.5 + 0.2 * wave(i * 1.7)) + wave(i * 2.9)) % 1;
      const round = i * 2.4 + Math.floor(dream * (0.5 + 0.2 * wave(i * 1.7)) + wave(i * 2.9)) * 1.3;
      const [x, y, z] = beside(foe, Math.sin(round) * 0.95 + 0.15 * Math.sin(age * 7 + i), 2.9 + age * 2.6, Math.cos(round) * 0.4 + 0.15);
      const wide = 0.13 * (1 - age) * Math.min(1, age * 8);
      if (wide > 0.008) quick.box([x, y, z], [wide, wide * 1.6, wide], i % 3 ? EMBER : HOT, 1.3 * (1 - age * 0.6), [i, dream * 3 + i, 0]);
    }
  };

  return {
    draws: DRAWS,
    show({ w, k, dream: now, eye: from }) {
      eye = from;
      if (w !== world || now < dream) {
        [world, cracks, fallen, rings, flung, soon] = [w, [], [], [], [], []];
        heard.clear();
        dose.clear();
      }
      dream = now;
      for (const thing of things) thing.clear();
      dose.begin();
      for (const foe of w.foes) if (foe.who === "wrongname") {
        const at: V3 = [lerp(foe.was.x, foe.x, k), lerp(foe.was.y, foe.y, k), lerp(foe.was.z, foe.z, k)];
        if (foe.own?.form === 1 && !foe.own.between) dose.foe(foe, at, dream);
        else strikes(foe, ...at);
        // The scene in which one meets him has dust, blows and sounds of its own.
        const [name, second] = w.meet ? [null, 0] : clockOf(foe);
        const last = heard.get(foe.id);
        const since = last?.attack === name && last.at <= second ? last.at : 0;
        const passed = (when: number): boolean => when > since && when <= second;
        for (const [when, cue, loud, pace] of (name && CUES[name]) || []) if (passed(when)) sound(cue, foe, loud, pace);
        if (name === "rise") arrives(foe, passed);
        if (name === "cracks" && passed(CRACKS.bursts)) loses(foe);
        heard.set(foe.id, { attack: name, at: second });
        if (name === "breaks") caves(foe, passed);
        if (name === "shows" && passed(0.06)) burst([foe.x, foe.y + 0.8, foe.z], 40, CARD, 7, 0.2);
        if (foe.own?.form === 0 && !foe.own.between) smoulders(foe);
      }
      soon = soon.filter(([at, what]) => at > dream || void what());
      for (const zone of w.zones) {
        const { kind, x, y, z, t, warn, turn: way = 0 } = zone;
        if (kind === "wrong-crack" || kind === "wrong-crack-end") slab(zone, kind === "wrong-crack-end");
        else if (kind === "wrong-stamp") {
          if (t < warn) circle(zone, 34);
        } else if (kind === "wrong-rise") {
          if (t < warn) circle(zone, 32);
          // Boxes push up through the floor there, with embers under them, and begin to hop.
          const share = Math.min(1, t / warn);
          for (let i = 0; i < 7; i++) {
            const [round, out, scale] = [i * 2.4, i ? 0.6 + 1.2 * wave(i * 1.9) : 0, 0.7 + 0.4 * wave(i * 3.3)];
            const comes = smooth(i * 0.05, i * 0.05 + 0.3, t);
            const hop = Math.abs(Math.sin(t * (9 + i) + i)) * 0.35 * share * share;
            const [bx, bz] = [x + Math.sin(round) * out, z + Math.cos(round) * out];
            box(i, [bx, y + 0.24 * scale * (2 * comes - 1) + 0.04 + hop, bz], hop * 0.8, i * 1.3, hop * 0.5, scale);
            quick.box([bx, y + 0.03, bz], [0.62 * scale * comes, 0.03, 0.6 * scale * comes], i % 2 ? EMBER : HOT, 0.8 + 1.2 * share, [0, i * 1.3, 0]);
          }
        } else if (kind === "wrong-rain") {
          if (t < warn) circle(zone, 20);
          // Out of the dark under the ceiling, faster and faster.
          const left = Math.max(0, warn - t);
          if (left < 0.62 && t < warn) box(zone.id, [x, y + 0.26 + 14 * left * (0.5 + left), z], 0.5 * Math.sin(zone.id) * left * 4, zone.id * 1.7, left * 3 * Math.cos(zone.id), 1.9);
        } else if (kind === "wrong-line") fire(zone, x + ((zone.vx ?? 0) / 60) * k, y, z + ((zone.vz ?? 0) / 60) * k, way, LABEL.up, LABEL.up);
        else if (kind === "wrong-way" || kind === "wrong-strip") dose.zone(zone);
        else if (kind === "wrong-slant") {
          const [half, own] = [LABEL.long / 2, zone.hw ?? 1];
          const shift = half - own;
          fire(zone, x + Math.cos(way) * shift + ((zone.vx ?? 0) / 60) * k, y, z - Math.sin(way) * shift + ((zone.vz ?? 0) / 60) * k, way, LABEL.high, LABEL.low);
        }
      }
      for (const { kind, id, t, was, x, y, z, vx, vy, vz } of w.bolts) {
        if (kind === "wrong-vial") dose.bolt([lerp(was.x, x, k), lerp(was.y, y, k), lerp(was.z, z, k)], [vx, vy, vz], t, id);
        if (kind !== "wrong-box" && kind !== "wrong-crate") continue;
        const large = kind === "wrong-crate";
        const at: V3 = [lerp(was.x, x, k), lerp(was.y, y, k), lerp(was.z, z, k)];
        const way = Math.atan2(vx, vz);
        turn.setFromEuler(large ? new THREE.Euler(t * 5, way, Math.PI / 2, "YXZ") : new THREE.Euler(t * 8.5, way, 0.3 * Math.sin(id), "YXZ"));
        (large ? crate : thrown).put(place.compose(spot.set(...at), turn, size.setScalar((large ? 1 : 1.4) * lerp(0.55, 1, clear(at, 1)))));
        // Where it comes down, filling until it does.
        const [floor, drop] = [w.hero.y, vz === 0 && vx === 0 ? 0 : THROWS.weight];
        const left = drop > 0 ? (vy + Math.sqrt(Math.max(0, vy * vy + 2 * drop * (y - floor)))) / drop : 0;
        if (left > 0.02) circle({ ...spotOf([x + vx * left, floor, z + vz * left]), r: large ? 0.95 : 0.65, t, warn: t + left } as Zone, large ? 22 : 16);
        // Sparks out of its seams, and a thin red line behind it: this one hurts.
        const fast = Math.hypot(vx, vy, vz) || 1;
        const back = (far: number, aside = 0, up = 0): V3 => [at[0] - (vx / fast) * far + (vz / fast) * aside, at[1] - (vy / fast) * far + up, at[2] - (vz / fast) * far - (vx / fast) * aside];
        for (let i = 0; i < (large ? 10 : 7); i++) {
          const [on, wild] = [(t * 2.6 + i * 0.14) % 1, large ? 0.55 : 0.36];
          const wide = 0.1 * (1 - on);
          quick.box(back(0.3 + on * 1.5, (wave(i * 1.7 + id) - 0.5) * wild * 2, (wave(i * 2.9 + id) - 0.5) * wild * 2), [wide, wide, wide], i % 2 ? EMBER : HOT, 1.9 - on, [t * 9 + i, i, 0]);
        }
        for (const aside of [-1, 1]) quick.beam(back(0.25, aside * (large ? 0.4 : 0.26)), back(large ? 1.7 : 1.2, aside * 0.12), 0.05, EMBER, 1.3);
      }
      // What stays for a moment: the broken floor, boxes that lie there and fall to pieces, rings of dust, the red of his name.
      cracks = cracks.filter(({ since }) => dream - since < 1.6);
      for (const { x, y, z, turn: way, since, seed } of cracks) {
        const age = dream - since;
        const gone = 1 - smooth(1, 1.6, age);
        const [c, s] = [Math.cos(way), Math.sin(way)];
        quick.box([x, y + 0.02, z], [0.16 + 0.12 * seed, 0.02, 1.02], EMBER, 1.6 * (1 - smooth(0.1, 1.2, age)) + 0.1, [0, way + (seed - 0.5) * 0.7, 0]);
        for (let i = 0; i < 4; i++) {
          const [side, own] = [i % 2 ? 1 : -1, wave(seed * 9 + i)];
          const up = 0.16 * Math.min(1, age * 14) * gone;
          quick.box([x + c * side * (0.32 + own * 0.12) + s * (i < 2 ? -0.26 : 0.26), y + up * 0.5, z - s * side * (0.32 + own * 0.12) + c * (i < 2 ? -0.26 : 0.26)], [0.4 + own * 0.2, 0.14, 0.42 + own * 0.14], own > 0.5 ? STONE : DUST, 0, [0, way + own * 0.5, side * (0.5 + own * 0.35) * Math.min(1, age * 14) * gone]);
        }
      }
      fallen = fallen.filter(({ since }) => dream - since < 1.5);
      for (const { x, y, z, since, seed, turn: id } of fallen) {
        const age = dream - since;
        const hop = 0.22 * Math.abs(Math.sin(age * 11)) * Math.exp(-7 * age);
        const gone = smooth(1.05, 1.5, age);
        box(id, [x, y + 0.45 * (1 - gone) + hop, z], (seed - 0.5) * 0.3 + hop, id * 1.7, (seed - 0.5) * 0.5, 1.9 * (1 - gone));
      }
      flung = flung.filter(({ since }) => dream - since < 2.4);
      for (const { x, y, z, vx, vy, vz, since, seed, scale } of flung) {
        const age = dream - since;
        const floor = (world?.foes[0]?.y ?? world?.hero.y ?? 0) + 0.24 * scale;
        // Until it lands, and one low hop after that.
        const lands = (vy + Math.sqrt(vy * vy + 2 * 11 * Math.max(0, y - floor))) / 11;
        const after = age - lands;
        const [flat, gone] = [Math.min(age, lands) + (after > 0 ? 0.25 * (1 - Math.exp(-after * 4)) : 0), smooth(1.9, 2.4, age)];
        const up = after < 0 ? y + vy * age - 5.5 * age * age : floor + 0.3 * Math.abs(Math.sin(after * 9)) * Math.exp(-6 * after);
        const spin = Math.min(age, lands + 0.12);
        box(Math.round(seed * 9), [x + vx * flat, up, z + vz * flat], spin * (5 + 3 * seed) * (after > 0.12 ? 0 : 1) + (after > 0.12 ? 0.05 : 0), seed * 6 + spin, spin * 3 * (after > 0.12 ? 0 : 1), scale * (1 - gone));
      }
      rings = rings.filter(({ since }) => dream - since < 0.5);
      for (const { x, y, z, since, r } of rings) {
        const age = (dream - since) / 0.5;
        quick.hoop([x, y + 0.06, z], r * (0.6 + 1.1 * (1 - (1 - age) ** 2)), 0.24 * (1 - age), DUST, 0.55, 30);
      }
      for (const thing of things) thing.show();
      dose.done();
    },
    happen(event, w) {
      if (dose.happen(event, w, (second, what) => void soon.push([dream + second, what]))) return event.kind !== "fall";
      if (event.kind === "attack" && event.who === "wrongname") {
        const { x, y, z, attack } = event;
        const at = { x, y, z };
        if (!event.blow) {
          sound("boss-creak", at, 1.4, attack === "collapse" ? 1.35 : 0.8);
          if (attack === "hammer" || attack === "rain") sound("windup", at, 1.1, 0.62);
          if (attack === "label") sound("windup", at, 1.1, 1.2);
          return true;
        }
        const foe = w.foes.find(({ id }) => id === event.id);
        switch (attack) {
          case "hammer":
            sound("pursuer-slam", at, 1.7, 0.75);
            sound("stone", at, 1.4, 0.6);
            burst([x, y + 0.15, z], 26, DUST, 6.5, 0.14);
            burst([x, y + 0.3, z], 10, CARD, 5, 0.12);
            rings.push({ ...markOf(at), r: HAMMER.reach });
            shake(1.5);
            return true;
          case "swat":
            sound("boss-sweep", at, 1.5, 0.75);
            // Leaflets and scraps come loose from the arm that swings.
            burst([x, y + 1.3, z], 12, CARD, 4.5, 0.11, 4);
            burst([x, y + 0.1, z], 8, DUST, 4, 0.1);
            return true;
          case "collapse":
            if (foe && foe.at < COLLAPSE.lies) {
              sound("boss-fall", at, 1.4, 1.15);
              burst([x, y + 1.2, z], 20, CARD, 4, 0.13);
              shake(0.7);
            } else {
              sound("boss-up", at, 1.6, 0.85);
              sound("pursuer-slam", at, 1.3, 1);
              burst([x, y + 0.8, z], 24, CARD, 8, 0.16);
              burst([x, y + 0.5, z], 16, EMBER, 7, 0.09);
              rings.push({ ...markOf(at), r: COLLAPSE.reach });
              shake(1.4);
            }
            return true;
          case "rain":
            sound("pursuer-slam", at, 1.8, 0.6);
            burst([x, y + 0.1, z], 24, DUST, 7, 0.13);
            rings.push({ ...markOf(at), r: RAIN.stampReach });
            shake(1.6);
            return true;
          case "label":
            sound("slash", at, 1.6, 0.6);
            sound("wave", at, 1.2, 1.1);
            return true;
        }
      }
      if (event.kind === "bolt" && (event.bolt === "wrong-box" || event.bolt === "wrong-crate")) {
        const { x, y, z, what } = event;
        if (event.bolt === "wrong-crate" && what !== "thrown") {
          sound("pursuer-slam", event, 0.9, 1.25);
          burst([x, y + 0.2, z], 18, CARD, 6, 0.17);
          rings.push({ ...markOf(event), r: 1.1 });
          shake(0.6);
        }
        if (what === "thrown") sound("boss-snap", event, 1.1, 0.9);
        else {
          sound(what === "broken" ? "weak" : "stone", event, 1.1, what === "broken" ? 0.9 : 1.2);
          burst([x, y + 0.1, z], 12, CARD, 4.5, 0.12);
          burst([x, y + 0.1, z], 6, what === "broken" ? AMBER : MINT, 4, 0.08);
        }
        return true;
      }
      if (event.kind === "zone" && event.zone.startsWith("wrong-")) {
        const { x, y, z, zone } = event;
        const own = w.zones.find((one) => one.kind === zone && one.x === x && one.z === z);
        if (zone.startsWith("wrong-crack")) {
          cracks.push(markOf(event, own?.turn));
          burst([x, y + 0.2, z], 5, DUST, 4.5, 0.11);
          sound("stone", event, 0.7, 0.8);
        } else if (zone === "wrong-rain") {
          fallen.push({ ...markOf(event), turn: own?.id ?? 0 });
          burst([x, y + 0.2, z], 9, DUST, 4, 0.12);
          burst([x, y + 0.4, z], 4, CARD, 3.5, 0.1);
          sound("stone", event, 1.1, 0.75);
          shake(0.25);
        }
        return true;
      }
      return false;
    },
  };
};
