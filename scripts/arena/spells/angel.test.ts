import { describe, expect, it } from "vitest";
import { SPELLS } from "../../../src/arena/spells";
import { figure, GOES } from "./angel-figure";
import { air, crackAt, shaftAt } from "./angel-air";
import { glowAt } from "./angel-glow";
import { BEHIND, lights, REACHED, shockAt, waveAt } from "./angel-light";
import { bodyAt, fit, LANDS, LASTS, LEAPS, root, seenAt, sub, type V } from "./angel-pose";
import { canvas, DISC, type Paint, SIZE, type Strokes } from "./angel-strokes";

const FRAME = 1 / 60;
const moments = (from: number, to: number): number[] => Array.from({ length: Math.floor((to - from) / FRAME + 1e-6) + 1 }, (_, i) => from + i * FRAME);
const draw = (t: number, what: (paint: Paint, t: number) => void): Paint => {
  const paint = canvas();
  what(paint, t);
  return paint;
};
const all = (paint: Paint, t: number): void => {
  figure(paint, t);
  lights(paint, t);
  air(paint, t);
};
/** The three points of every stroke, by the number that is its own. */
function strokes({ data, count }: Strokes): Map<number, V[]> {
  const out = new Map<number, V[]>();
  for (let i = 0; i < count * SIZE; i += SIZE) out.set(data[i + 11]!, [0, 4, 8].map((at): V => [data[i + at]!, data[i + at + 1]!, data[i + at + 2]!]));
  return out;
}
const far = (a: V, b: V): number => Math.hypot(...sub(a, b));

describe("the Guardian Angel", () => {
  it("lands when the rules say so, stands still on the place, and goes up", () => {
    expect(LANDS).toBe(SPELLS.angel.lands);
    expect(Math.hypot(...root(0))).toBeGreaterThan(17);
    expect(bodyAt(0.2).chest[1]).toBeGreaterThan(6);
    expect(root(LANDS - FRAME)[1]).toBeGreaterThan(0.2);
    for (const t of moments(LANDS, LEAPS)) expect(root(t).every((v) => Math.abs(v) < 1e-9)).toBe(true);
    expect(root(LASTS)[1]).toBeGreaterThan(1.5);
  });

  it("strikes with the fist at that second, and the knee is down within three pictures", () => {
    const { arms } = bodyAt(LANDS);
    expect(arms[1]![2][1]).toBeLessThan(0.2);
    expect(bodyAt(LANDS - 0.05).arms[1]![2][1]).toBeGreaterThan(0.6);
    expect(bodyAt(LANDS + 3 * FRAME).legs[1]![1][1]).toBeLessThan(0.3);
    // The other foot is flat on the floor, its knee up.
    const left = bodyAt(LANDS + 0.2).legs[0]!;
    expect(left[2][1]).toBeLessThan(0.15);
    expect(left[1][1]).toBeGreaterThan(0.6);
  });

  it("stands about 3.4 m tall with wings about 7 m across", () => {
    const { head } = bodyAt(1.9);
    expect(head[1] + 0.35).toBeGreaterThan(3.15);
    expect(head[1] + 0.35).toBeLessThan(3.6);
    const xs = [...strokes(draw(LANDS + 0.35, figure).feathers).values()].flat().map((p) => p[0]);
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(6.2);
    expect(Math.max(...xs) - Math.min(...xs)).toBeLessThan(7.8);
  });

  it("opens her wings in the blow: shut before it, wide 0.2 s after", () => {
    const across = (t: number): number => {
      const xs = [...strokes(draw(t, figure).feathers)].filter(([seed]) => seed >= 1000 && seed < 3000).flatMap(([, p]) => p.map((v) => v[0]));
      return Math.max(...xs) - Math.min(...xs);
    };
    expect(across(LANDS - 0.1)).toBeLessThan(5);
    expect(across(LANDS + 0.04)).toBeLessThan(5);
    expect(across(LANDS + 0.2)).toBeGreaterThan(6);
  });

  // Falling she makes up to 60 m/s, which is 1 m a picture, and turns head over heels at the start of it, drawn up to 1.7 times her size.
  // After that the quickest things are the tips of the wings as they are flung open, 5 m in 0.12 s, and the hem that is blown out.
  it("never jumps", () => {
    const worst = { falling: [0, 0, 0], after: [0, 0, 0] };
    for (const t of moments(0.24, LASTS - 2 * FRAME)) {
      const [a, b] = [bodyAt(t), bodyAt(t + FRAME)];
      // The picture in which she strikes belongs to the fall.
      const now = t < LANDS ? worst.falling : worst.after;
      const [from, to] = [seenAt(t, a), seenAt(t + FRAME, b)];
      const gap = (p: V, q: V): number => far(from.at(p), to.at(q));
      for (const key of ["hips", "chest", "head"] as const) now[0] = Math.max(now[0]!, gap(a[key], b[key]));
      a.legs.concat(a.arms).forEach((limb, i) => limb.forEach((p, k) => (now[1] = Math.max(now[1]!, gap(p, b.legs.concat(b.arms)[i]![k]!)))));
      const [here, next] = [strokes(draw(t, figure).feathers), strokes(draw(t + FRAME, figure).feathers)];
      for (const [seed, points] of here) points.forEach((p, k) => next.has(seed) && (now[2] = Math.max(now[2]!, far(p, next.get(seed)![k]!))));
    }
    // Trunk, joints, ends of strokes.
    [1.1, 2, 2.8].forEach((most, i) => expect(worst.falling[i], `falling ${i}`).toBeLessThan(most));
    [0.25, 0.55, 1.35].forEach((most, i) => expect(worst.after[i], `after ${i}`).toBeLessThan(most));
  });

  it("stands with feet that do not slide", () => {
    for (const t of moments(LANDS + 1, LEAPS - 0.2)) for (const side of [0, 1]) {
      expect(far(bodyAt(t).legs[side]![2], bodyAt(t + FRAME).legs[side]![2])).toBeLessThan(0.004);
    }
  });

  it("never goes below the floor", () => {
    for (const t of moments(0, LASTS)) {
      const paint = draw(t, all);
      for (const { data, count } of [paint.feathers, paint.dabs, paint.limbs]) for (let i = 0; i < count * SIZE; i += SIZE) {
        const low = Math.min(data[i + 1]!, data[i + 5]!, data[i + 9]!);
        if (!(low > -0.02) || !data.subarray(i, i + SIZE).every(Number.isFinite)) expect.fail(`Stroke ${data[i + 11]} lies at ${low} m at ${t} s`);
      }
      expect(paint.suns.data.subarray(0, paint.suns.count * DISC).every(Number.isFinite)).toBe(true);
    }
  });

  it("sends the wave out to the edge of the blow and no further", () => {
    expect(shockAt(LANDS)).toBe(0);
    expect(shockAt(REACHED)).toBe(SPELLS.angel.radius);
    expect(shockAt(LASTS)).toBe(SPELLS.angel.radius);
    for (const t of moments(LANDS, LANDS + 0.6)) for (const [seed, points] of strokes(draw(t, all).dabs)) {
      // Rays, thrown stones and the river in the air behind her are not on the floor; slivers have numbers from 10,000 on.
      if ((seed >= 1700 && seed < 1900) || (seed >= 2000 && seed < 10_000) || seed < 900) for (const [x, , z] of points) expect(Math.hypot(x, z), `${seed} ${t}`).toBeLessThan(SPELLS.angel.radius + 0.12);
    }
    for (const t of moments(LANDS, LASTS)) expect(waveAt(t)?.far ?? 0).toBeLessThanOrEqual(SPELLS.angel.radius);
    expect(waveAt(LANDS - FRAME)).toBeNull();
    expect(waveAt(LANDS + 0.7)).toBeNull();
  });

  it("fits its buffers and 40,000 triangles, and comes apart to nothing", () => {
    for (const t of moments(0, LASTS)) {
      const { feathers, dabs, limbs, suns } = draw(t, all);
      for (const some of [feathers, dabs, limbs, suns]) expect(some.count).toBeLessThan(some.most);
      const wave = waveAt(t) || waveAt(t - BEHIND) ? 150 * 18 * 4 : 0;
      expect(feathers.count * 24 + dabs.count * 12 + limbs.count * 160 + suns.count * 2 + wave, String(t)).toBeLessThan(40_000);
    }
    expect(draw(GOES - 0.15, figure).feathers.count).toBeGreaterThan(300);
    expect(draw(LASTS - 2 * FRAME, all).feathers.count).toBeLessThan(12);
    for (const t of [LASTS, LASTS + 1]) {
      const { feathers, dabs, limbs, suns } = draw(t, all);
      expect(feathers.count + dabs.count + limbs.count + suns.count).toBe(0);
      expect([shaftAt(t), crackAt(t), waveAt(t)]).toEqual([null, null, null]);
    }
  });

  it("lights the arena without a jump, but for the blow, and leaves it dark", () => {
    const shines = (t: number): number => glowAt(t).power + glowAt(t).crest + glowAt(t).flies;
    for (const t of moments(0, LASTS)) if (t + FRAME < LANDS || t > LANDS + 0.05) expect(Math.abs(shines(t + FRAME) - shines(t)), String(t)).toBeLessThan(0.75);
    expect(shines(LANDS + 0.02)).toBeGreaterThan(2 * shines(LANDS - 0.02));
    expect(shines(LASTS)).toBeLessThan(0.02);
  });

  it("comes from within the picture on a tall screen, and lands on the same place", () => {
    const wide = root(0.2)[0];
    fit(0.49);
    expect(root(0.2)[0]).toBeLessThan(wide * 0.5);
    expect(Math.hypot(...root(LANDS))).toBe(0);
    fit(16 / 9);
    expect(root(0.2)[0]).toBe(wide);
  });
});
