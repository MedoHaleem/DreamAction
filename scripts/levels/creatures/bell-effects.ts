import * as THREE from "three";
import type { V3 } from "../../../src/arena/banisher";
import { doingOf } from "../../../src/levels/meet";
import { ballAt, type BellOwn, DROP, hoursAt, leansAt, POUND, strokesIn, SWEEP, sweepAt, THROW, TOLL, TWELVE, WHIRL } from "../../../src/levels/foes/bell";
import { ahead, type Foe, type Spot, type Zone } from "../../../src/levels/world";
import { blend, hex, PaintMesh, type Rgb, scale, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { facet, loft, smooth } from "../../arena/creatures/rig";
import type { Effects } from "../things";
import { DEATH, plainOf, RISE, rolls } from "./bell-acts";
import { GAIT, phaseOf } from "./bell-rig";
import { pieceOf } from "./bell-shape";

/** What the Toll does to the floor and to the ear: rings of sound, marks of its fists, the hands of light, and a bell for every beat. */

const [EMBER, HOT, VIOLET, DEEP, PALE, DUST, SOOT, SPARK, GOLD, AMBER, BRONZE] = ["#ff4a22", "#ff5632", "#5a4f9c", "#2a2a5c", "#a9b6e6", "#aab2cc", "#16152a", "#ff9a78", "#ffd75e", "#ff8a14", "#b08a52"].map(hex) as [Rgb, Rgb, Rgb, Rgb, Rgb, Rgb, Rgb, Rgb, Rgb, Rgb, Rgb];
const dice = (a: number, b = 0): number => {
  const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return v - Math.floor(v);
};

// ---------- Things on the floor ----------

/**
 * One metre of a ring of sound that runs along +z: three crests one behind the other, torn along the top like water that
 * a bell has shaken. Both ends of a piece are alike, so that pieces join without a step.
 */
function crestMesh(own: number): PaintMesh {
  const mesh = new PaintMesh();
  const steps = 5;
  // Where a crest stands, how high it is, and how far its foot reaches forward and back.
  const crests = [[0.12, 0.5, 0.36, 0.2], [-0.16, 0.3, 0.12, 0.14], [-0.38, 0.17, 0.08, 0.1]] as const;
  crests.forEach(([z, high, fore, back], n) => {
    const top = (s: number): Vec3 => {
      const torn = s % steps === 0 ? 0.62 : 0.55 + 0.75 * dice(s * 3 + n, own);
      return [s / steps - 0.5, high * torn, z + 0.05 * (torn - 0.6)];
    };
    for (let s = 0; s < steps; s++) {
      const [x0, x1] = [s / steps - 0.5, (s + 1) / steps - 0.5];
      const [t0, t1] = [top(s), top(s + 1)];
      const at = (t: Vec3, x: number, k: number, foot: number): Vec3 => [x, t[1] * (1 - k), t[2] + foot * k];
      const strip = (a: Vec3, b: Vec3, c: Vec3, d: Vec3, look: { color: Rgb; glow?: number }): void => {
        facet(mesh, a, b, c, look);
        facet(mesh, a, c, d, look);
      };
      const shade = 0.75 + 0.5 * dice(s, own + n * 3);
      // In front: burning along the crest, dark below it, and a burning foot where it cuts the floor.
      const [mid0, mid1, low0, low1] = [at(t0, x0, 0.34, fore), at(t1, x1, 0.34, fore), at(t0, x0, 1, fore), at(t1, x1, 1, fore)];
      strip(mid0, mid1, t1, t0, n ? { color: scale(blend(VIOLET, EMBER, 0.55), shade) } : { color: blend(EMBER, HOT, dice(s, own)), glow: 1.1 });
      strip(low0, low1, mid1, mid0, { color: scale(blend(DEEP, n ? VIOLET : EMBER, n ? 0.6 : 0.22 + 0.2 * dice(s, 5)), shade) });
      strip([x1, 0, z - back], [x0, 0, z - back], t0, t1, { color: scale(blend(VIOLET, PALE, 0.3 - n * 0.1), shade) });
    }
  });
  return mesh;
}
/** Where a fist or the lip has struck: a star of cracks, 1 m long, with pieces of the floor turned up between them. */
function crackMesh(own: number): PaintMesh {
  const mesh = new PaintMesh();
  const rays = 9;
  for (let i = 0; i < rays; i++) {
    let a = ((i + dice(i, own) * 0.6) / rays) * Math.PI * 2;
    const far = 0.65 + 0.4 * dice(i, own + 3);
    let at: Vec3 = [Math.sin(a) * 0.1, 0.02, Math.cos(a) * 0.1];
    for (let n = 1; n <= 3; n++) {
      a += (dice(i * 5 + n, own) - 0.5) * 0.7;
      const [s, c] = [Math.sin(a), Math.cos(a)];
      const long = far / 3;
      const next: Vec3 = [at[0] + s * long, 0.02, at[2] + c * long];
      const wide = 0.05 * (1 - (n - 1) / 3);
      const thin = 0.05 * (1 - n / 3);
      const [p, q] = [[at[0] + c * wide, 0.02, at[2] - s * wide], [at[0] - c * wide, 0.02, at[2] + s * wide]] as [Vec3, Vec3];
      const [r, t] = [[next[0] + c * thin, 0.02, next[2] - s * thin], [next[0] - c * thin, 0.02, next[2] + s * thin]] as [Vec3, Vec3];
      facet(mesh, p, q, r, { color: SOOT });
      facet(mesh, q, t, r, { color: SOOT });
      at = next;
    }
    const b = ((i + 0.55) / rays) * Math.PI * 2;
    const [s, c] = [Math.sin(b), Math.cos(b)];
    const r = 0.34 + 0.16 * dice(i, own + 8);
    const [w, h] = [0.1 + 0.06 * dice(i, own + 2), 0.07 + 0.08 * dice(i, own + 5)];
    const peak: Vec3 = [s * (r + 0.05), h, c * (r + 0.05)];
    const foot: Vec3[] = [[s * (r - w) , 0, c * (r - w)], [s * r + c * w, 0, c * r - s * w], [s * (r + w), 0, c * (r + w)], [s * r - c * w, 0, c * r + s * w]];
    foot.forEach((p, n) => facet(mesh, p, foot[(n + 1) % 4]!, peak, { color: scale(blend(DEEP, DUST, 0.35 + 0.3 * dice(n, i)), 0.9) }));
  }
  return mesh;
}
/** A round shadow, 1 m to its rim. */
function shadowMesh(): PaintMesh {
  const mesh = new PaintMesh();
  const round = (r: number, y: number): Vec3[] => Array.from({ length: 24 }, (_, i): Vec3 => [Math.sin((i / 24) * Math.PI * 2) * r, y, Math.cos((i / 24) * Math.PI * 2) * r]);
  loft(mesh, [round(1, 0.004), round(0.9, 0.016), round(0.5, 0.018), round(0.12, 0.018)], (r) => ({ color: scale(SOOT, 1 - r * 0.15) }), "last");
  return mesh;
}
/** A hand of the dial, 1 m from end to end and 1 m wide as a whole, so that it can be drawn out to the zone that hurts. */
function handMesh(): PaintMesh {
  const mesh = new PaintMesh();
  const line: readonly (readonly [z: number, half: number])[] = [[-0.5, 0.5], [-0.42, 0.34], [-0.1, 0.42], [0.22, 0.5], [0.3, 0.3], [0.4, 0.5], [0.5, 0.06]];
  for (let i = 0; i < line.length - 1; i++) {
    const [[z0, w0], [z1, w1]] = [line[i]!, line[i + 1]!];
    for (const side of [1, -1]) {
      const [a, b] = [[0, 0.09, z0], [0, 0.09, z1]] as [Vec3, Vec3];
      const [c, d] = [[side * w1, 0.012, z1], [side * w0, 0.012, z0]] as [Vec3, Vec3];
      const look = { color: side > 0 ? EMBER : blend(EMBER, HOT, 0.6), glow: 1.15 };
      if (side > 0) {
        facet(mesh, a, b, c, look);
        facet(mesh, a, c, d, look);
      } else {
        facet(mesh, a, c, b, look);
        facet(mesh, a, d, c, look);
      }
    }
  }
  return mesh;
}

/** A piece of the floor, or of the bell, as large as a fist. */
function chipMesh(own: number): PaintMesh {
  const mesh = new PaintMesh();
  const at = (i: number, x: number, y: number, z: number): Vec3 => [x * (0.7 + 0.6 * dice(i, own)), y * (0.7 + 0.6 * dice(i, own + 1)), z * (0.7 + 0.6 * dice(i, own + 2))];
  const [top, low] = [at(0, 0.02, 0.09, 0), at(1, 0, -0.08, 0.02)];
  const round = [at(2, 0.13, 0.02, 0.02), at(3, 0.02, 0, 0.12), at(4, -0.12, 0.03, 0.03), at(5, -0.03, -0.02, -0.11)];
  round.forEach((p, i) => {
    const q = round[(i + 1) % 4]!;
    facet(mesh, q, p, top, { color: scale(blend(DUST, VIOLET, 0.35), 0.7 + 0.5 * dice(i, own + 4)) });
    facet(mesh, p, q, low, { color: scale(blend(DEEP, VIOLET, 0.4), 0.8 + 0.4 * dice(i, own + 5)) });
  });
  return mesh;
}
/** A metre of the furrow that the iron ball ploughs: a dark cut with the floor turned up on both sides. */
function furrowMesh(): PaintMesh {
  const mesh = new PaintMesh();
  const steps = 4;
  const edge = (s: number, side: number): number => side * (0.17 + (s % steps === 0 ? 0 : 0.07 * (dice(s, side + 3) - 0.5)));
  for (let s = 0; s < steps; s++) {
    const [z0, z1] = [s / steps, (s + 1) / steps];
    const [a0, a1, b0, b1] = [edge(s, -1), edge(s + 1, -1), edge(s, 1), edge(s + 1, 1)];
    facet(mesh, [a0, 0.012, z0], [b1, 0.012, z1], [b0, 0.012, z0], { color: SOOT });
    facet(mesh, [a0, 0.012, z0], [a1, 0.012, z1], [b1, 0.012, z1], { color: SOOT });
    for (const side of [-1, 1]) {
      const [e0, e1] = side < 0 ? [a0, a1] : [b0, b1];
      const middle = (z0 + z1) / 2;
      const peak: Vec3 = [(e0 + e1) / 2 + side * 0.05, 0.05 + 0.06 * dice(s, side + 8), middle];
      const foot: Vec3[] = side > 0 ? [[e0, 0, z0], [e1, 0, z1], [e1 + 0.13, 0, middle]] : [[e1, 0, z1], [e0, 0, z0], [e0 - 0.13, 0, middle]];
      foot.forEach((p, n) => facet(mesh, p, foot[(n + 1) % 3]!, peak, { color: scale(blend(DEEP, DUST, 0.35 + 0.3 * dice(n, s)), 0.9) }));
    }
  }
  return mesh;
}

/** Stones that are in the air, or have come to rest. */
interface Chip { at: [number, number, number]; v: [number, number, number]; turn: number; spin: number; size: number; floor: number; t: number; which: number }
/** A large piece that has come off it: it flies off to one side, bounces once, and stays lying there for the rest of the fight. */
interface Relic { which: 0 | 1; from: Spot; to: Spot; heading: number; t: number }
const FLIES = 0.85;
const HOPS = 0.3;
interface Furrow extends Spot { t: number; heading: number }
interface Scar extends Spot { t: number; r: number; turn: number; which: number }

export const effects: Effects = (kit) => {
  const { quick } = kit;
  const crests = [kit.thing(crestMesh(1), 60), kit.thing(crestMesh(2), 60)];
  const cracks = [kit.thing(crackMesh(1), 6), kit.thing(crackMesh(2), 6)];
  const shadow = kit.thing(shadowMesh(), 2);
  const hands = kit.thing(handMesh(), TWELVE.hands);
  const chips = [kit.thing(chipMesh(1), 40), kit.thing(chipMesh(2), 40)];
  const furrow = kit.thing(furrowMesh(), 24);
  const pieces = [kit.thing(pieceOf("endR"), 2), kit.thing(pieceOf("shard"), 2)] as const;
  const things = [...chips, ...pieces, furrow, ...crests, ...cracks, shadow, hands];
  const [place, turn, spin, size, pos] = [new THREE.Matrix4(), new THREE.Euler(0, 0, 0, "YXZ"), new THREE.Quaternion(), new THREE.Vector3(), new THREE.Vector3()];
  const put = (at: Spot, up: number, heading: number, wide: number, high: number, long: number): THREE.Matrix4 =>
    place.compose(pos.set(at.x, at.y + up, at.z), spin.setFromEuler(turn.set(0, heading, 0)), size.set(wide, high, long));

  let scars: Scar[] = [];
  let stones: Chip[] = [];
  let furrows: Furrow[] = [];
  let relics: Relic[] = [];
  let before = 0;
  let later: { t: number; run: () => void }[] = [];
  const known = new Map<number, { act: string; t: number; round: number }>();
  let sings = 0;
  const scar = (at: Spot, r: number): void => {
    scars = [...scars.slice(-9), { x: at.x, y: at.y, z: at.z, t: 0, r, turn: Math.random() * 6, which: scars.length % 2 }];
  };
  /** Breaks `count` pieces out of the floor, `r` from the middle: they fly outwards, bounce once or twice and lie there. */
  const breaks = (at: Spot, r: number, count: number, fast: number): void => {
    for (let i = 0; i < count; i++) {
      const a = ((i + Math.random()) / count) * Math.PI * 2;
      const out = fast * (0.4 + 0.6 * Math.random());
      stones.push({ at: [at.x + Math.sin(a) * r, at.y + 0.1, at.z + Math.cos(a) * r], v: [Math.sin(a) * out, 2.4 + 3.2 * Math.random(), Math.cos(a) * out], turn: Math.random() * 6, spin: 4 + 9 * Math.random(), size: 0.6 + 1.1 * Math.random() ** 2, floor: at.y, t: 0, which: i % 2 });
    }
    stones = stones.slice(-76);
  };
  const dust = (at: Spot, r: number, count: number, fast: number): void => {
    for (let i = 0; i < 10; i++) kit.burst([at.x + Math.sin(i * 0.628) * r, at.y + 0.1, at.z + Math.cos(i * 0.628) * r], Math.ceil(count / 10), DUST, fast, 0.13);
  };
  /** What a relic looks like at its second: tumbling until it lies flat, the yoke on its side and the bronze on its face. */
  const lies = ({ which, from, to, heading, t }: Relic): void => {
    const [fly, hop] = [Math.min(1, t / FLIES), Math.max(0, Math.min(1, (t - FLIES) / HOPS))];
    const rest = which ? 0.1 : 0.23;
    const up = fly < 1 ? from.y + (to.y + rest - from.y) * fly + 4 * 1.5 * fly * (1 - fly) : to.y + rest + 4 * 0.22 * hop * (1 - hop);
    const tumbles = 1 - Math.min(1, t / (FLIES + HOPS));
    const go = 0.86 * fly + 0.14 * hop;
    const small = 1 - smooth(38, 40, t);
    pieces[which].put(place.compose(
      pos.set(from.x + (to.x - from.x) * go, up, from.z + (to.z - from.z) * go),
      spin.setFromEuler(which ? turn.set(-1.52 + 7.2 * tumbles, heading, 1.4 * tumbles) : turn.set(2.2 * tumbles, heading + 0.5, 0.06 + 6.9 * tumbles)), size.setScalar(small)));
  };
  const ring = (at: Spot, loud: number, pace: number): void => kit.sound("clock-bell", at, loud, pace);
  const lands = (at: Spot): void => {
    ring(at, 2.4, 0.5);
    kit.sound("boss-land", at, 2, 0.7);
    kit.sound("stone", at, 1.4, 0.6);
    scar(at, 2.6);
    breaks(at, 1.35, 18, 4.2);
    dust(at, 1.35, 50, 7);
    kit.shake(2);
  };

  const slumps = (foe: Foe): void => {
    kit.sound("boss-slump", foe, 1.8, 0.7);
    dust(ahead(foe, 1.4), 0.8, 20, 3);
    kit.shake(0.8);
  };
  /** What is heard and seen at a second of an act, besides the blows of the rules. */
  const cues: Readonly<Record<string, readonly (readonly [number, (foe: Foe) => void])[]>> = {
    rise: [
      [0.05, (foe) => kit.sound("boss-whirl", foe, 2, 0.5)],
      [RISE.lands, lands],
      [1.34, (foe) => kit.sound("boss-up", foe, 1.2, 0.7)],
      [1.8, (foe) => kit.sound("stone", foe, 1.6, 0.5)],
      [RISE.peals, (foe) => {
        ring(foe, 2.2, 0.45);
        dust(foe, 1.1, 30, 4);
        kit.shake(1.2);
        for (const side of [1, -1]) {
          const from = ahead(foe, 0.2, side * 0.8, 3.2);
          kit.burst([from.x, from.y, from.z], 14, BRONZE, 2.8, 0.08);
        }
      }],
      [RISE.claps, (foe) => {
        const at = ahead(foe, 2.0, 0, 1.4);
        kit.burst([at.x, at.y, at.z], 26, SPARK, 6, 0.07);
        kit.burst([at.x, at.y, at.z], 14, DUST, 3.5, 0.13);
        kit.sound("pursuer-slam", at, 2, 0.8);
        kit.sound("stone", at, 1.6, 0.7);
        kit.shake(0.9);
      }],
    ],
    toll: [[0.3, (foe) => kit.sound("boss-creak", foe, 1.4, 0.7)], [TOLL.rings[1] - 0.7, (foe) => kit.sound("boss-creak", foe, 1.4, 0.65)], [TOLL.rings[1] + 1.2, (foe) => kit.sound("clock-bell", foe, 0.5, 0.9)]],
    pound: [
      ...POUND.blows.map(({ at }) => [at - 0.3, (foe: Foe): void => kit.sound("boss-sweep", foe, 1.2, 0.8)] as const),
      [3.14, (foe) => kit.sound("stone", foe, 1.5, 0.75)],
      [4.1, (foe) => kit.sound("boss-creak", foe, 0.8, 0.8)],
    ],
    breaks: [
      [0.2, (foe) => kit.sound("boss-creak", foe, 1.8, 0.5)],
      [1.2, (foe) => {
        for (const side of [1, -1]) {
          const at = ahead(foe, 2, side * 1.35);
          scar(at, 1.2);
          breaks(at, 0.3, 6, 3);
          dust(at, 0.3, 10, 4);
        }
        kit.sound("pursuer-slam", foe, 2, 0.7);
        ring(foe, 1.4, 0.62);
        kit.shake(1.2);
      }],
    ],
    breaks2: [
      [0.2, (foe) => kit.sound("boss-snap", foe, 1.4, 0.6)],
      [1.0, (foe) => kit.sound("boss-creak", foe, 1.6, 0.5)],
      [1.42, (foe) => ring(foe, 1.2, 0.55)],
    ],
    drop: [
      [0.5, (foe) => kit.sound("boss-creak", foe, 1.6, 0.6)],
      [DROP.leaps, (foe) => {
        kit.sound("boss-up", foe, 1.8, 0.7);
        dust(foe, 0.7, 20, 5);
        kit.shake(0.6);
      }],
      [1.55, (foe) => kit.sound("boss-whirl", foe, 1.6, 0.6)],
      [2.9, (foe) => kit.sound("boss-creak", foe, 1.4, 0.55)],
      [3.24, (foe) => {
        kit.sound("clock-bell", foe, 1, 0.7);
        dust(foe, 1.3, 10, 3);
        kit.shake(0.5);
      }],
      [3.7, (foe) => kit.sound("boss-creak", foe, 1.6, 0.65)],
      [4.8, (foe) => kit.sound("pursuer-step", foe, 1.6, 0.6)],
    ],
    clapper: [
      [0.5, (foe) => kit.sound("boss-strings", foe, 1.4, 0.6)],
      [THROW.there, (foe) => {
        const at = ahead(foe, THROW.far);
        furrows = [...furrows.slice(-3), { x: foe.x, y: foe.y, z: foe.z, heading: foe.heading, t: 0 }];
        kit.sound("stone", at, 2, 0.6);
        kit.sound("boss-snare", foe, 1.2, 0.8);
        kit.burst([at.x, at.y + 0.2, at.z], 16, SPARK, 5, 0.07);
        scar(at, 1.1);
        breaks(at, 0.3, 6, 3);
        kit.shake(0.5);
      }],
      [1.6, (foe) => kit.sound("boss-creak", foe, 1.4, 1.2)],
      [2.74, (foe) => {
        ring(foe, 1.3, 0.75);
        kit.shake(0.5);
      }],
    ],
    sweep: [[0.3, (foe) => kit.sound("stone", foe, 1.4, 0.5)], [0.5, (foe) => kit.sound("boss-creak", foe, 1.4, 0.8)], [1.45, (foe) => kit.sound("boss-sweep", foe, 1.6, 0.6)], [2.2, (foe) => kit.sound("clock-bell", foe, 0.6, 1.1)]],
    twelve: [
      [0.7, (foe) => kit.sound("boss-up", foe, 1.6, 0.6)],
      [TWELVE.first + (TWELVE.strokes - 1) * TWELVE.every + 0.86, slumps],
    ],
    // Four strokes fewer.
    twelve3: [
      [0.7, (foe) => kit.sound("boss-up", foe, 1.6, 0.6)],
      [TWELVE.first + (strokesIn(2) - 1) * TWELVE.every + 0.86, slumps],
    ],
    stagger: [
      [0.02, (foe) => kit.sound("boss-snap", foe, 1.6, 0.7)],
      [0.66, (foe) => {
        ring(foe, 1.6, 0.62);
        dust(foe, 1.3, 30, 4);
        kit.shake(1.1);
      }],
      [1.95, (foe) => kit.sound("stone", foe, 1.4, 0.5)],
    ],
  };

  // ---------- Its dangers, with their true outlines ----------

  let eye: V3 = [0, 0, 0];
  const outline = (zone: Zone, clock: number, r: number): number => {
    const near = Math.min(1, zone.t / Math.max(0.01, zone.warn));
    const glow = 0.8 + near * 1.1 + (near > 0.72 ? 0.4 * Math.sin(clock * 45) : 0);
    quick.hoop([zone.x, zone.y + 0.03, zone.z], r, 0.1, EMBER, glow, Math.min(40, Math.ceil(r * 12)));
    return near;
  };
  const drawn: Readonly<Record<string, (zone: Zone, clock: number, foe: Foe | undefined) => void>> = {
    "bell-ring"(zone) {
      const left = zone.warn + zone.lasts - zone.t;
      const [r, inner] = [zone.r!, Math.max(0.1, zone.inner!)];
      const middle = (r + inner) / 2;
      const count = Math.min(56, Math.max(10, Math.round((Math.PI * 2 * middle) / 1.5)));
      const each = (Math.PI * 2 * middle) / count;
      const high = smooth(0, 0.12, zone.t) * (0.35 + 0.65 * smooth(0, 0.5, left)) * 1.25;
      for (let i = 0; i < count; i++) {
        const a = ((i + 0.5) / count) * Math.PI * 2;
        const at = { x: zone.x + Math.sin(a) * middle, y: zone.y, z: zone.z + Math.cos(a) * middle };
        crests[i % 2]!.put(put(at, 0, a, each * 1.03, high, r - inner));
      }
      quick.hoop([zone.x, zone.y + 0.03, zone.z], r, 0.08, EMBER, 1.7, Math.min(44, Math.ceil(r * 8)));
      quick.hoop([zone.x, zone.y + 0.03, zone.z], inner, 0.05, HOT, 0.9, Math.min(36, 8 + Math.ceil(inner * 5)));
    },
    "bell-fist"(zone, clock) {
      const near = outline(zone, clock, zone.r!);
      quick.hoop([zone.x, zone.y + 0.03, zone.z], zone.r! * near, 0.07, HOT, 1 + near * 0.6, 20);
      // Four knuckles, pressed into the floor before the fist is there.
      for (let i = 0; i < 4; i++) quick.box([zone.x, zone.y + 0.025, zone.z], [0.1 + 0.1 * near, 0.02, zone.r! * near * 0.9], EMBER, 0.5 + near * 0.7, [0, (i / 4) * Math.PI + 0.4, 0]);
    },
    "bell-shadow"(zone, clock) {
      const near = outline(zone, clock, zone.r!);
      shadow.at(zone.x, zone.y + 0.012, zone.z, 0, zone.r! * (0.35 + 0.65 * near));
      // Its own mouth, seen from below: the rim comes nearer until it is as wide as the outline.
      quick.hoop([zone.x, zone.y + 0.05, zone.z], zone.r! * near, 0.09, HOT, 0.9 + near, 26);
      // The lip itself, where he can see it: it hangs around him over his head, and is at the floor when the bell is.
      const falls = Math.max(0, Math.min(1, (DROP.lands - zone.warn + zone.t - DROP.locks) / (DROP.lands - DROP.locks)));
      const [up, glow] = [2.4 * (1 - falls ** 1.5), (0.75 + falls) * smooth(0, 0.2, zone.t)];
      if (glow < 0.3) return;
      const at = zone.y + 0.06 + up;
      // It sinks past the camera behind him: the nearer to the eye, the thinner, or it would hide the bell.
      for (let i = 0; i < 24; i++) {
        const a = ((i + 0.5) / 24) * Math.PI * 2;
        const [x, z] = [zone.x + Math.sin(a) * zone.r!, zone.z + Math.cos(a) * zone.r!];
        const thin = smooth(0.9, 3.2, Math.hypot(x - eye[0], at - eye[1], z - eye[2]));
        if (thin < 0.05) continue;
        quick.hoop([zone.x, at, zone.z], zone.r!, 0.1 * thin, falls > 0 ? HOT : EMBER, glow, 1, a - Math.PI / 24, a + Math.PI / 24);
        if (i % 3 === 1) quick.beam([x, at, z], [x, at + 0.34 + 0.4 * falls, z], 0.07 * thin, EMBER, glow);
      }
    },
    "bell-line"(zone, clock, foe) {
      const near = Math.min(1, zone.t / zone.warn);
      const at = THROW.locks + zone.t;
      const back = at > THROW.there;
      const [c, s] = [Math.cos(zone.turn!), Math.sin(zone.turn!)];
      const on = (x: number, z: number): V3 => [zone.x + x * c + z * s, zone.y + 0.03, zone.z - x * s + z * c];
      const [hw, hd] = [zone.hw!, zone.hd!];
      const long = -hd + 2 * hd * smooth(0, 0.6, near);
      // Whatever goes out here grows thinner, not darker.
      const fades = 1 - smooth(THROW.home - 0.15, THROW.home, at);
      for (const side of [-1, 1]) quick.beam(on(side * hw, -hd), on(side * hw, long), 0.08 * fades, EMBER, 0.8 + near);
      quick.beam(on(-hw, long), on(hw, long), 0.08 * fades, EMBER, 0.8 + near);
      // Arrows run the way that the ball will take: out, and as soon as it lies there, back again.
      const beats = back ? 1 - (((at - THROW.there) * 2.2) % 1) : (zone.t * 2.2) % 1;
      for (let i = 0; i < 6; i++) {
        const z = -hd + ((i + beats) / 6) * 2 * hd;
        if (z > long) continue;
        for (const side of [-1, 1]) quick.beam(on(side * hw * 0.7, z - (back ? -0.45 : 0.45)), on(0, z), 0.07 * fades, HOT, 0.5 + near * 0.9 + 0.2 * Math.sin(clock * 20));
      }
      const ball = ballAt(at);
      if (ball && foe && (at < THROW.there || at > THROW.back)) {
        const [x, y, z] = on(0, ball.ahead - (THROW.near + THROW.far) / 2 - 0.2);
        if (Math.random() < 0.8) kit.burst([x, y + 0.08, z], 2, Math.random() < 0.4 ? SPARK : DUST, 2.4, 0.08);
      }
    },
    "bell-sweep"(zone, clock, foe) {
      const near = outline(zone, clock, zone.r!);
      if (!foe) return;
      const at = SWEEP.from - zone.warn + zone.t;
      const { twist, spin: turned } = sweepAt(at);
      const y = zone.y + 0.04;
      if (at < SWEEP.from) {
        // Both halves fill the way that the arms will go.
        for (const half of [0, 1]) {
          const from = foe.heading + half * Math.PI + Math.PI / 2 - 0.8;
          quick.hoop([zone.x, y, zone.z], zone.r! * 0.72, 0.14, HOT, 0.8 + near, 22, from, from + Math.PI * near);
          quick.beam([zone.x, y, zone.z], [zone.x + Math.sin(from) * zone.r!, y, zone.z + Math.cos(from) * zone.r!], 0.07, EMBER, 0.7 + near);
        }
        return;
      }
      // The air behind the fists.
      const fast = smooth(SWEEP.from, SWEEP.from + 0.25, at) * (1 - smooth(SWEEP.to - 0.2, SWEEP.to, at));
      for (const half of [0, 1]) {
        const hand = foe.heading + twist + turned + Math.PI / 2 + half * Math.PI;
        // While they are still too weak to shine they would be black.
        if (fast > 0.15 && at < SWEEP.to - 0.05) for (let i = 0; i < 3; i++) quick.hoop([zone.x, zone.y + 0.7 + i * 0.28, zone.z], zone.r! - 0.25 - i * 0.5, 0.1 - i * 0.02, i ? HOT : EMBER, 0.8 + 0.9 * fast, 8, hand - (1.1 - i * 0.25) * fast, hand - 0.12);
        if (Math.random() < 0.7) kit.burst([zone.x + Math.sin(hand) * 3.7, y + 0.1, zone.z + Math.cos(hand) * 3.7], 2, DUST, 3, 0.1);
      }
    },
    "bell-hand"(zone, clock) {
      const near = Math.min(1, zone.t / zone.warn);
      const on = zone.t >= zone.warn;
      const [c, s] = [Math.cos(zone.turn!), Math.sin(zone.turn!)];
      const [hw, hd] = [zone.hw!, zone.hd!];
      const at = (x: number, z: number): V3 => [zone.x + x * c + z * s, zone.y + 0.03, zone.z - x * s + z * c];
      const past = (zone.t - zone.warn) / TWELVE.every;
      const struck = on ? Math.exp(-(past - Math.floor(past)) * 5) : 0;
      const ends = 1 - smooth(zone.warn + zone.lasts - 0.2, zone.warn + zone.lasts, zone.t);
      const glow = (on ? 1.2 + struck : 0.6 + near * 0.9 + (near > 0.75 ? 0.3 * Math.sin(clock * 45) : 0)) * ends;
      for (const side of [-1, 1]) quick.beam(at(side * hw, -hd), at(side * hw, hd), 0.05, EMBER, glow);
      quick.beam(at(-hw, hd), at(hw, hd), 0.05, EMBER, glow);
      const long = 2 * hd * (on ? 1 : near);
      const [x, , z] = at(0, -hd + long / 2);
      hands.put(put({ x, y: zone.y, z }, 0.01, zone.turn!, hw * 2 * (on ? 0.94 : 0.5), (on ? 1 + struck * 1.5 : 0.4) * ends, long), struck * 0.2);
    },
  };

  /** The way through the twelve strokes: gold arrows on the floor, in the gap that goes on, pointing where it will be next. */
  const leads = (foe: Foe<BellOwn>, clock: number): void => {
    const { at, own } = foe;
    const [from, to] = [0.45, TWELVE.first + strokesIn(own.phase) * TWELVE.every - 0.3];
    // They swing round before the gap does.
    const leans = own.turns * leansAt(at, own.phase);
    if (!own.laid.length || at < from || at > to) return;
    const seen = smooth(from, from + 0.3, at) * (1 - smooth(to - 0.3, to, at));
    const gap = own.gap + own.turns * hoursAt(at, own.phase) * TWELVE.step * (Math.PI / 6);
    for (const r of [3.2, 5.6, 8, 10.4]) {
      for (let n = 0; n < 2; n++) {
        const a = gap + leans * (n * 0.75 - 0.4 + ((clock * 0.8) % 1) * 0.3) * (1.5 / r + 0.1);
        const tip: V3 = [foe.x + Math.sin(a) * r, foe.y + 0.035, foe.z + Math.cos(a) * r];
        for (const side of [-1, 1]) {
          const [b, q] = [a - (leans * 0.34) / r, r + side * 0.3];
          quick.beam([foe.x + Math.sin(b) * q, foe.y + 0.035, foe.z + Math.cos(b) * q], tip, 0.07 * seen, GOLD, 0.55 + 0.35 * n);
        }
      }
    }
  };

  return {
    draws: Object.keys(drawn),
    show({ w, clock, dt, eye: from }) {
      eye = from;
      for (const thing of things) thing.clear();
      later = later.filter((one) => {
        one.t -= dt;
        if (one.t <= 0) one.run();
        return one.t > 0;
      });
      for (const foe of w.foes) {
        if (foe.who !== "bell") continue;
        const { act, t } = doingOf(foe, w);
        const { name } = plainOf(act, t ?? 0);
        const last = known.get(foe.id);
        if (t !== null) {
          const from = last?.act === act && last.t <= t ? last.t : -1;
          for (const [at, run] of cues[act] ?? cues[name] ?? []) if (at > from && at <= t) run(foe);
          // Stone grinds on stone for as long as it spins on one foot.
          if (name === "sweep" && t > SWEEP.from && t < SWEEP.to && Math.random() < 0.6) kit.burst([foe.x, foe.y + 0.08, foe.z], 2, SPARK, 3, 0.05);
        }
        // It comes down out of the dark: first its shadow, then the bell.
        if (name === "rise" && t !== null && t < RISE.lands) shadow.at(foe.x, foe.y + 0.012, foe.z, 0, 0.3 + 1.2 * (t / RISE.lands) ** 1.5);
        // Its fists are dragged apart over the stone.
        if (name === "pound" && t !== null && t > 3.14 && t < 3.6 && Math.random() < 0.7) for (const side of [1, -1]) {
          const at = ahead(foe, 2.3 - (t - 3.14) * 1.6, side * (0.6 + smooth(3.12, 3.6, t) * 0.9));
          kit.burst([at.x, at.y + 0.08, at.z], 2, Math.random() < 0.4 ? SPARK : DUST, 2.6, 0.07);
        }
        // From the first mark on, light drips out of the crack.
        const { phase } = foe.own as BellOwn;
        if (phase > 0 && foe.mood !== "rise" && Math.random() < dt * 7 * phase) {
          const at = ahead(foe, 1.05, (Math.random() - 0.5) * 0.9, 1.35 + Math.random() * 0.8);
          kit.burst([at.x, at.y, at.z], 1 + phase, AMBER, 1.2, 0.055);
        }
        if (name === "twelve") leads(foe as Foe<BellOwn>, clock);
        // A little dust under each foot as it comes down.
        const round = phaseOf(foe.way);
        for (const [side, down] of [[1, 0], [-1, 0.5]] as const) {
          const past = (v: number): number => v - down - Math.floor(v - down);
          if (name === "walk" && last && past(round) < 0.3 && past(last.round) > 0.6) {
            const on = ahead(foe, GAIT.lands, side * 0.6);
            kit.burst([on.x, on.y + 0.05, on.z], 4, DUST, 1.8, 0.09);
          }
        }
        known.set(foe.id, { act, t: t ?? 0, round });
      }
      // A new fight begins on a clean floor.
      if (w.time < before) relics = [];
      before = w.time;
      relics = relics.filter((one) => (one.t += dt) < 40);
      for (const one of relics) {
        if (one.t >= FLIES && one.t - dt < FLIES) {
          kit.sound(one.which ? "clock-bell" : "pursuer-slam", one.to, one.which ? 1.5 : 1.2, one.which ? 1.15 : 1.3);
          dust(one.to, 0.3, 20, 3);
          breaks(one.to, 0.3, 4, 2.4);
          kit.shake(0.4);
        }
        lies(one);
      }
      stones = stones.filter((one) => (one.t += dt) < 3.4);
      for (const one of stones) {
        const { at, v, size: big, floor } = one;
        const rest = floor + 0.05 * big;
        if (at[1] > rest || v[1] > 0) {
          v[1] -= 12 * dt;
          for (const n of [0, 1, 2] as const) at[n] += v[n] * dt;
          one.turn += one.spin * dt;
          if (at[1] <= rest) {
            at[1] = rest;
            if (v[1] < -1.6) [v[0], v[1], v[2], one.spin] = [v[0] * 0.5, -v[1] * 0.32, v[2] * 0.5, one.spin * 0.5];
            else v.fill(0);
          }
        }
        const left = 1 - smooth(2.6, 3.4, one.t);
        chips[one.which]!.put(place.compose(pos.set(...at), spin.setFromEuler(turn.set(one.turn, one.turn * 0.7, 0)), size.setScalar(big * left)));
      }
      furrows = furrows.filter((one) => (one.t += dt) < 4.5);
      for (const { x, y, z, heading, t } of furrows) {
        for (let n = 0; n < 4; n++) {
          const on = THROW.far - 3.7 + n * 0.95;
          furrow.put(put({ x: x + Math.sin(heading) * on, y, z: z + Math.cos(heading) * on }, 0.004, heading, 0.7 + 0.12 * n, 1 - smooth(2.6, 4.5, t), 0.96));
        }
      }
      for (const zone of w.zones) drawn[zone.kind]?.(zone, clock, w.foes.find(({ id }) => id === zone.by));
      scars = scars.filter((one) => (one.t += dt) < 5);
      for (const { x, y, z, t, r, turn: heading, which } of scars) cracks[which]!.put(put({ x, y, z }, 0.005, heading, r * smooth(-0.05, 0.08, t), 1 - smooth(3, 5, t), r * smooth(-0.05, 0.08, t) * (1 - 0.9 * smooth(3.6, 5, t))));
      for (const thing of things) thing.show();
    },
    happen(event, w) {
      if (event.kind === "shot") {
        const marks = [event, ...event.more];
        const mark = marks.find(({ id, hit }) => id !== null && hit !== "air" && hit !== "stone" && w.foes.find((foe) => foe.id === id)?.who === "bell");
        if (!mark) return;
        const [x, y, z] = mark.to;
        // The crack sings, up a chime of five notes; bronze only clanks.
        if (mark.hit === "weak") kit.sound("clock-bell", { x, y, z }, 0.55, [1.5, 1.69, 1.89, 2.25, 2.52][sings++ % 5]);
        else kit.sound("clock-tick", { x, y, z }, 0.7, 0.55);
        return;
      }
      if (event.kind === "piece" && event.who === "bell") {
        // The iron springs, the amber flies out of it, and its own weight tears the bell round: it groans once about itself.
        const foe = w.foes.find(({ id }) => id === event.id);
        ring(event, 1.7, 0.75);
        kit.sound("boss-snap", event, 1.8, 0.7);
        kit.burst([event.x, event.y, event.z], 26, AMBER, 7, 0.1);
        kit.burst([event.x, event.y, event.z], 14, DUST, 4, 0.12);
        if (foe) {
          const at = { x: foe.x, y: foe.y, z: foe.z };
          later.push({ t: 0.12, run: () => dust(at, 1.3, 26, 5) }, { t: WHIRL.takes, run: () => { ring(at, 1.1, 0.62); breaks(at, 1.2, 8, 3); } });
        }
        return;
      }
      if (event.kind === "own" && event.what === "bell-mark") {
        ring(event, 2.2, 0.4);
        kit.sound("boss-snap", event, 1.8, 0.5);
        kit.shake(1.8);
        const foe = w.foes.find(({ who }) => who === "bell");
        if (!foe) return true;
        const last = (foe.own as BellOwn).phase > 1;
        const from = last ? ahead(foe, 1.35, -0.35, 1) : ahead(foe, 0, -0.93, 3.9);
        // Never where he has to walk: to its right and a little behind.
        const to = last ? ahead(foe, 1.7, -2.5) : ahead(foe, -0.9, -2.9);
        relics.push({ which: last ? 1 : 0, from, to, heading: foe.heading, t: 0 });
        const crack = ahead(foe, 1.15, -0.05, 1.9);
        kit.burst([crack.x, crack.y, crack.z], 30, AMBER, 6, 0.09);
        kit.burst([from.x, from.y, from.z], 24, last ? BRONZE : DUST, 5, 0.12);
        if (last) {
          scar(ahead(foe, 0.9), 2.2);
          breaks(ahead(foe, 0.9), 0.9, 12, 4);
          dust(ahead(foe, 0.9), 0.9, 30, 5);
        }
        return true;
      }
      if (event.kind === "fall" && event.who === "bell") {
        const at = { x: event.x, y: event.y, z: event.z };
        const side = { x: event.x + Math.cos(event.heading) * 1.6, y: event.y, z: event.z - Math.sin(event.heading) * 1.6 };
        const fist = ahead({ ...at, heading: event.heading }, 1.9, 1.6);
        later.push(
          { t: 0.5, run: () => ring(at, 1.2, 0.6) },
          { t: 0.95, run: () => ring(at, 1.4, 0.55) },
          { t: 1.3, run: () => { kit.sound("boss-slump", at, 2, 0.6); dust(at, 1.2, 30, 4); kit.shake(1.2); } },
          { t: DEATH.falls, run: () => { ring(side, 2.4, 0.38); kit.sound("boss-land", side, 2, 0.6); scar(side, 2.4); breaks(side, 1.2, 16, 3.5); dust(side, 1.5, 50, 6); kit.shake(2.2); } },
          // The arm that comes down last, dull and without an echo.
          { t: DEATH.arm, run: () => { kit.sound("stone", fist, 1.8, 0.45); kit.sound("pursuer-slam", fist, 0.9, 0.5); dust(fist, 0.4, 20, 2.6); kit.shake(0.5); } },
          // And the ball, which rolls on by itself until it lies still.
          ...[0.02, 0.21, 0.63].map((after) => ({ t: DEATH.falls + after, run: (): void => kit.sound("clock-tick", at, 1.6 - after, 0.45 + after * 0.2) })),
          { t: DEATH.rests, run: () => {
            const { left, ahead: forth } = rolls(DEATH.rests)!;
            ring(ahead({ ...at, heading: event.heading }, forth, left), 0.5, 1.2);
          } },
        );
        return;
      }
      if (event.kind !== "attack" || event.who !== "bell") return;
      if (!event.blow) return true;
      const at = { x: event.x, y: event.y, z: event.z };
      const foe = w.foes.find(({ id }) => id === event.id);
      const t = foe?.at ?? 0;
      switch (event.attack) {
        case "toll":
          kit.sound("clock-bell", at, 2.6, t < (TOLL.rings[0] + TOLL.rings[1]) / 2 ? 0.5 : 0.56);
          kit.sound("wave", at, 1.4, 0.7);
          dust(at, 1.2, 20, 5);
          // Three hundred years of dust are shaken off it.
          for (const side of [1, -1]) {
            const from = foe ? ahead(foe, 0.2, side * 0.8, 3.1) : at;
            kit.burst([from.x, from.y, from.z], 12, BRONZE, 2.6, 0.07);
          }
          kit.shake(1.2);
          return true;
        case "pound": {
          const last = t > POUND.blows[2].at - 0.1;
          kit.sound("pursuer-slam", at, last ? 2.4 : 1.8, last ? 0.65 : 0.85);
          kit.sound("stone", at, 1.4, 0.6);
          if (last) ring(foe ?? at, 0.9, 0.7);
          scar(at, last ? 2.1 : 1.35);
          breaks(at, 0.4, last ? 16 : 8, last ? 4.6 : 3.4);
          kit.burst([at.x, at.y + 0.15, at.z], last ? 40 : 24, DUST, last ? 7 : 5.5, 0.14);
          kit.shake(last ? 1.7 : 1);
          return true;
        }
        case "drop":
          lands(at);
          return true;
        case "clapper":
          kit.sound("boss-snare", at, 1.8, t < THROW.there ? 0.6 : 0.8);
          kit.sound("boss-whirl", at, 1.6, t < THROW.there ? 0.9 : 1.1);
          kit.shake(0.6);
          return true;
        case "sweep":
          kit.sound("boss-whirl", at, 2.2, 0.55);
          kit.sound("boss-sweep", at, 2, 0.6);
          kit.shake(0.8);
          return true;
        case "twelve": {
          const n = Math.round((t - TWELVE.first) / TWELVE.every) + 1;
          ring(at, 2, 0.5 + 0.018 * n);
          kit.sound("clock-tick", at, 1.2, 0.8);
          kit.sound("pursuer-step", at, 1.4, 0.6);
          kit.shake(0.7);
          return true;
        }
      }
      return;
    },
  };
};
