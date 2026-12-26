import { describe, expect, it } from "vitest";
import { ATTACKS, handAt, SLUMP, sweepAt } from "../../../src/arena/marionette-acts";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import { leftPalm, marionette } from "./marionette";
import { cutAt, STANDS, STRIDE } from "./marionette-acts";
import { endsOf, SIDES, type StringName, TORN } from "./marionette-rig";
import { HEEL, marionetteParts, onSide, PALM, STRING, STRINGS, TOE, WRIST } from "./marionette-shape";
import { cornersOf, type Moment, Rig, strike } from "./rig";

const rig = new Rig(marionette.bones);
const parts = marionetteParts();
const hung = /^(string|cross)/;
const body = parts.filter(({ bone }) => !hung.test(bone));
const moment = (act: string, t: number, more: Partial<Moment> = {}): Moment => ({ act, t, time: t, seed: 1, way: 0, speed: { ahead: 0, left: 0 }, ...more });
const pace = (act: string): number => (act === "walk" ? 2.4 : 0);
/** An act at a second, on its way if it is one that goes somewhere. */
const during = (act: string, t: number, more: Partial<Moment> = {}): Moment => moment(act, t, { way: pace(act) * t, speed: { ahead: pace(act), left: 0 }, ...more });
const acts = Object.entries(marionette.acts);
const corners = (m: Moment, of = body): Vec3[] => {
  strike(marionette, rig, m);
  return cornersOf(marionette, rig, of).flatMap(({ points }) => points);
};
const apart = (a: Vec3, b: Vec3): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const farthest = (a: Vec3[], b: Vec3[]): number => a.reduce((most, p, i) => Math.max(most, apart(p, b[i]!)), 0);
const lowest = (points: Vec3[]): number => points.reduce((least, p) => Math.min(least, p[1]), Infinity);
/** The parts of one hand, fingers and all. */
const hand = (side: string) => body.filter(({ bone }) => new RegExp(`^(hand|finger\\d)${side}$`).test(bone));

const names: StringName[] = ["Head", ...STRINGS.flatMap(({ name }) => SIDES.map(([side]) => `${name}${side}` as StringName))];
const tied = (m: Moment, words: string): void => {
  strike(marionette, rig, m);
  for (const name of names) {
    const at = rig.bones[rig.at(`string${name}`)]!.at;
    const [top, joint] = endsOf(rig, name);
    expect(apart(rig.point(`string${name}`, at), top), `${name} above, ${words}`).toBeLessThan(0.01);
    expect(apart(rig.point(`string${name}`, [at[0], at[1] - STRING, at[2]]), joint), `${name} below, ${words}`).toBeLessThan(0.01);
  }
};

describe("the Marionette", () => {
  it("has the acts and seconds that the rules count on", () => {
    const seconds = Object.fromEntries(acts.map(([name, act]) => [name, act.seconds]));
    expect(seconds).toEqual({ idle: 4, walk: 1.6, rise: 3, slump: SLUMP.seconds, death: 3, ...Object.fromEntries(Object.entries(ATTACKS).map(([name, one]) => [name, one.seconds])) });
    expect(Object.keys(ATTACKS)).toHaveLength(6);
  });

  it("is as tall and as heavy as planned", () => {
    rig.reset();
    const all = cornersOf(marionette, rig, body).flatMap(({ points }) => points);
    expect(Math.max(...all.map((p) => p[1]))).toBeCloseTo(4, 2);
    expect(Math.abs(lowest(all))).toBeLessThan(0.01);
    expect(parts.reduce((sum, { mesh }) => sum + mesh.triangles, 0)).toBeLessThanOrEqual(9300);
    expect(marionette.bones.length).toBeLessThanOrEqual(60);
  });

  it("turns every closed piece outwards", () => {
    for (const { bone, mesh: { data } } of parts) {
      const at = (i: number): Vec3 => [data[i]!, data[i + 1]!, data[i + 2]!];
      const key = (p: Vec3): string => p.map((v) => v.toFixed(4)).join();
      const names: number[] = [];
      const find = (i: number): number => (names[i] === i ? i : (names[i] = find(names[i]!)));
      const known = new Map<string, number>();
      const edges = new Map<string, number>();
      const count = data.length / 42;
      const of = (t: number): [Vec3, Vec3, Vec3] => [at(t * 42), at(t * 42 + 14), at(t * 42 + 28)];
      for (let t = 0; t < count; t++) {
        names[t] = t;
        const keys = of(t).map(key);
        keys.forEach((k, c) => {
          if (known.has(k)) names[find(t)] = find(known.get(k)!);
          else known.set(k, t);
          const edge = [k, keys[(c + 1) % 3]!].sort().join("|");
          edges.set(edge, (edges.get(edge) ?? 0) + 1);
        });
      }
      const volume = new Map<number, number>();
      const open = new Set<number>();
      for (let t = 0; t < count; t++) {
        const [a, b, c] = of(t);
        const keys = [a, b, c].map(key);
        if (keys.some((k, i) => k !== keys[(i + 1) % 3] && edges.get([k, keys[(i + 1) % 3]!].sort().join("|"))! < 2)) open.add(find(t));
        const six = a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0]);
        volume.set(find(t), (volume.get(find(t)) ?? 0) + six);
      }
      for (const [piece, v] of volume) if (!open.has(piece)) expect.soft(v, `${bone} at ${of(piece)[0].map((n) => n.toFixed(2)).join()}`).toBeGreaterThan(-1e-7);
    }
  });

  it("never goes through the floor", () => {
    for (const [act, { seconds }] of acts) {
      for (let i = 0; i <= 60; i++) {
        const t = (seconds * i) / 60;
        strike(marionette, rig, during(act, t));
        const [least, bone] = cornersOf(marionette, rig, body).reduce<[number, string]>((worst, { part, points }) => (lowest(points) < worst[0] ? [lowest(points), part.bone] : worst), [9, ""]);
        expect.soft(least, `${act} ${t.toFixed(2)} ${bone}`).toBeGreaterThan(-0.015);
      }
    }
  });

  it("mows with its hand where the rules strike, low enough for a man and out to the rim", () => {
    const { blow: [from, to], reach } = ATTACKS.sweep;
    for (let i = 0; i <= 12; i++) {
      const t = from + ((to - from) * i) / 12;
      const all = corners(moment("sweep", t), hand("L"));
      strike(marionette, rig, moment("sweep", t));
      const palm = rig.point("handL", PALM);
      const off = Math.atan2(palm[0], palm[2]) - sweepAt(t)!;
      expect(Math.abs(Math.atan2(Math.sin(off), Math.cos(off))), `turn at ${t.toFixed(2)}`).toBeLessThan(0.06);
      expect(palm[1], `height at ${t.toFixed(2)}`).toBeLessThan(1.7);
      expect(lowest(all)).toBeGreaterThan(0.1);
      const wide = Math.max(...all.map((p) => Math.hypot(p[0], p[2])));
      expect(wide, `reach at ${t.toFixed(2)}`).toBeGreaterThan(reach - 0.35);
      expect(wide, `reach at ${t.toFixed(2)}`).toBeLessThan(reach + 0.15);
    }
  });

  it("is out of sight before it falls, and lands at the second of the blow on a fist and both feet", () => {
    const { up, lands } = ATTACKS.drop;
    expect(lowest(corners(moment("drop", up)))).toBeLessThan(0.3);
    expect(lowest(corners(moment("drop", 1.4)))).toBeGreaterThan(9);
    expect(lowest(corners(moment("drop", lands - 0.1)))).toBeGreaterThan(1);
    const landed = moment("drop", lands + 0.05);
    for (const bones of [hand("R"), body.filter(({ bone }) => bone === "footL"), body.filter(({ bone }) => bone === "footR")]) {
      const low = lowest(corners(landed, bones));
      expect(low).toBeLessThan(0.12);
      expect(low).toBeGreaterThan(-0.015);
    }
  });

  it.each([11, 6])("flies its hand where the rules say, when a post leaves it %i m", (reach) => {
    for (let t: number = ATTACKS.hand.out[0]; t <= ATTACKS.hand.back[1] - 0.02; t += 0.05) {
      strike(marionette, rig, moment("hand", t, { reach }));
      const palm = rig.point("handR", onSide(PALM, -1));
      expect(Math.abs(palm[2] - handAt(t, reach)!), `far at ${t.toFixed(2)}`).toBeLessThan(0.3);
      expect(Math.abs(palm[0]), `aside at ${t.toFixed(2)}`).toBeLessThan(0.12);
      expect(palm[1]).toBeGreaterThan(1);
      expect(palm[1]).toBeLessThan(1.4);
    }
  });

  it("raises both hands above its head for the strings, and tears them down as each row falls", () => {
    const { marks, falls } = ATTACKS.strings;
    const high = (t: number): number => {
      strike(marionette, rig, moment("strings", t));
      return Math.min(...SIDES.map(([side, w]) => rig.point(`hand${side}`, onSide(WRIST, w))[1]));
    };
    for (const mark of marks) {
      // The third is marked right after the first has fallen, so the hands are still on their way up again.
      expect(high(mark + 0.05), `mark ${mark}`).toBeGreaterThan(3.4);
      expect(high(mark + falls + 0.02), `fall ${mark + falls}`).toBeLessThan(high(mark + falls - 0.15) - 0.5);
    }
  });

  it("throws the noose forwards from a hand that was above its head", () => {
    const palm = leftPalm(moment("snare", 0.5));
    expect(palm[1]).toBeGreaterThan(3.8);
    const thrown = leftPalm(moment("snare", ATTACKS.snare.throws + 0.02));
    expect(thrown[2]).toBeGreaterThan(1);
    expect(Math.abs(thrown[0])).toBeLessThan(1);
  });

  it("whirls with both hands at the edge of what it hits, and faces him again afterwards", () => {
    const { spins: [from, to], reach } = ATTACKS.whirl;
    for (let t = from + 0.35; t < to - 0.25; t += 0.1) {
      for (const [side, w] of SIDES) {
        const wide = Math.max(...corners(moment("whirl", t), hand(side)).map((p) => Math.hypot(p[0], p[2])));
        expect(wide, `${side} ${w} at ${t.toFixed(2)}`).toBeGreaterThan(reach - 0.25);
        expect(wide, `${side} ${w} at ${t.toFixed(2)}`).toBeLessThan(reach + 0.2);
      }
    }
    strike(marionette, rig, moment("whirl", ATTACKS.whirl.seconds));
    const [neck, nose] = [rig.point("chest", [0, 3, 0]), rig.point("chest", [0, 3, 1])];
    expect(nose[2] - neck[2]).toBeGreaterThan(0.8);
  });

  it("hangs its cracked head within reach while it is slack, turned to him", () => {
    const weak = parts.filter(({ lit }) => lit === "weak");
    for (let t: number = SLUMP.down; t <= SLUMP.seconds - SLUMP.up; t += 0.1) {
      const all = corners(moment("slump", t), weak);
      const mean = all.reduce<Vec3>((sum, p) => [sum[0] + p[0] / all.length, sum[1] + p[1] / all.length, sum[2] + p[2] / all.length], [0, 0, 0]);
      expect(mean[1], `at ${t.toFixed(1)}`).toBeGreaterThan(1.4);
      expect(mean[1], `at ${t.toFixed(1)}`).toBeLessThan(1.9);
      // The crack looks at a man's eyes some metres off, not at the floor.
      const [middle, brow] = [rig.point("head", [0, 3.7, 0]), rig.point("head", [-0.05, 3.86, 0.3])];
      const long = apart(brow, middle);
      expect((brow[2] - middle[2]) / long, `forwards at ${t.toFixed(1)}`).toBeGreaterThan(0.75);
    }
  });

  it("keeps every string tied at both ends", () => {
    for (const [act, { seconds }] of acts) {
      if (act !== "death") for (let i = 0; i <= 40; i++) tied(during(act, (seconds * i) / 40), `${act} ${((seconds * i) / 40).toFixed(2)}`);
    }
  });

  it("leads over between acts above the floor, with its strings on", () => {
    const { sweep, drop, strings, whirl } = ATTACKS;
    for (const [act, at, next] of [["idle", 1, "sweep"], ["walk", 0.5, "drop"], ["walk", 0.9, "hand"], ["idle", 2.8, "strings"], ["walk", 0.2, "whirl"], ["sweep", sweep.seconds, "walk"], ["drop", drop.seconds, "idle"], ["strings", strings.seconds, "snare"], ["whirl", whirl.seconds, "slump"], ["whirl", 2, "slump"], ["slump", SLUMP.seconds, "idle"]] as const) {
      for (let i = 0; i <= 8; i++) {
        const t = i / 60;
        const m = during(next, t, { before: { act, t: at }, way: 3 + pace(next) * t });
        expect.soft(lowest(corners(m)), `${act} to ${next} ${t.toFixed(2)}`).toBeGreaterThan(-0.03);
        tied(m, `${act} to ${next} ${t.toFixed(2)}`);
      }
    }
  });

  it("keeps a foot where it stands as it walks", () => {
    let stood = 0;
    for (const [side, w, late] of [["L", 1, 0], ["R", -1, 0.5]] as const) {
      let last: Vec3 | undefined;
      for (let i = 0; i <= 480; i++) {
        const way = (i / 480) * STRIDE * 2;
        const phase = (way / STRIDE + late) % 1;
        strike(marionette, rig, moment("walk", way / 2.4, { way, speed: { ahead: 2.4, left: 0 } }));
        const toe = rig.point(`foot${side}`, onSide([marionette.bones[rig.at("footL")]!.at[0], 0, TOE], w));
        const now: Vec3 = [toe[0], toe[1], toe[2] + way];
        if (last && phase > 0.02 && phase < STANDS - 0.01) {
          stood++;
          expect(apart(now, last), `${side} at ${phase.toFixed(3)}`).toBeLessThan(0.004);
        }
        last = phase > 0.02 && phase < STANDS - 0.01 ? now : undefined;
      }
    }
    expect(stood).toBeGreaterThan(200);
  });

  it("does not drag a foot that stands during a blow", () => {
    for (const [act, side, from, to, z] of [
      ["sweep", "L", 0.68, 0.9, TOE], ["sweep", "R", 0.68, 0.9, HEEL], ["drop", "L", 2.02, 2.45, HEEL], ["drop", "R", 2.02, 2.45, TOE],
      ["hand", "L", 0.62, 1.9, HEEL], ["hand", "R", 0.62, 1.9, TOE], ["snare", "L", 0.42, 1.44, HEEL], ["slump", "L", 0.62, 2.05, TOE], ["slump", "R", 0.62, 2.05, TOE],
    ] as const) {
      const w = side === "L" ? 1 : -1;
      const places = Array.from({ length: 21 }, (_, i) => {
        strike(marionette, rig, moment(act, from + ((to - from) * i) / 20));
        return rig.point(`foot${side}`, onSide([marionette.bones[rig.at("footL")]!.at[0], 0, z], w));
      });
      for (const p of places) expect.soft(apart(p, places[0]!), `${act} ${side}`).toBeLessThan(0.02);
    }
  });

  it("ends a round where it began", () => {
    for (const [act, seconds, stride] of [["idle", 4, 0], ["walk", 1.6, STRIDE]] as const) {
      const [a, b] = [0, 1].map((k) => corners(moment(act, k * seconds, { time: 5, way: 3 + k * stride, speed: { ahead: stride / seconds, left: 0 } })));
      expect(farthest(a!, b!), act).toBeLessThan(0.002);
    }
  });

  it("begins and ends every act near the idle, so that the short lead-over is enough", () => {
    // Its cloth may still be swinging out.
    const cloth = /^(skirt|scarf)/;
    for (const [of, most] of [[body.filter(({ bone, bend }) => !cloth.test(bone) && !cloth.test(bend?.([0, 0, 0]).bone ?? "")), 0.17], [body, 0.35]] as const) {
      const rest = corners(moment("idle", 0), of);
      for (const [act, { seconds }] of acts) {
        if (act !== "rise" && act !== "death") expect.soft(farthest(corners(moment(act, seconds, { time: 0 }), of), rest), `${act} ends`).toBeLessThan(act === "whirl" || act === "walk" ? 1.3 : most);
        if (act !== "rise" && act !== "walk") expect.soft(farthest(corners(moment(act, 0), of), rest), `${act} begins`).toBeLessThan(most);
      }
    }
  });

  it("moves without a jump in any act", () => {
    // Metres a second. The rules themselves carry the sweeping hand 3.5 radians round in 0.3 s at 4.6 m, which is 54;
    // the flying hand sets off at 58; and it falls 11 m in 0.45 s, 59 at the end. The whirl hits from the moment it
    // begins, so the arms fly out of the wound-up pose within a tenth of a second. The noose is thrown by an arm that turns
    // over in 0.14 s. The rest is what a string does when it is jerked or let go: both hands are torn up from the hips to
    // over the head in 0.2 s for the rows, an arm falls, or is flung out for the bow and let go again, in a seventh of one, and in the idle the
    // head is snapped upright in 0.08 s. Hands are a quarter larger than modelled, and so are their fingertips' ways.
    const limits: Readonly<Record<string, number>> = { sweep: 75, drop: 80, hand: 78, snare: 68, whirl: 70, strings: 56, slump: 45, death: 38, rise: 56, walk: 22, idle: 16 };
    for (const [act, { seconds }] of acts) {
      let last: ReturnType<typeof cornersOf> | undefined;
      let [worst, when, which]: [number, number, string] = [0, 0, ""];
      for (let i = 0; i <= seconds * 60; i++) {
        strike(marionette, rig, during(act, i / 60));
        const now = cornersOf(marionette, rig, body);
        now.forEach(({ part, points }, k) => {
          const fast = last ? farthest(points, last[k]!.points) * 60 : 0;
          if (fast > worst) [worst, when, which] = [fast, i / 60, part.bone];
        });
        last = now;
      }
      if (process.env.TELL) console.log(`${act} ${worst.toFixed(1)} m/s at ${when.toFixed(2)} ${which}`);
      expect.soft(worst, `${which} in ${act} at ${when.toFixed(2)}`).toBeLessThan(limits[act]!);
    }
  }, 30000);

  it("warns of each attack with an outline of its own within 0.3 s", () => {
    // Filled squares of 8 cm as he sees it, from in front, its cross left out.
    const outline = (act: string, t: number): Set<string> => {
      const cells = new Set<string>();
      const points = corners(moment(act, t));
      for (let i = 0; i < points.length; i += 3) {
        const [a, b, c] = [points[i]!, points[i + 1]!, points[i + 2]!];
        for (let u = 0; u <= 1; u += 0.2) for (let v = 0; u + v <= 1; v += 0.2) cells.add([0, 1].map((k) => Math.floor((a[k]! + (b[k]! - a[k]!) * u + (c[k]! - a[k]!) * v) / 0.08)).join());
      }
      return cells;
    };
    const shared = (a: Set<string>, b: Set<string>): number => {
      const both = [...a].filter((cell) => b.has(cell)).length;
      return both / (a.size + b.size - both);
    };
    const warnings = [...Object.keys(ATTACKS), "idle"].map((act) => [act, outline(act, 0.3)] as const);
    warnings.forEach(([act, a], i) => warnings.slice(i + 1).forEach(([other, b]) => {
      if (process.env.TELL) console.log(`${act} and ${other} share ${shared(a, b).toFixed(2)}`);
      expect.soft(shared(a, b), `${act} and ${other}`).toBeLessThan(0.62);
    }));
  });

  it("hangs its hand over the bare wrist before it flies", () => {
    for (const t of [0.4, 0.5, 0.65, 0.8]) {
      strike(marionette, rig, moment("hand", t));
      const [stump, wrist] = [rig.point("foreR", onSide(WRIST, -1)), rig.point("handR", onSide(WRIST, -1))];
      expect(apart(stump, wrist), `at ${t}`).toBeGreaterThan(0.25);
      expect(wrist[1], `at ${t}`).toBeGreaterThan(3.6);
    }
  });

  it("looks at him all the while it whirls", () => {
    const { spins: [from, to] } = ATTACKS.whirl;
    for (let t = from + 0.1; t < to - 0.1; t += 0.05) {
      strike(marionette, rig, moment("whirl", t));
      expect(rig.point("head", [0, 3.7, 1])[2] - rig.point("head", [0, 3.7, 0])[2], `at ${t.toFixed(2)}`).toBeGreaterThan(0.8);
    }
  });

  it("is let go string by string in the end, and one hand is held up to the last", () => {
    const cut = cutAt("death", 0);
    expect(names.map(cut)).toEqual(names.map(() => 0));
    const held = (t: number): StringName[] => names.filter((name) => cutAt("death", t)(name) === 0);
    const left = [0, 0.3, 0.6, 0.9, 1.1, 1.4, 1.7, 1.9].map((t) => held(t).length);
    left.forEach((n, i) => i && expect(n).toBeLessThanOrEqual(left[i - 1]!));
    expect(held(1.7)).toEqual(["WristL"]);
    expect(held(1.9)).toEqual([]);
    const high = (t: number): number => {
      strike(marionette, rig, moment("death", t));
      return rig.point("handL", WRIST)[1];
    };
    expect(high(1.7)).toBeGreaterThan(1.5);
    expect(high(2.2)).toBeLessThan(0.3);
  });

  it("lets its skirt lag behind the hips and swing over after them", () => {
    const hem = (t: number): number => {
      strike(marionette, rig, moment("snare", t));
      return rig.point("skirtBBL", [0.18, 0.48, -0.4])[2] - rig.point("hips", [0, 2.1, 0.05])[2];
    };
    // The lunge begins at 0.71 and is over at 0.92.
    expect(hem(0.88)).toBeLessThan(hem(0.55) - 0.15);
    expect(hem(1.1)).toBeGreaterThan(hem(0.88) + 0.15);
  });

  it("loses its head in the end, and it comes to lie on the floor", () => {
    const skull = body.filter(({ bone }) => bone === "head" || bone === "jaw");
    for (const t of [1.7, 2.5]) {
      expect(lowest(corners(moment("death", t), skull))).toBeLessThan(0.05);
      const neck = rig.point("chest", [0, 3.48, 0.1]);
      expect(apart(rig.point("head", [0, 3.48, 0.1]), neck)).toBeGreaterThan(0.5);
    }
  });

  /** A seed for each part of the fight: what is seen in one from the start is worn from the start. */
  const inPhase = (phase: number, act: string, t: number, more: Partial<Moment> = {}): Moment => during(act, t, { phase, seed: 100 + phase, ...more });
  const at = (m: Moment, bone: string, p: Vec3): Vec3 => {
    strike(marionette, rig, m);
    return rig.point(bone, p);
  };

  it.each([1, 2])("strikes where it always did in part %i of the fight, with the palms and the bare wrist in the same places", (phase) => {
    const { sweep, drop, hand: flies, strings, snare, whirl } = ATTACKS;
    const [palmL, palmR, wristR] = [["handL", PALM], ["handR", onSide(PALM, -1)], ["foreR", onSide(WRIST, -1)]] as const;
    for (const [act, from, to, places] of [
      ["sweep", 0.24, sweep.blow[1], [palmL]], ["drop", 0.24, 2.7, [palmL, palmR, ["footL", [0.2, 0, TOE]], ["footR", [-0.2, 0, TOE]]]], ["hand", 0.24, flies.back[1] + 0.1, [palmL, palmR, wristR]],
      ["strings", 0.24, strings.marks[2] + strings.falls + 0.4, [palmL, palmR]], ["snare", 0.24, 1.56, [palmL, palmR]], ["whirl", 0.24, whirl.spins[1], [palmL, palmR]],
    ] as const) {
      expect(to).toBeLessThan(ATTACKS[act].seconds);
      for (let t = from; t <= to; t += 0.02) for (const [bone, p] of places) {
        expect(apart(at(during(act, t, { seed: 100 + phase }), bone, p as Vec3), at(inPhase(phase, act, t), bone, p as Vec3)), `${bone} in ${act} at ${t.toFixed(2)}`).toBeLessThan(0.001);
      }
    }
    expect([drop.lands, snare.throws].every((t) => t > 0.24)).toBe(true);
  });

  it.each([1, 2])("can be shot where the rules know it in part %i of the fight", (phase) => {
    const weak = parts.filter(({ lit }) => lit === "weak");
    const middle = (points: Vec3[]): Vec3 => [0, 1, 2].map((k) => points.reduce((sum, p) => sum + p[k]!, 0) / points.length) as unknown as Vec3;
    for (const [act, { seconds }] of acts) {
      if (act === "rise" || act === "death") continue;
      for (let i = 0; i <= 60; i++) {
        const t = (seconds * i) / 60;
        const [was, is] = [during(act, t, { seed: 100 + phase }), inPhase(phase, act, t)];
        const words = `${act} at ${t.toFixed(2)}`;
        expect.soft(apart(middle(corners(was, weak)), middle(corners(is, weak))), `the crack in ${words}`).toBeLessThan(0.06);
        for (const [bone, p] of [["head", [0, 3.7, 0.14]], ["chest", [0, 3, 0.1]], ["hips", [0, 2.1, 0.05]]] as const) expect.soft(apart(at(was, bone, p), at(is, bone, p)), `${bone} in ${words}`).toBeLessThan(0.06);
      }
    }
  });

  it.each([1, 2])("stays above the floor and keeps the strings that are left in part %i of the fight", (phase) => {
    const left = names.filter((name) => !(name in TORN && (phase === 2 || name === "ShoulderR" || name === "ElbowR")));
    expect(names.length - left.length).toBe(phase * 2);
    for (const [act, { seconds }] of acts) for (let i = 0; i <= 40; i++) {
      const m = inPhase(phase, act, (seconds * i) / 40);
      expect.soft(lowest(corners(m)), `${act} ${m.t.toFixed(2)}`).toBeGreaterThan(-0.02);
      if (act === "death") continue;
      strike(marionette, rig, m);
      for (const name of names) {
        const from = rig.bones[rig.at(`string${name}`)]!.at;
        const end = rig.point(`string${name}`, [from[0], from[1] - STRING, from[2]]);
        const [top, joint] = endsOf(rig, name);
        if (left.includes(name)) expect.soft(apart(end, joint), `${name} in ${act}`).toBeLessThan(0.01);
        else expect.soft(top[1] - end[1], `${name} in ${act}`).toBeGreaterThan(1);
      }
    }
  });

  it("breaks down while it falls into its slump, and never with a jump", () => {
    // A whole fight at sixty pictures a second, led over as the page does it: act, how long, which part.
    const fight: readonly (readonly [string, number, number])[] = [
      ["idle", 1, 0], ["sweep", 2.1, 0], ["walk", 0.7, 0], ["slump", 3, 1], ["idle", 4, 1], ["hand", 2.5, 1], ["walk", 1.4, 1], ["whirl", 3.4, 1], ["slump", 3, 1], ["idle", 0.4, 1], ["strings", 1, 1],
      ["slump", 3, 2], ["idle", 5, 2], ["snare", 1.9, 2], ["walk", 2.4, 2], ["drop", 3.2, 2], ["walk", 0.35, 2], ["sweep", 2.1, 2], ["idle", 0.35, 2], ["whirl", 2, 2], ["slump", 3, 2], ["walk", 2, 2], ["hand", 2.5, 2], ["idle", 0.5, 2], ["strings", 3, 2], ["idle", 0.5, 2],
    ];
    // One part of each bone will do.
    const few = body.filter(({ bone }, i) => body.findIndex((other) => other.bone === bone) === i);
    const ends = (): Vec3[] => names.map((name) => {
      const [x, y, z] = rig.bones[rig.at(`string${name}`)]!.at;
      return rig.point(`string${name}`, [x, y - STRING, z]);
    });
    let speed = { ahead: 0, left: 0 };
    let [time, way, cracks]: [number, number, number] = [0, 0, 0];
    let before: Moment["before"];
    let last: { points: Vec3[]; strings: Vec3[]; whole: Vec3[]; held: Vec3[] } | undefined;
    for (const [act, seconds, phase] of fight) {
      // The same without any wear, to measure it by: a whirl that is cut short is wound back in a tenth of a second.
      let [worst, when, whole]: [number, number, number] = [0, 0, 0];
      const start = cracks;
      for (let i = 0; i < Math.round(seconds * 60); i++) {
        const t = i / 60;
        speed = { ahead: speed.ahead + (pace(act) - speed.ahead) * 0.28, left: 0 };
        const m = moment(act, t, { since: t, time, way, speed, phase, seed: 7, ...(before && { before }) });
        const unworn = corners({ ...m, phase: 0, seed: 8 }, few);
        const held = ends();
        const points = corners(m, few);
        const strings = ends();
        if (last) {
          const fast = farthest(points, last.points) * 60;
          if (fast > worst) [worst, when] = [fast, t];
          whole = Math.max(whole, farthest(unworn, last.whole) * 60);
          expect.soft(farthest(strings, last.strings), `strings in ${act} at ${t.toFixed(2)} of part ${phase}`).toBeLessThan(Math.max(1.5, farthest(held, last.held) * 1.25));
        }
        last = { points, strings, whole: unworn, held };
        const now = marionette.glow(act, t, m).cracks!;
        if (act !== "slump" || t > 0.6 || phase <= start + 0.2) expect.soft(Math.abs(now - phase), `cracks in ${act} at ${t.toFixed(2)}`).toBeLessThan(0.2);
        else expect.soft(now).toBeGreaterThan(cracks - 0.05);
        cracks = now;
        [time, way] = [time + 1 / 60, way + speed.ahead / 60];
      }
      before = { act, t: seconds };
      if (process.env.TELL) console.log(`${act} in part ${phase}: ${worst.toFixed(1)} m/s at ${when.toFixed(2)}, unworn ${whole.toFixed(1)}`);
      expect.soft(worst, `${act} in part ${phase} at ${when.toFixed(2)}`).toBeLessThan(Math.max(18, whole * 1.25));
    }
  }, 30000);

  it("is as whole as ever when nobody says which part of the fight it is", () => {
    for (const act of ["idle", "walk", "sweep", "slump"]) expect(farthest(corners(during(act, 0.4)), corners(during(act, 0.4, { phase: 0, seed: 1 })))).toBe(0);
    expect(marionette.glow("idle", 1, moment("idle", 1)).cracks).toBe(0);
  });

  it("is posed fast enough to be drawn sixty times a second", () => {
    const out = new Float32Array(marionette.bones.length * 12);
    const each = (): number => {
      const from = performance.now();
      for (let i = 0; i < 400; i++) {
        strike(marionette, rig, moment("sweep", (i % 100) / 50));
        rig.write(out, 0, rig.world("cross"));
      }
      return (performance.now() - from) / 400;
    };
    each();
    const took = Math.min(each(), each(), each());
    if (process.env.TELL) console.log(`posed in ${took.toFixed(3)} ms`);
    // The plan is 0.6 ms; other tests run beside this one.
    expect(took).toBeLessThan(1.2);
  });
});
