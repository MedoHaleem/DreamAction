import { describe, expect, it } from "vitest";
import { type Cast, SPELLS } from "../../../src/arena/cards";
import type { V3 } from "../../../src/arena/banisher";
import { AIR_MOST, createAir } from "./sight-air";
import { hourTurn, numeral } from "./sight-dial";
import { blinkAt, eyePose, HANG, hourAt, KEYS, lidsAt, passes, returns, waveIn, waveOut, wavesAt, worldAt } from "./sight-pose";
import { createEye, EYE_MOST, IRIS, LID, SIZE, Strokes } from "./sight-shape";
import { PIECES } from "./sight-strokes";

const STEP = 1 / 60;
const { lasts, leave } = SPELLS.sight;
const hero = { x: 2, z: -3, yaw: 0.7 };
const [palm, eye]: [V3, V3] = [[2.2, 1.6, -2.6], [1.4, 1.7, -6]];
const castAt = (t: number, heading = 0.7): Cast => ({ t, x: 2, z: -3, heading });
const poseAt = (t: number) => eyePose(castAt(t), palm, eye, hero);
const moments = Array.from({ length: Math.round(lasts / STEP) }, (_, i) => i * STEP);

const [paintEye, paintAir] = [createEye(), createAir()];
const [sky, air] = [new Strokes(EYE_MOST), new Strokes(AIR_MOST)];
/** The lowest point of any stroke: both ends, both edges. */
function lowest({ data, count }: Strokes, up: (x: number, y: number, z: number) => number): number {
  let least = Infinity;
  for (let i = 0; i < count * SIZE; i += SIZE) {
    for (const s of [-1, 0, 1]) for (const side of [-1, 1]) {
      const w = side + data[i + 7]! * s * s;
      const [x, y, z] = [0, 1, 2].map((k) => data[i + k]! + data[i + 4 + k]! * s + data[i + 8 + k]! * w) as [number, number, number];
      least = Math.min(least, up(x, y, z));
    }
  }
  return least;
}

describe("Lucid Sight", () => {
  it("moves without a jump", () => {
    let was = poseAt(0);
    for (const t of moments.slice(1)) {
      const now = poseAt(t);
      const far = Math.hypot(...now.at.map((v, i) => v - was.at[i]!));
      const gap = Math.hypot(...was.at.map((v, i) => v - eye[i]!));
      // It crosses 26 m in 0.7 s, so 1.3 m in a picture at its fastest; seen from him that must stay a small step.
      expect(far, `way at ${t}`).toBeLessThan(1.3);
      const turn = Math.acos(Math.min(1, now.at.reduce((sum, v, i) => sum + (v - eye[i]!) * (was.at[i]! - eye[i]!), 0) / (gap * Math.hypot(...now.at.map((v, i) => v - eye[i]!)))));
      expect(turn, `angle at ${t}`).toBeLessThan(0.05);
      // The quickest lid is flung open from end to end in 0.13 s: eight pictures, half as fast again in the middle.
      expect(Math.abs(now.lids - was.lids), `lids at ${t}`).toBeLessThan(0.24);
      // A glance crosses 0.8 m of the eye in 0.06 s, as real eyes do, and never leaves the opening.
      expect(Math.hypot(now.gaze[0] - was.gaze[0], now.gaze[1] - was.gaze[1]), `gaze at ${t}`).toBeLessThan(0.36);
      expect(Math.abs(now.gaze[0]) + IRIS, `gaze at ${t}`).toBeLessThan(LID.half);
      expect(Math.abs(now.pupil - was.pupil), `pupil at ${t}`).toBeLessThan(0.08);
      expect(Math.abs(now.push - was.push), `push at ${t}`).toBeLessThan(0.16);
      expect(Math.abs(now.size / was.size - 1) * Math.min(1, t / 0.2), `size at ${t}`).toBeLessThan(0.2);
      expect(now.spin - was.spin, `spin at ${t}`).toBeGreaterThan(0);
      expect(now.spin - was.spin, `spin at ${t}`).toBeLessThan(0.3);
      // Once they have run down behind the lids nobody sees them go out.
      expect(Math.abs(now.clouds * (1 - now.drain) - was.clouds * (1 - was.drain)), `clouds at ${t}`).toBeLessThan(0.12);
      was = now;
    }
  });

  it("closes evenly, so that the time left can be read", () => {
    // But for the one blink.
    const open = (t: number): number => lidsAt(t) / (1 - blinkAt(t));
    for (let t = 1.3; t + 0.5 < lasts - leave; t += 0.1) if (blinkAt(t) + blinkAt(t + 0.5) < 0.9) expect(open(t) - open(t + 0.5)).toBeCloseTo(open(1.3) - open(1.8), 5);
    expect(lidsAt(KEYS.blinks + 0.11)).toBe(0);
    expect(lidsAt(1.2)).toBeGreaterThan(0.95);
    expect(lidsAt(KEYS.shut)).toBe(0);
    expect(poseAt(1.2).rays).toBeCloseTo(12);
    expect(poseAt(lasts - leave).rays).toBe(0);
  });

  it("keeps everything off the floor", () => {
    for (const t of moments.filter((_, i) => i % 3 === 0)) {
      const pose = poseAt(t);
      paintEye(sky, pose);
      paintAir(air, castAt(t), palm, eye, hero);
      expect(sky.count).toBeLessThan(EYE_MOST);
      expect(air.count).toBeLessThan(AIR_MOST);
      expect((sky.count * PIECES.sky + air.count * PIECES.air) * 2 + 2, `triangles at ${t}`).toBeLessThan(40_000);
      const { at, right, up, out, size, wide, high } = pose;
      expect(lowest(sky, (x, y, z) => at[1] + size * (right[1] * x * wide + up[1] * y * high + out[1] * z)), `eye at ${t}`).toBeGreaterThan(0.1);
      expect(lowest(air, (_, y) => y), `air at ${t}`).toBeGreaterThan(0);
      for (const { data, count } of [sky, air]) expect(data.subarray(0, count * SIZE).every(Number.isFinite), `numbers at ${t}`).toBe(true);
    }
  });

  it("sends the waves over the arena and back to him", () => {
    let was = wavesAt(castAt(0), hero);
    for (const t of moments.slice(1)) {
      const now = wavesAt(castAt(t), hero);
      // 17 m in under a second starts at 0.6 m a picture; the way back ends at 0.85, as time snaps back.
      now.forEach((wave, i) => {
        expect(Math.abs(wave.radius - was[i]!.radius), `wave ${i} at ${t}`).toBeLessThan(0.9);
        expect(Math.abs(wave.power - was[i]!.power) * Math.min(1, wave.radius / 3), `power ${i} at ${t}`).toBeLessThan(0.3);
      });
      was = now;
    }
    expect(waveOut(KEYS.crossed)).toBeGreaterThan(14);
    expect(waveOut(passes(8))).toBeCloseTo(8, 3);
    expect(waveIn(returns(8))).toBeCloseTo(8, 3);
    expect(wavesAt(castAt(KEYS.gone), hero)[1].radius).toBeLessThan(0.5);
  });

  /** Strokes by their number, but for those too thin to be seen: where their middles are. */
  const seen = ({ data, count }: Strokes, least: number, above = -Infinity): Map<number, number[]> => {
    const all = new Map<number, number[]>();
    for (let i = 0; i < count * SIZE; i += SIZE) if (Math.hypot(data[i + 8]!, data[i + 9]!, data[i + 10]!) > least && data[i + 1]! > above) all.set(data[i + 3]!, [data[i]!, data[i + 1]!, data[i + 2]!]);
    return all;
  };
  const farthest = (a: Map<number, number[]>, b: Map<number, number[]>): number =>
    Math.max(0, ...[...a].flatMap(([seed, [x, y, z]]) => (b.has(seed) ? [Math.hypot(b.get(seed)![0]! - x!, b.get(seed)![1]! - y!, b.get(seed)![2]! - z!)] : [])));

  it("keeps every stroke where it was a moment ago while it hangs in the sky", () => {
    for (let t = 1.6; t < KEYS.ends - STEP; t += 0.05) {
      const pictures = [t, t + STEP].map((at) => {
        paintEye(sky, { ...poseAt(at), gaze: [0, 0], lids: 0.7, rays: 12 });
        return seen(sky, 0.04);
      });
      // Rays that go out fly off, and are left out. A stroke drifts by a centimetre or two; one that starts anew at the root of its bank has thinned out before.
      expect(farthest(pictures[0]!, pictures[1]!), `strokes at ${t}`).toBeLessThan(0.12);
    }
  });

  it("rolls clouds and star lines in behind the lids without a leap", () => {
    for (let t = KEYS.ends - STEP; t < KEYS.shut + 0.02; t += STEP) {
      const pictures = [t, t + STEP].map((at) => {
        paintEye(sky, { ...poseAt(at), lids: 0.3, rays: 0, slam: -1 });
        return seen(sky, 0.03);
      });
      // From 13 m out to the lids in a quarter of a second, faster and faster: 3 degrees of his view in a picture at the most.
      expect(farthest(pictures[0]!, pictures[1]!), `strokes at ${t}`).toBeLessThan(HANG.away * Math.tan(3 * (Math.PI / 180)));
    }
  });

  it("turns the hand once around, a little slower at every hour", () => {
    expect(hourAt(1.2)).toBe(0);
    expect(hourAt(KEYS.ends)).toBeCloseTo(12, 6);
    for (const t of moments) {
      const step = hourAt(t + STEP) - hourAt(t);
      expect(step, `hand at ${t}`).toBeGreaterThanOrEqual(0);
      // 12 hours in 3.2 s are 0.0625 a picture; between two hours it goes 1.63 times as fast.
      expect(step, `hand at ${t}`).toBeLessThan(0.105);
    }
    // XII lies where he looked, to the nearest hour of the floor, and III is to his right, which is -x when he looks along +z.
    expect(Math.abs(hourTurn({ heading: 0.7 }, 0) - 0.7)).toBeLessThanOrEqual(Math.PI / 12);
    expect(Math.sin(hourTurn({ heading: 0 }, 3))).toBeCloseTo(-1);
    // Every bar of a numeral and the two lines that hold them, all within the width of its hour.
    expect(["I", "IV", "VIII", "XII"].map((word) => numeral(word).length)).toEqual([3, 5, 7, 6]);
    for (const [u0, , u1] of numeral("VIII")) expect(Math.max(Math.abs(u0), Math.abs(u1))).toBeLessThan(0.8);
  });

  it("keeps the clock on the floor still, but for its hand and its ripples", () => {
    for (let t = 1.6; t < KEYS.ends - STEP; t += 0.2) {
      const pictures = [t, t + STEP].map((at) => {
        paintAir(air, castAt(at), palm, eye, hero);
        return seen(air, 0.004);
      });
      // The tip of the hand, 9 m out, goes 0.5 m in a picture at its quickest.
      expect(farthest(pictures[0]!, pictures[1]!), `clock at ${t}`).toBeLessThan(0.52);
    }
  });

  it("hangs in the sky ahead of him wherever he runs", () => {
    let was = poseAt(2).at;
    for (let far = 0; far < 24; far += 0.08) {
      const he = { x: 2 + Math.sin(0.7) * far, z: -3 + Math.cos(0.7) * far, yaw: 0.7 };
      const { at } = eyePose(castAt(2), palm, [he.x - 2, 1.9, he.z - 2.4], he);
      expect(Math.hypot(at[0] - he.x, at[2] - he.z), `eye at ${far}`).toBeGreaterThan(HANG.away - 3);
      if (far > 0) expect(Math.hypot(...at.map((v, i) => v - was[i]!)), `eye at ${far}`).toBeLessThan(0.09);
      was = at;
    }
    // Aiming brings the camera close; then it backs away and sinks, so that it fits into the narrower picture.
    const close = eyePose(castAt(2), palm, [hero.x - 1.2, 1.9, hero.z - 1.4], hero).at;
    expect(close[1]).toBeLessThan(HANG.up - 1);
  });

  it("leaves pictures of light behind him only while he runs", () => {
    const run = (speed: number): number => {
      let most = 0;
      for (let t = 1.5; t < 2.5; t += STEP) {
        const he = { x: (t - 1.5) * speed, z: 0, yaw: 0 };
        paintAir(air, castAt(t, 0), palm, [he.x + 0.6, 1.9, -3.1], he);
        most = Math.max(most, [...seen(air, 0.004, 0.1).values()].filter(([x, , z]) => Math.abs(z!) < 0.6 && x! < he.x && x! > he.x - 2.6).length);
      }
      return most;
    };
    expect(run(4.8)).toBeGreaterThan(run(0) + 12);
  });

  it("lets the motes hang nearly still, at the pace of the nightmares", () => {
    expect(worldAt(KEYS.ends) - worldAt(1)).toBeCloseTo((KEYS.ends - 1) * SPELLS.sight.pace, 2);
    for (let t = 1.8; t < KEYS.ends - STEP; t += 0.2) {
      const pictures = [t, t + STEP].map((at) => {
        paintAir(air, castAt(at), palm, eye, hero);
        // The clock on the floor has a test of its own.
        return seen(air, 0.004, 0.1);
      });
      expect(pictures[0]!.size, `motes at ${t}`).toBeGreaterThan(60);
      // 2.5 m a second at the most, slowed to less than a quarter.
      expect(farthest(pictures[0]!, pictures[1]!), `motes at ${t}`).toBeLessThan((4.2 * SPELLS.sight.pace) / 60 + 0.004);
    }
  });

  it("is gone after its last second", () => {
    for (const t of [KEYS.gone + 0.001, lasts]) {
      paintEye(sky, poseAt(t));
      paintAir(air, castAt(t), palm, eye, hero);
      expect(sky.count, `eye at ${t}`).toBe(0);
      expect(air.count, `air at ${t}`).toBe(0);
    }
  });

  it("is the same picture for the same second", () => {
    paintEye(sky, poseAt(2));
    const first = sky.data.slice();
    paintEye(sky, poseAt(4));
    paintEye(sky, poseAt(2));
    expect(sky.data.subarray(0, sky.count * SIZE)).toEqual(first.subarray(0, sky.count * SIZE));
  });
});
