import { execFileSync } from "node:child_process";
import { describe, expect, it } from "vitest";
import { weaponStats } from "../../../src/arena/weapons";
import { tuneOf } from "../../../src/levels/bars";
import { FOES } from "../../../src/levels/foes";
import { footing } from "../../../src/levels/ground";
import { LEVELS } from "../../../src/levels/index";
import { bossOf, doingOf, skipMeeting } from "../../../src/levels/meet";
import { advance, createWorld } from "../../../src/levels/play";
import { LEVEL_NAMES, STAND, STEP, type World } from "../../../src/levels/world";
import type { CameraShot } from "../../../src/ui/campaign/town/motion";
import { MEETS } from ".";
import { CREATURES } from "../creatures";

/** What every scene in which he meets a boss must keep to. LEVEL=<name> tests one alone. */

const NAMES = LEVEL_NAMES.filter((name) => LEVELS[name].meeting && (process.env.LEVEL ?? name).split(",").includes(name));
/** Each scene of each level: a boss with two forms can have one for the second as well. */
type Which = "first" | "second";
const SCENES = NAMES.flatMap((name) => (["first", "second"] as const).filter((which) => which === "first" || LEVELS[name].second).map((which) => [name, which] as const));
type P3 = readonly number[];
const far = (a: P3, b: P3): number => Math.hypot(...a.map((v, i) => v - b[i]!));
const gaze = ({ eye, at }: CameraShot): number[] => {
  const d = at.map((v, i) => v - eye[i]!);
  return d.map((v) => v / Math.hypot(...d));
};
const degrees = (a: CameraShot, b: CameraShot): number => (Math.acos(Math.min(1, gaze(a).reduce((sum, v, i) => sum + v * gaze(b)[i]!, 0))) * 180) / Math.PI;
/** The page's own camera behind him. */
const behind = ({ x, y, z }: { x: number; y: number; z: number }, yaw: number, pitch: number): CameraShot => {
  const f = [Math.sin(yaw) * Math.cos(pitch), -Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
  const eye: [number, number, number] = [x - Math.cos(yaw) * 0.62 - f[0]! * 3.1, y + 1.62 - f[1]! * 3.1, z + Math.sin(yaw) * 0.62 - f[2]! * 3.1];
  return { eye, at: [eye[0] + f[0]! * 5, eye[1] + f[1]! * 5, eye[2] + f[2]! * 5], fov: 60 };
};
const asked = (which: Which): true | "second" => (which === "second" ? "second" : true);
const open = (name: (typeof NAMES)[number], which: Which, met = false): World => {
  const w = createWorld(LEVELS[name], { seed: 5, meet: asked(which), met, returned: met });
  for (let i = 0; !w.meet && i < 300; i++) advance(w, STAND);
  expect(w.meet, "it begins").not.toBeNull();
  return w;
};

describe.each(SCENES)("he meets the boss of the %s, the %s time", async (name, which) => {
  const { plan } = (await MEETS[name]!())[which === "second" ? "second" : "meet"]!;
  const meeting = LEVELS[name][which === "second" ? "second" : "meeting"]!;
  const { lasts, stages, rises, again, hero } = meeting;
  const placed = behind(hero, hero.heading, -0.06);
  const times = (from: number, to: number): number[] => Array.from({ length: Math.max(0, Math.round((to - from) / STEP)) + 1 }, (_, i) => from + i * STEP);

  it("in 10 to 16 seconds, in the order in which it is told", () => {
    expect(lasts).toBeGreaterThanOrEqual(10);
    expect(lasts).toBeLessThanOrEqual(16);
    expect(plan.cuts).toContain(stages);
    expect([...plan.cuts]).toEqual([...plan.cuts].sort((a, b) => a - b));
    expect(rises).toBeLessThan(lasts);
    expect(again).toBeGreaterThanOrEqual(stages);
    expect(lasts - again, "whoever fell waits no longer than this").toBeLessThanOrEqual(6.5);
    expect(plan.cuts, "the short one begins on a cut").toContain(again);
    expect(plan.title.from).toBeLessThan(lasts - 1);
  });
  it("with a camera that jumps at its cuts and nowhere else", () => {
    let [before, was] = [plan.shot(0, placed), 0];
    expect(before).toEqual(placed);
    const cut: number[] = [];
    for (const t of times(STEP, lasts)) {
      const now = plan.shot(t, placed);
      expect([...now.eye, ...now.at, now.fov].every(Number.isFinite), `a camera at ${t}`).toBe(true);
      const own = plan.cuts.find((when) => was < when && t >= when);
      const jumped = far(now.eye, before.eye) > 0.6 || degrees(now, before) > 7 || Math.abs(now.fov - before.fov) > 5;
      if (own !== undefined) cut.push(own);
      else expect(jumped, `at ${t.toFixed(2)} s: ${far(now.eye, before.eye).toFixed(2)} m, ${degrees(now, before).toFixed(1)} degrees, ${(now.fov - before.fov).toFixed(1)} of the lens`).toBe(false);
      [before, was] = [now, t];
    }
    expect(cut).toEqual([...plan.cuts]);
  });
  it("and gives him back his own eyes without a seam", () => {
    const [last, first] = [plan.shot(lasts - STEP, placed), plan.shot(lasts, placed)];
    expect(first).toEqual(placed);
    expect(far(last.eye, first.eye)).toBeLessThan(0.05);
    expect(degrees(last, first)).toBeLessThan(1);
  });
  it("never from inside him, and to music as long as it lasts", () => {
    for (const t of times(stages, lasts - 0.8)) {
      const { eye } = plan.shot(t, placed);
      const up = Math.max(hero.y + 0.2, Math.min(hero.y + 1.75, eye[1]));
      expect(far(eye, [hero.x, up, hero.z]), `from him at ${t.toFixed(2)} s`).toBeGreaterThan(0.42);
    }
    if (!plan.score) return;
    const long = Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", `scripts/arena/sound/effects/${plan.score}.mp3`], { encoding: "utf8" }));
    expect(long).toBeGreaterThan(lasts - 0.1);
    expect(long).toBeLessThan(lasts + 4);
  });
  it("leaving the fight without a jerk, wherever he looks", () => {
    for (const yaw of [0, 1.3, 2.6, -2.2, -0.9]) {
      const follow = behind({ x: hero.x + 1.5, y: hero.y, z: hero.z - 1 }, hero.heading + yaw, 0.1);
      let before = follow;
      for (const t of times(STEP, stages - STEP)) {
        const now = plan.shot(t, follow);
        expect(far(now.eye, before.eye), `at ${t.toFixed(2)} s`).toBeLessThan(0.6);
        expect(degrees(now, before), `at ${t.toFixed(2)} s`).toBeLessThan(9);
        before = now;
      }
    }
  });
  it("standing on a floor, unhurt, before a boss who plays only acts that he has and waits for the end of it", () => {
    const w = open(name, which);
    const health = w.hero.health;
    const who = LEVELS[name].beats.find(({ id }) => id === LEVELS[name].meeting!.beat)!.comes![0]!.who;
    while (w.meet) {
      const { t } = w.meet;
      advance(w, { ...STAND, ahead: 1, fire: t < lasts - 0.1 });
      const boss = bossOf(w);
      if (t > rises + STEP * 2) expect(boss, `he is there at ${t.toFixed(2)} s`).toBeDefined();
      if (boss) expect(Object.keys(CREATURES[who].acts)).toContain(doingOf(boss, w).act);
      if (w.meet) expect(boss?.attack ?? null).toBeNull();
      if (w.meet?.staged) expect(Math.hypot(w.hero.x - hero.x, w.hero.z - hero.z), `he stands at ${t.toFixed(2)} s`).toBeLessThan(0.3);
    }
    expect(w.hero.health).toBe(health);
    expect(footing(w, w.hero, 1), "a floor under him").not.toBeNull();
    const boss = bossOf(w)!;
    expect(boss.health).toBe(which === "second" ? tuneOf(boss).health : FOES[who].tune.health);
    expect(Math.hypot(boss.x - w.hero.x, boss.z - w.hero.z), "with room between them").toBeGreaterThan(5);
    expect(boss.mood).not.toBe("rise");
    expect(w.foes).toHaveLength(1);
  });
  it("only after an upgrade that is still to be chosen", () => {
    const w = createWorld(LEVELS[name], { seed: 5, meet: asked(which) });
    w.pendingChoices = ["embrace"] as unknown as typeof w.pendingChoices;
    for (let i = 0; i < 120; i++) advance(w, STAND);
    expect(w.meet).toBeNull();
    w.pendingChoices = null;
    for (let i = 0; !w.meet && i < 300; i++) advance(w, STAND);
    expect(w.meet).not.toBeNull();
  });
  it("with his weapon loaded to the full, as many rounds as an upgraded one takes", () => {
    for (const upgrades of [[], ["lamplighter"]] as const) {
      const w = createWorld(LEVELS[name], { seed: 5, meet: asked(which), upgrades, skipUpgradeOffer: true });
      w.hero.shots = 1;
      for (let i = 0; !w.meet && i < 300; i++) advance(w, STAND);
      while (w.meet) advance(w, STAND);
      expect(w.hero.weapon).toBe("lamplighter");
      expect(w.hero.shots).toBe(weaponStats("lamplighter", upgrades.length > 0).shots);
    }
  });
  it("skipped at any moment, or seen for the second time, it comes to the same", () => {
    const end = (w: World): string => {
      while (w.meet) advance(w, STAND);
      const boss = bossOf(w)!;
      return [w.hero.x, w.hero.y, w.hero.z, w.hero.yaw, boss.x, boss.y, boss.z].map((v) => v.toFixed(1)).join();
    };
    const whole = end(open(name, which));
    const facing = open(name, which);
    while (facing.meet && facing.meet.t < 0.7) advance(facing, { ...STAND, yaw: hero.heading + 2 });
    skipMeeting(facing);
    advance(facing, { ...STAND, yaw: hero.heading + 2 });
    expect(facing.hero.yaw, "he faces the boss after a skip, wherever he looked").toBeCloseTo(hero.heading, 5);
    for (const when of [0.7, stages + 0.2, Math.max(0.7, rises + 0.3), lasts - 0.5]) {
      const w = open(name, which);
      while (w.meet && w.meet.t < when) advance(w, STAND);
      skipMeeting(w);
      advance(w, STAND);
      expect(w.meet, `skipped at ${when}`).toBeNull();
      expect(end(w)).toBe(whole);
    }
    const short = open(name, which, true);
    expect(short.meet!.t).toBeGreaterThanOrEqual(again);
    expect(Math.hypot(short.hero.x - hero.x, short.hero.z - hero.z), "in his place from the first picture on").toBeLessThan(0.01);
    expect(end(short)).toBe(whole);
  });
});
