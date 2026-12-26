import { type Mesh, Matrix4, Scene, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { STEP } from "../../../src/arena/banisher";
import { POSTS } from "../../../src/arena/place";
import { MIDNIGHT } from "../../../src/arena/waves";
import type { CameraShot } from "../../../src/ui/campaign/town/motion";
import { createRig, pose } from "../../../src/ui/campaign/town/pose";
import { BONES, JOINT } from "../../../src/ui/campaign/town/skeleton";
import { heartAt } from "./clock";
import { marionette } from "../creatures/marionette";
import { Rig, strike } from "../creatures/rig";
import { CUTS, HALFWAY, liftAt, LOOKS, shotAt } from "./scene-cameras";
import { AHEAD, giveWay, stareAt } from "./scene-hero";
import { BARS, handAt, hourAt, layMidnight, STRINGS, stringOf } from "./scene-lights";
import { closesAt, createDome, domeAt } from "./scene-dome";
import type { TownView } from "../../../src/ui/campaign/town/view";
import { BENDS, CLOUDS, createSky, skyAt, WREATH } from "./scene-storm";
import { createStrokes, MOST, PIECES, Strokes } from "./scene-strokes";
import { barsAt, flashAt, hauledAt, squeezeAt, TITLE, titleAt } from "./scene-title";

const { strikes, stages, rises, lands, ends, opens, hero, boss } = MIDNIGHT;
const DT = 1 / 60;
type P3 = readonly number[];
const far = (a: P3, b: P3): number => Math.hypot(...a.map((v, i) => v - b[i]!));
const gaze = ({ eye, at }: CameraShot): number[] => {
  const d = at.map((v, i) => v - eye[i]!);
  return d.map((v) => v / Math.hypot(...d));
};
const degrees = (a: CameraShot, b: CameraShot): number => (Math.acos(Math.min(1, gaze(a).reduce((sum, v, i) => sum + v * gaze(b)[i]!, 0))) * 180) / Math.PI;
/** The page's own camera behind him: `CAMERA` in page.ts. */
const behind = (x: number, z: number, yaw: number, pitch: number): CameraShot => {
  const f = [Math.sin(yaw) * Math.cos(pitch), -Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
  const eye: [number, number, number] = [x - Math.cos(yaw) * 0.62 - f[0]! * 3.1, 1.62 - f[1]! * 3.1, z + Math.sin(yaw) * 0.62 - f[2]! * 3.1];
  return { eye, at: [eye[0] + f[0]! * 5, eye[1] + f[1]! * 5, eye[2] + f[2]! * 5], fov: 58 };
};
const PLACED = behind(hero.x, hero.z, 0, -0.08);
/** Where he fell the last nightmare: anywhere, looking anywhere. */
const BEFORE = [[0, 0, 0], [5, 8, 2.8], [-9, -6, -1.9], [10, 2, 3.1], [0, -12, 0.6]].map(([x, z, yaw]) => ({ x: x!, z: z!, follow: behind(x!, z!, yaw!, 0.1) }));
const placedAt = (t: number): CameraShot => shotAt(t, t < stages ? BEFORE[0]!.follow : PLACED);
const times = (from: number, to: number): number[] => Array.from({ length: Math.round((to - from) / DT) + 1 }, (_, i) => from + i * DT);

describe("the cameras of midnight", () => {
  it("cut on the strokes of the bell, when it begins to fall, once while it hangs still on its way down, and as it lands", () => {
    for (const cut of CUTS) expect([...strikes, rises, HALFWAY, lands] as number[]).toContain(cut);
    expect(CUTS[0]).toBe(stages);
    expect(CUTS).toContain(opens);
  });
  it("change in one picture there, and never jump anywhere else", () => {
    let before = placedAt(0);
    let was = 0;
    const jumps: number[] = [];
    for (const t of times(DT, ends + 0.3)) {
      const now = placedAt(t);
      const cut = CUTS.find((when) => was < when && t >= when);
      const jumped = far(now.eye, before.eye) > 0.3 || degrees(now, before) > 5 || Math.abs(now.fov - before.fov) > 3;
      if (jumped) jumps.push(t);
      if (cut === undefined) expect(jumped, `at ${t.toFixed(2)} s: ${far(now.eye, before.eye).toFixed(2)} m, ${degrees(now, before).toFixed(1)} degrees, ${(now.fov - before.fov).toFixed(1)} of the lens`).toBe(false);
      [before, was] = [now, t];
    }
    // The first cut is measured in the test below: before it he may stand anywhere.
    expect(jumps.filter((t) => t > stages + 0.1)).toHaveLength(CUTS.length - 1);
  });
  it("leave the fight without a jerk, wherever he stands", () => {
    for (const { follow } of BEFORE) {
      expect(shotAt(0, follow)).toEqual(follow);
      let before = follow;
      let turned = 0;
      for (const t of times(DT, stages - DT)) {
        const now = shotAt(t, follow);
        expect(far(now.eye, before.eye)).toBeLessThan(0.45);
        turned = Math.max(turned, degrees(now, before));
        before = now;
      }
      // Half a turn in a second and a half is fast, but it has to end at the clock.
      expect(turned).toBeLessThan(6.5);
      expect(degrees(before, { eye: before.eye, at: [0, 17, 78], fov: 50 })).toBeLessThan(9);
    }
  });
  it("rise over the posts on the way out, from wherever he stands", () => {
    const inside = ([x, y, z]: P3): boolean => POSTS.some((post) => y! < post.h + 0.1 && Math.hypot(x! - post.x, z! - post.z) < post.r + 0.15);
    let [starts, through, fastest] = [0, 0, 0];
    for (let x = -11; x <= 11; x++) for (let z = -11; z <= 11; z++) for (let yaw = 0; yaw < 6.28; yaw += 0.4) {
      const follow = behind(x, z, yaw, -0.05);
      // The player's own camera comes closer when a post is behind him, so it never starts in one.
      if (Math.hypot(x, z) > 12 || inside([x, 0, z]) || inside(follow.eye)) continue;
      starts++;
      let before = follow;
      let hit = false;
      for (const t of times(DT, stages - DT)) {
        const now = shotAt(t, follow);
        hit ||= inside(now.eye);
        fastest = Math.max(fastest, far(now.eye, before.eye));
        before = now;
      }
      if (hit) through++;
    }
    expect(starts).toBeGreaterThan(5000);
    expect(through).toBe(0);
    expect(fastest).toBeLessThan(0.45);
  });
  it("look somewhere else at the moment he is set in his place", () => {
    for (const { follow } of BEFORE) {
      const [was, is] = [shotAt(stages - DT, follow), shotAt(stages, PLACED)];
      expect(far(was.eye, is.eye)).toBeGreaterThan(8);
    }
  });
  it("give him back his own eyes without a seam", () => {
    const [last, first] = [shotAt(ends - DT, PLACED), shotAt(ends, PLACED)];
    expect(first).toEqual(PLACED);
    expect(far(last.eye, first.eye)).toBeLessThan(0.02);
    expect(degrees(last, first)).toBeLessThan(0.5);
    expect(Math.abs(last.fov - first.fov)).toBeLessThan(0.1);
    expect(last.lit!.amount).toBeLessThan(0.01);
    // It takes him at least half a second.
    expect(far(shotAt(ends - 0.5, PLACED).eye, PLACED.eye)).toBeGreaterThan(2);
  });
  it("go through nothing", () => {
    for (const t of times(stages, ends)) {
      const { eye: [x, y, z] } = shotAt(t, PLACED);
      expect(y, `floor at ${t}`).toBeGreaterThan(0.25);
      for (const post of POSTS) if (y < post.h + 0.25) expect(Math.hypot(x - post.x, z - post.z), `post at ${t}`).toBeGreaterThan(post.r + 0.3);
      // He is about half a metre wide with his coat; a metre keeps the near edge of the picture out of him.
      for (const stands of t < lands ? [hero.z + AHEAD] : [hero.z, hero.z + AHEAD]) expect(Math.hypot(x - hero.x, z - stands), `him at ${t}`).toBeGreaterThan(1);
      // Until it is down there is only air above its place.
      if (t > rises) expect(Math.hypot(x - boss.x, z - boss.z), `the Marionette at ${t}`).toBeGreaterThan(1.8);
    }
  });
  it("show its soles first, then its legs, and keep its face until it is down", () => {
    // It looks towards -z, so whoever stands behind it sees no face.
    for (const t of times(rises + DT, lands - DT)) expect(shotAt(t, PLACED).eye[2], `at ${t}`).toBeGreaterThan(boss.z + 1.8);
    const looks = shotAt(LOOKS + 0.1, PLACED);
    expect(looks.eye[2]).toBeLessThan(boss.z - 3);
    expect(looks.fov).toBeLessThan(35);
  });
  it("keep to where its feet are while it is let down", () => {
    expect(liftAt(rises)).toBeCloseTo(9.4);
    expect(liftAt(HALFWAY)).toBeCloseTo(3.6);
    expect(liftAt(lands)).toBeCloseTo(0);
    const rig = new Rig(marionette.bones);
    for (const t of times(rises, lands)) {
      strike(marionette, rig, { act: "rise", t: t - rises, time: 0, seed: 1, way: 0, speed: { ahead: 0, left: 0 } });
      const hips = rig.point("hips", marionette.bones.find(({ name }) => name === "hips")!.at)[1];
      strike(marionette, rig, { act: "rise", t: lands - rises, time: 0, seed: 1, way: 0, speed: { ahead: 0, left: 0 } });
      const down = rig.point("hips", marionette.bones.find(({ name }) => name === "hips")!.at)[1];
      expect(Math.abs(hips - down - liftAt(t)), `at ${t}`).toBeLessThan(0.45);
    }
  });
  it("answer the same for the same second", () => {
    for (const t of [0.7, 2, 5.9, 8.4, 11.6]) expect(shotAt(t, PLACED)).toEqual(shotAt(t, PLACED));
  });
});

describe("what midnight is painted with", () => {
  const lay = (t: number): Strokes => {
    const to = new Strokes();
    const block = t < rises ? null : ({ id: 1, x: boss.x, z: boss.z, heading: Math.PI, t: t - rises } as Parameters<typeof layMidnight>[1]["block"]);
    layMidnight(to, { t, clock: t + 100, hero, block, heart: [...heartAt(0, 1)] });
    return to;
  };
  it("stays within its triangles, and never runs out of strokes", () => {
    let most = 0;
    for (const t of times(0, ends)) most = Math.max(most, lay(t).count);
    expect(most).toBeGreaterThan(500);
    expect(most).toBeLessThan(MOST);
    expect(MOST * PIECES * 2 + (CLOUDS + WREATH) * BENDS * 2 + 12).toBeLessThanOrEqual(30_000);
  });
  it("lays nothing that is not a number", () => {
    for (const t of [0.4, 2.45, 4, 6.7, 7.7, 8, 8.6, 9.5, 10.6, 11.35, 11.7]) {
      const { data, count } = lay(t);
      expect(data.subarray(0, count * 20).every(Number.isFinite), `at ${t}`).toBe(true);
    }
  });
  it("has gone by itself when the scene is over", () => {
    expect(lay(ends).count).toBe(0);
    expect(skyAt(ends).blown).toBe(1);
    expect(domeAt(ends).much).toBe(0);
    expect(barsAt(ends)).toBe(0);
    expect(barsAt(0)).toBe(0);
  });
  it("takes everything out of the picture when there is no scene, at whatever second it is skipped", () => {
    const view = { scene: new Scene(), shared: {} } as unknown as TownView;
    const [sky, layer, dome] = [createSky(view), createStrokes(view), createDome(view)];
    const seen = (): boolean[] => view.scene.children.map((thing) => (thing as Mesh).visible);
    expect(seen()).toEqual([false, false, false]);
    for (const t of [0.6, 3, 7, 8.4, 10, 11.6]) {
      sky.show(skyAt(t));
      dome.show(domeAt(t));
      layer.strokes.add([0, 0, 0], [0, 1, 0], [0, 2, 0], 1, [1, 1, 1], 1, 1);
      layer.show();
      expect(seen()).toEqual([true, true, true]);
      sky.show(null);
      dome.show(null);
      layer.strokes.clear();
      layer.show();
      expect(seen()).toEqual([false, false, false]);
    }
    sky.dispose();
    dome.dispose();
    layer.dispose();
    expect(view.scene.children).toHaveLength(0);
  });
  it("lights the hours where the gold is in the floor, twelve towards the clock", () => {
    expect(Math.cos(hourAt(12))).toBeCloseTo(1);
    // Three is on the right of whoever looks at the clock.
    expect(Math.sin(hourAt(3))).toBeCloseTo(-1);
  });
  it("sends every string off after the last stroke and has it taut before the fall", () => {
    for (let i = 0; i < STRINGS; i++) {
      const { leaves, end } = stringOf(i);
      expect(leaves).toBeGreaterThan(opens);
      expect(leaves + 0.6).toBeLessThan(rises);
      expect(Math.hypot(end[0], end[2])).toBeLessThan(13);
      expect(end[1]).toBeGreaterThan(8);
    }
  });
  it("has the sky full of storm at the held breath, and turns it with the bell", () => {
    expect(domeAt(0.4).much).toBe(0);
    let before = 0;
    for (const t of times(0.5, lands)) {
      const { much } = domeAt(t);
      expect(much).toBeGreaterThanOrEqual(before - 1e-9);
      before = much;
    }
    expect(domeAt(strikes[10]).much).toBeGreaterThan(1);
  });
  it("writes the twelve hours, and has the hand on each as it is struck", () => {
    expect(BARS).toHaveLength(12);
    // Four is written IIII on a dial, between two serifs.
    expect(BARS[3]).toHaveLength(6);
    strikes.forEach((when, i) => expect(handAt(when)).toEqual({ hour: i + 1, fresh: 1 }));
    expect(handAt(2.1).hour).toBe(1);
  });
  it("closes the night in for the held breath, and tears it open with the twelfth stroke", () => {
    expect(closesAt(strikes[10])).toBe(0);
    expect(closesAt(opens - DT)).toBe(1);
    expect(squeezeAt(opens - DT)).toBeCloseTo(0.62);
    // Even then more than half of the picture is left.
    expect(2 * 0.128 * 1.62).toBeLessThan(0.45);
    expect(closesAt(opens)).toBe(0);
    expect(squeezeAt(opens)).toBeLessThan(-0.4);
    expect(flashAt(opens - DT)).toBe(0);
    expect(flashAt(opens)).toBeGreaterThan(0.8);
    expect(flashAt(opens + 0.35)).toBeLessThan(0.05);
    expect(flashAt(ends)).toBeLessThan(0.001);
  });
  it("hauls the name up out of the way by the time the fight goes on", () => {
    expect(hauledAt(ends - 0.4)).toBe(0);
    expect(hauledAt(ends)).toBeCloseTo(1);
  });
  it("names it as it looks up, after the landing", () => {
    expect(TITLE.from).toBeGreaterThan(lands + 0.3);
    expect(titleAt(TITLE.from - DT)).toBe(0);
    expect(Math.abs(ends - TITLE.from + TITLE.stands + TITLE.fades - 2.5)).toBeLessThan(0.1);
  });
});

describe("the banisher at midnight", () => {
  it("lowers his weapon, holds his hat, and has his weapon up again when it is over", () => {
    expect(stareAt(0, hero, 0, 0)).toMatchObject({ off: 0, turn: 0, ahead: 0 });
    expect(stareAt(2, hero, 0, 0).off).toBe(1);
    expect(stareAt(5.5, hero, 0, 0).hat).toBe(1);
    expect(stareAt(ends - 0.03, hero, 0, 0).off).toBe(0);
    const end = stareAt(ends, hero, 0, 0);
    expect(end).toMatchObject({ off: 0, turn: 0, hat: 0, ahead: 0 });
    for (const one of [end.look.yaw, end.look.nod, end.bow, end.drag.x]) expect(Math.abs(one)).toBeLessThan(0.02);
  });
  it("turns to the clock before the picture cuts away from him", () => {
    const { turn } = stareAt(1.3, { x: 0, z: 0 }, 2.5, 0);
    expect(turn).toBeCloseTo(-2.5);
    expect(stareAt(stages, hero, 0, 0).turn).toBe(0);
  });
  it("steps back on planted feet", () => {
    const rig = createRig();
    const joint = (bone: "footL" | "footR"): Vector3 => new Vector3((bone === "footL" ? 1 : -1) * JOINT.ankle[0], JOINT.ankle[1], JOINT.ankle[2]).applyMatrix4(new Matrix4().fromArray(rig.bones, BONES.indexOf(bone) * 16));
    let before: { feet: Vector3[]; legs: number[] } | null = null;
    const slid = [0, 0];
    for (let t = lands - 2 * STEP; t < ends; t += STEP) {
      const stare = stareAt(t, hero, 0, 5);
      pose(rig, { x: hero.x, y: 0, z: hero.z + stare.ahead, heading: 0, scale: 1 }, { time: 5, speed: 0, stride: 0, rest: "hang", look: { yaw: 0, nod: 0 }, talking: 0 });
      if (stare.shies !== null) giveWay(rig.bones, rig.legs, 0, stare.ahead, stare.shies);
      const now = { feet: [joint("footL"), joint("footR")], legs: [...rig.legs] };
      if (before) {
        now.feet.forEach((foot, i) => {
          const goes = foot.distanceTo(before!.feet[i]!);
          expect(goes, `foot ${i} at ${t}`).toBeLessThan(0.06);
          if (foot.y < 0.092 && before!.feet[i]!.y < 0.092) slid[i]! += goes;
        });
      }
      for (const at of [0, 9]) expect(new Vector3(...now.legs.slice(at, at + 3)).distanceTo(new Vector3(...now.legs.slice(at + 3, at + 6)))).toBeCloseTo(0.435, 2);
      before = now;
    }
    for (const way of slid) expect(way).toBeLessThan(0.03);
  });
});
