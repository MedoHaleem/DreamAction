import { describe, expect, it } from "vitest";
import type { V3 } from "../../../src/arena/banisher";
import { createWave, FIRST_HOUR, hourOf, MIDNIGHT, WAVES } from "../../../src/arena/waves";
import { TRIANGLES } from "./clock";
import { MOST, paintAir, SIZE, Strokes, WAVES as RINGS_OF_LIGHT, wavesOf } from "./clock-air";
import { corner, handTip, heartAt, LIFT, poseOf } from "./clock-pose";
import { bladeBone, BONES, buildCloth, buildClock, CAP, CORE, HANDS, HEART, leafAngle, leafBone, LONG, RIBBONS, RINGS, SHORT, SWAY, wheelBone, wheelOf, WHEELS } from "./clock-shape";
import { ADRIFT, advance, type ClockScene, createMachine, GREAT, HUSH, lampAt, LOOSE, type Machine, openAt, raceAt, rushAt, shutAt, shutsAt, SLAM, strokesAt, TURN, TURNS, turnOf } from "./clock-state";
import { bankOf, BEFORE, birdsOf, FLAT, stormOf, sunOf, WHORLS } from "./clock-storm";

const DT = 1 / 60;
const scene = (more: Partial<ClockScene> = {}): ClockScene => ({ hour: 8, struck: null, midnight: null, boss: null, fallen: null, eye: [0, 1.6, -8], clock: 0, dt: DT, ...more });
const { main, fine } = buildClock();
const strokes = new Strokes(MOST);
/** The corners that lie furthest out on each bone: whatever moves, one of these moves most. */
const marks = ((): { bone: number; p: V3 }[] => {
  const best = new Map<string, { bone: number; p: V3; far: number }>();
  for (const { data } of [main, fine]) for (let i = 0; i < data.length; i += 11) {
    const p: V3 = [data[i]!, data[i + 1]!, data[i + 2]!];
    [p[0] + p[1], p[0] - p[1], -p[0] + p[1], -p[0] - p[1], p[2], -p[2]].forEach((far, k) => {
      const key = `${data[i + 9]} ${k}`;
      if (far > (best.get(key)?.far ?? -Infinity)) best.set(key, { bone: data[i + 9]!, p, far });
    });
  }
  return [...best.values()];
})();

interface Moment {
  t: number;
  m: Machine;
  at: V3[];
  bones: Float32Array;
}
/** Plays scenes one after the other, as the page would, and shows every picture. */
function play(m: Machine, seconds: number, at: (t: number) => Partial<ClockScene>, see: (moment: Moment) => void = () => {}): void {
  for (let i = 0; i <= Math.round(seconds / DT); i++) {
    const t = i * DT;
    advance(m, scene({ clock: m.clock + DT, ...at(t) }));
    const bones = poseOf(m);
    see({ t, m, bones, at: marks.map(({ bone, p }) => corner(bones, bone, p)) });
  }
}
const lastStroke = (t: number): ClockScene["struck"] => {
  const n = strokesAt(t);
  return n ? { t: t - MIDNIGHT.strikes[n - 1]!, loud: n === 12 ? 1 : 0.45 + n * 0.03 } : null;
};
/** A whole night: a wave with its strokes, midnight, the fight and the end. */
const night: { name: string; seconds: number; at: (t: number) => Partial<ClockScene> }[] = [
  { name: "the last wave", seconds: 9, at: (t) => ({ hour: hourOf({ ...createWave(3), phase: "fight", fell: Math.min(WAVES[3]!.comes.length, Math.floor(t * 2.4)) }), struck: t > 7 ? { t: t - 7, loud: 0.4 } : null }) },
  { name: "midnight", seconds: MIDNIGHT.ends, at: (t) => ({ hour: 12, midnight: t, struck: lastStroke(t) }) },
  { name: "the fight", seconds: 6, at: (t) => ({ hour: 12, boss: t < 2 ? 0 : t < 4 ? 1 : 2, struck: lastStroke(MIDNIGHT.ends + t) }) },
  { name: "its end", seconds: 6, at: (t) => ({ hour: 12, boss: 2, fallen: t }) },
];
/** Where he sees a point: right and up of the middle of the dial, as he looks along +z. */
const seen = ([x, y]: V3): [right: number, up: number] => [GREAT.x - x, y - GREAT.y];
/** Radians past twelve, clockwise as he sees it. */
const angleOf = (p: V3): number => {
  const [right, up] = seen(p);
  return (Math.atan2(right, up) + Math.PI * 2) % (Math.PI * 2);
};
const apart = (a: number, b: number): number => Math.abs(((a - b + Math.PI * 3) % (Math.PI * 2)) - Math.PI);

describe("the great clock", () => {
  it("stays within its triangles, outlines and strokes included", () => {
    const all = main.triangles * 2 + fine.triangles + buildCloth().length / 30 + 2 + 2 + MOST * TRIANGLES.strokeParts * 2;
    expect(all, `${all}`).toBeLessThanOrEqual(TRIANGLES.most);
  });

  it("is 40 m wide", () => {
    const wide = Math.max(...main.data.filter((_, i) => i % 11 === 0).filter((x, i) => Math.abs(x) <= 20.3 && Math.abs(main.data[i * 11 + 1]!) < 2));
    expect(wide).toBeGreaterThan(19.8);
    expect(wide).toBeLessThan(20.2);
  });

  it("shows the hour with both hands, clockwise as he sees it", () => {
    for (const hour of [8, 8.25, 8.5, 9, 9.75, 10.4, 11, 11.9]) {
      const m = createMachine();
      play(m, 0.1, () => ({ hour }));
      const bones = poseOf({ ...m, clock: 0 });
      const [long, short] = [corner(bones, LONG, [0, HANDS.long.tip, HANDS.long.z]), corner(bones, SHORT, [0, HANDS.short.tip, HANDS.short.z])];
      expect(apart(angleOf(long), (hour % 1) * Math.PI * 2), `long hand at ${hour}`).toBeLessThan(0.02);
      expect(apart(angleOf(short), (hour / 12) * Math.PI * 2), `short hand at ${hour}`).toBeLessThan(0.02);
      expect(Math.hypot(...long.map((v, i) => v - handTip("long", hour)[i]!))).toBeLessThan(0.3);
      expect(Math.hypot(...short.map((v, i) => v - handTip("short", hour)[i]!))).toBeLessThan(0.3);
    }
    // A quarter past, the long hand points to his right, which is -x.
    expect(handTip("long", 8.25)[0]).toBeLessThan(-20);
    expect(handTip("short", 9)[0]).toBeGreaterThan(13);
  });

  it("sweeps on to the next hour with weight: a little past it, and then it settles", () => {
    const m = createMachine();
    play(m, 0.5, () => ({ hour: 8 }));
    let [most, least] = [0, 9];
    play(m, 3, () => ({ hour: 8.125 }), ({ t, m: { hour } }) => {
      most = Math.max(most, hour);
      if (t > 1.8) least = Math.min(least, hour);
    });
    expect(most).toBeGreaterThan(8.128);
    expect(most).toBeLessThan(8.17);
    expect(m.hour).toBeCloseTo(8.125, 3);
    expect(least).toBeGreaterThan(8.115);
  });

  it("draws its hands back and slams them together at twelve just before the first stroke", () => {
    const from = { long: -Math.PI / 6, short: -Math.PI / 72 };
    expect(rushAt(0, from)).toEqual(from);
    expect(rushAt(0.5, from).long).toBeLessThan(-2.4);
    expect(SLAM).toBeLessThan(MIDNIGHT.strikes[0]);
    expect(SLAM).toBeGreaterThan(MIDNIGHT.strikes[0] - 0.25);
    for (const hand of ["long", "short"] as const) {
      expect(rushAt(SLAM, from)[hand]).toBeCloseTo(0, 5);
      expect(Math.abs(rushAt(SLAM - 0.1, from)[hand])).toBeGreaterThan(0.1);
      expect(Math.abs(rushAt(MIDNIGHT.strikes[0] + 0.6, from)[hand])).toBeLessThan(0.001);
    }
  });

  it("lights an hour with every stroke, and none before", () => {
    MIDNIGHT.strikes.forEach((at, i) => {
      expect(lampAt(i + 1, at - 0.01)).toBe(0);
      expect(lampAt(i + 1, at + 0.06)).toBeGreaterThan(i === 11 ? 1.9 : 1.2);
    });
    expect(strokesAt(MIDNIGHT.strikes[10] + 0.01)).toBe(11);
  });

  it("holds its breath, then opens with the twelfth stroke and before the Marionette comes", () => {
    for (let t = HUSH + 0.03; t < MIDNIGHT.opens; t += 0.02) expect(raceAt(t)).toBe(0);
    expect(raceAt(6.6)).toBeGreaterThan(12);
    expect(openAt(MIDNIGHT.opens - 0.01)).toBe(0);
    expect(openAt(MIDNIGHT.opens + 0.1)).toBeGreaterThan(0);
    expect(openAt(MIDNIGHT.rises)).toBe(1);
    const m = createMachine();
    const turned: number[] = [];
    play(m, MIDNIGHT.opens - DT, (t) => ({ hour: 12, midnight: t }), ({ t }) => t > HUSH + 0.25 && turned.push(m.turned));
    expect(turned.at(-1)! - turned[0]!).toBeLessThan(0.05);
  });

  it("runs its wheels in the teeth of the rings", () => {
    for (const wheel of WHEELS) {
      const { r, from } = wheelOf(wheel);
      const { tip, root, teeth } = RINGS.find(({ name }) => name === wheel.ring)!;
      expect(r / wheel.teeth).toBeCloseTo((tip + root) / 2 / teeth, 6);
      expect(from - r).toBeCloseTo((tip + root) / 2, 6);
    }
  });

  it("keeps a tooth of the ring in a gap of every wheel, however far they have turned", () => {
    const m = createMachine();
    play(m, 0.1, () => ({ hour: 8 }));
    for (const turned of [0, 7.25, 40.5, 133.8]) {
      const bones = poseOf({ ...m, clock: 0, quake: 0, pace: 9, turned });
      WHEELS.forEach((wheel, i) => {
        const r = RINGS.findIndex(({ name }) => name === wheel.ring);
        const ring = RINGS[r]!;
        const { r: reach, at: middle } = wheelOf(wheel);
        const axle = corner(bones, wheelBone(i), middle);
        const hub = corner(bones, leafBone(r, 0), [0, 0, wheel.z]);
        const heading = (from: V3, to: V3): number => Math.atan2(-(to[0] - from[0]), to[1] - from[1]);
        // Which part of a tooth stands on the line between both middles: 0.5 is the middle of a tooth, 0 a gap.
        const first = corner(bones, leafBone(r, 0), [Math.sin(leafAngle(ring, 0)) * 9, Math.cos(leafAngle(ring, 0)) * 9, wheel.z]);
        const from = heading(hub, first) - ((ring.teeth / ring.leaves) * Math.PI) / ring.teeth;
        const tooth = ((heading(hub, axle) - from) / TURN) * ring.teeth;
        const mark = corner(bones, wheelBone(i), [middle[0], middle[1] + reach, middle[2]]);
        const gap = ((heading(axle, hub) - heading(axle, mark)) / TURN) * wheel.teeth;
        const off = (((tooth + gap + 0.5) % 1) + 1.5) % 1 - 0.5;
        expect(Math.abs(off), `wheel ${i} at ${turned}: ${tooth.toFixed(2)} ${gap.toFixed(2)}`).toBeLessThan(0.12);
      });
    }
  });

  it("sends out one bright ring of light at a time, and leaves the hour free that lights up", () => {
    const m = createMachine();
    let most = 0;
    play(m, MIDNIGHT.opens - DT, (t) => ({ hour: 12, midnight: t, struck: lastStroke(t) }), ({ t }) => {
      const rings = wavesOf(m);
      most = Math.max(most, rings.length);
      expect(rings.filter(({ strong }) => strong > 0.55).length, `at ${t.toFixed(2)}`).toBeLessThanOrEqual(1);
      const since = m.strokes.at(-1)?.t ?? 0;
      if (since > 0.02 && since < 0.3) expect(rings[0]!.free).toBeCloseTo((strokesAt(t) / 12) * TURN, 6);
    });
    expect(most).toBeGreaterThan(1);
    expect(most).toBeLessThanOrEqual(RINGS_OF_LIGHT);
  });

  /*
   * From one picture to the next no corner goes further than 3 m, which is 2 degrees from where he stands, or a third of the
   * width of a leaf: the eye still follows it. Only the points of the hands in their rush and the leaves as they burst open come near.
   */
  it("jumps nowhere, from the last wave until after its end", () => {
    const m = createMachine();
    let before: V3[] | null = null;
    const worst: string[] = [];
    for (const { name, seconds, at } of night) {
      let [most, when, which] = [0, 0, 0];
      play(m, seconds, at, ({ t, at: now }) => {
        now.forEach((p, i) => {
          const b = before?.[i];
          const far = b ? Math.hypot(p[0] - b[0], p[1] - b[1], p[2] - b[2]) : 0;
          // A small wheel that has fallen out of sight is put away.
          if (far > most && p[1] > -25 && (b?.[1] ?? 0) > -25 && Math.hypot(p[0] - GREAT.x, p[1] - GREAT.y) > 1) [most, when, which] = [far, t, marks[i]!.bone];
        });
        before = now;
      });
      worst.push(`${name}: ${most.toFixed(2)} m at ${when.toFixed(2)} s, bone ${which}`);
      expect(most, worst.at(-1)).toBeLessThan(3);
    }
  });

  it("stays more than 40 m from the middle of the arena, and so behind the whole floor", () => {
    const m = createMachine();
    let near = Infinity;
    for (const { seconds, at } of night) play(m, seconds, at, ({ m: now, at: points }) => {
      for (const [x, , z] of points) near = Math.min(near, Math.hypot(x, z), z);
      paintAir(now, strokes);
      expect(strokes.count).toBeLessThan(MOST);
      for (let i = 0; i < strokes.count * SIZE; i += SIZE) for (const k of [0, 4, 8]) near = Math.min(near, strokes.data[i + k + 2]!);
    });
    for (const { line } of RIBBONS) for (const [, , z] of line) near = Math.min(near, GREAT.z - z - SWAY - 1);
    expect(near).toBeGreaterThan(40);
  });

  it("is ready at once for a new run and for a fight that begins again, from any state", () => {
    for (let stop = 0; stop < night.length; stop++) {
      const m = createMachine();
      night.slice(0, stop + 1).forEach(({ seconds, at }, i) => play(m, i === stop ? seconds * 0.7 : seconds, at));
      play(m, 0, () => ({ hour: FIRST_HOUR }));
      const fresh = createMachine();
      play(fresh, 0, () => ({ hour: FIRST_HOUR }));
      for (const key of ["mode", "hour", "hands", "heat", "open", "storm", "heart", "shade", "lamps", "quake", "strokes", "kicks", "dawn", "fled", "burst", "fallen"] as const) expect(m[key], `${key} after ${night[stop]!.name}`).toEqual(fresh[key]);
      // Whoever fell in the fight begins again as it opens.
      night.slice(0, stop + 1).forEach(({ seconds, at }) => play(m, seconds, at));
      play(m, 0, () => ({ hour: 12, midnight: MIDNIGHT.rises }));
      if (stop !== 1) expect(m.open).toBe(1);
    }
  });

  it("opens ring after ring, from the heart outwards", () => {
    const order = ["iris", "inner", "middle", "dial", "rim"] as const;
    order.slice(1).forEach((part, i) => {
      expect(TURNS[part][0]).toBeGreaterThan(TURNS[order[i]!][0]);
      expect(TURNS[part][1]).toBeGreaterThan(TURNS[order[i]!][1]);
    });
    expect(turnOf(0.3, "iris")).toBeGreaterThan(0.5);
    expect(turnOf(0.3, "rim")).toBe(0);
    for (const part of order) expect(turnOf(1, part)).toBe(1);
  });

  it("lifts its hands off the heart while it is open, and only then", () => {
    const m = createMachine();
    const high = (): number => corner(poseOf(m), CAP, [0, 0, 0])[1] - corner(poseOf(m), CORE, [0, 0, 0])[1];
    play(m, 1, () => ({ hour: 9 }));
    expect(Math.abs(high())).toBeLessThan(0.3);
    play(m, MIDNIGHT.ends, (t) => ({ hour: 12, midnight: t, struck: lastStroke(t) }));
    expect(high()).toBeGreaterThan(LIFT - 1);
    // The tail of the long hand is clear of the middle of the heart.
    expect(high() - HANDS.long.tail).toBeGreaterThan(3);
    play(m, 3, (t) => ({ hour: 12, boss: 2, fallen: t }));
    expect(Math.abs(high())).toBeLessThan(0.3);
  });

  it("keeps the figure six free of the clouds before its feet, at any time", () => {
    const m = createMachine();
    // He sees it from the floor's near edge: what stands `BEFORE` the dial must stay under the line to the foot of the figure.
    const eye = { y: 1.6, z: -8 };
    const line = eye.y + ((GREAT.y - 16.9 - eye.y) * (GREAT.z - BEFORE - eye.z)) / (GREAT.z - eye.z);
    for (let air = 0; air < 700; air += 7) {
      const bank = bankOf({ ...m, air });
      for (let i = 0; i < WHORLS; i++) {
        const [x, y, wide] = [bank[i * 4]!, bank[i * 4 + 1]!, bank[i * 4 + 2]!];
        if (wide > 0.5 && Math.abs(x) - wide / FLAT < 2) for (const side of [-2, 0, 2]) {
          const off = (side - x) * FLAT;
          if (Math.abs(off) < wide) expect(GREAT.y + y + Math.sqrt(wide * wide - off * off), `whorl ${i} at ${air}`).toBeLessThan(line + 1.6);
        }
      }
    }
  });

  it("wakes with every hour: more storm, and the black sun after ten", () => {
    const at = (hour: number): { whorls: number; sun: number } => {
      const m = createMachine();
      play(m, 0.1, () => ({ hour }));
      const storm = stormOf(m);
      return { whorls: Array.from({ length: WHORLS }, (_, i) => storm[i * 4 + 2]!).filter((wide) => wide > 1).length, sun: sunOf(m)[2] };
    };
    expect(at(8).sun).toBe(0);
    expect(at(9.9).sun).toBe(0);
    expect(at(11).sun).toBeGreaterThan(5);
    expect(at(10).whorls).toBeGreaterThan(at(8).whorls);
    expect(at(11.9).whorls).toBeGreaterThan(at(10).whorls);
  });

  it("has birds around it until midnight, and again when all is over", () => {
    const m = createMachine();
    play(m, 1, () => ({ hour: 8 }));
    expect(birdsOf(m).length).toBeGreaterThan(10);
    play(m, MIDNIGHT.ends, (t) => ({ hour: 12, midnight: t }));
    expect(birdsOf(m).length).toBe(0);
    play(m, 12, (t) => ({ hour: 12, boss: 2, fallen: Math.min(t, 3.6) }));
    expect(birdsOf(m).length).toBeGreaterThan(10);
  });

  it("goes on by itself after the page has stopped counting: pieces drift away and it is dawn", () => {
    const m = createMachine();
    play(m, 1, () => ({ hour: 12, boss: 2 }));
    const far = (leaf: number): number => {
      const ring = RINGS[1]!;
      const [right, up] = seen(corner(poseOf(m), leafBone(1, leaf), [Math.sin(leafAngle(ring, leaf)) * 18.8, Math.cos(leafAngle(ring, leaf)) * 18.8, 0]));
      return Math.hypot(right, up);
    };
    play(m, 14, (t) => ({ hour: 12, boss: 2, fallen: Math.min(t, 3.6) }));
    expect(m.fallen!).toBeGreaterThan(13);
    expect(m.dawn).toBe(1);
    for (const leaf of ADRIFT.leaves.keys()) expect(far(leaf), `leaf ${leaf}`).toBeGreaterThan(22);
    expect(far(0)).toBeLessThan(21);
  });

  it("opens at once when midnight is skipped", () => {
    const m = createMachine();
    play(m, 3, (t) => ({ hour: 12, midnight: t }));
    play(m, 1.2, () => ({ hour: 12, boss: 0 }));
    expect(m.open).toBe(1);
    expect(Math.abs(m.hands.long) + Math.abs(m.hands.short)).toBeLessThan(0.001);
  });

  it("closes after the victory, and its hands go on past midnight", () => {
    const m = createMachine();
    play(m, 1, () => ({ hour: 12, boss: 2 }));
    const long: number[] = [];
    play(m, 5, (t) => ({ hour: 12, boss: 2, fallen: t }), ({ t }) => {
      long.push(m.hands.long);
      if (t > 3.5) expect(m.open).toBe(0);
    });
    expect(long[Math.round(3.5 / DT)]!).toBeGreaterThan(0.5);
    expect(long.at(-1)!).toBeGreaterThan(long[Math.round(3.5 / DT)]!);
    expect(m.heart).toBeLessThan(0.3);
  });

  it("shuts one leaf after the other, and what has torn loose is gone until a new run", () => {
    const m = createMachine();
    play(m, 1, () => ({ hour: 12, boss: 2 }));
    const low = (bones: Float32Array, bone: number): boolean => corner(bones, bone, [0, 0, 0])[1] < -25 || Math.abs(bones[bone * 16]!) < 0.01;
    const lost = [...[...LOOSE.leaves.keys()].map((leaf) => leafBone(1, leaf)), ...[...LOOSE.wheels.keys()].map(wheelBone)];
    play(m, 5, (t) => ({ hour: 12, boss: 2, fallen: t }));
    for (const bone of lost) expect(low(poseOf(m), bone), `bone ${bone}`).toBe(true);
    for (let i = 0; i < 12; i++) if (!LOOSE.leaves.has(i)) expect(low(poseOf(m), leafBone(1, i))).toBe(false);
    for (let i = 1; i < 12; i++) expect(shutsAt(i / 12)).toBeGreaterThan(shutsAt((i - 1) / 12) + 0.1);
    expect(shutAt(shutsAt(0.5), 0.5)).toBe(0);
    expect(shutAt(3.6, 11 / 12)).toBeGreaterThan(0.99);
    play(m, 0, () => ({ hour: FIRST_HOUR }));
    for (const bone of [...lost, bladeBone(0)]) expect(low(poseOf(m), bone)).toBe(false);
  });

  it("knows where its heart is", () => {
    const m = createMachine();
    for (const open of [0, 1]) {
      play(m, 1.5, () => (open ? { hour: 12, boss: 0 } : { hour: 9 }));
      const at = corner(poseOf(m), CORE, [0, 0, HEART.z]);
      expect(Math.hypot(...at.map((v, i) => v - heartAt(m.clock, open)[i]!))).toBeLessThan(0.6);
    }
  });

  it("has a bone for every part", () => {
    expect(new Set(main.data.filter((_, i) => i % 11 === 9)).size).toBe(BONES - 1);
  });
});
