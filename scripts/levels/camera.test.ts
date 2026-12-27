import { describe, expect, it } from "vitest";
import { lookOf, type V3 } from "../../src/arena/banisher";
import { castRay } from "../../src/levels/ground";
import { createPilot, SKILLS, steer } from "../../src/levels/pilot";
import { LEVELS } from "../../src/levels";
import { advance, createWorld } from "../../src/levels/play";
import { trialOf } from "../../src/levels/trial";
import { type LevelName, STAND, STEP, type World } from "../../src/levels/world";
import { createCamera, type Look, type Room } from "./camera";
import { LEAPERS } from "./creatures";
import { PLACES } from "./places";

const NOWHERE: Room = { leapers: LEAPERS };
const alone = (walls: World["level"]["walls"] = []): World => {
  const w = createWorld({ ...trialOf({ who: "trunk", count: 1 }), walls }, { seed: 1 });
  w.foes.length = 0;
  return w;
};
const AHEAD: Look = { yaw: 0, pitch: 0 };
/** The picture after so many seconds of standing there. */
function settled(w: World, room = NOWHERE, look = AHEAD, seconds = 2) {
  const camera = createCamera(room, w.hero.y);
  for (let t = 0; t < seconds; t += STEP) {
    camera.ready(w, look, STEP);
    camera.shot(w, look, w.hero, STEP);
  }
  return { camera, ...camera.shot(w, look, w.hero, STEP) };
}
const behind = (w: World, eye: Readonly<V3>): number => w.hero.z - eye[2];

describe("the camera", () => {
  it("looks over his right shoulder", () => {
    const w = alone();
    const { eye, at, fov } = settled(w);
    expect(eye[0]).toBeLessThan(w.hero.x - 0.5);
    expect(behind(w, eye)).toBeCloseTo(3.1, 1);
    expect(at[2]).toBeGreaterThan(eye[2]);
    expect(fov).toBeCloseTo(60, 1);
  });
  it("comes nearer and looks closer as he aims, closest through the telescope", () => {
    const w = alone();
    w.hero.aiming = true;
    const { eye, fov } = settled(w);
    expect(behind(w, eye)).toBeCloseTo(1.75, 1);
    expect(fov).toBeCloseTo(42, 1);
    w.hero.weapon = "telescope";
    expect(settled(w).fov).toBeCloseTo(20, 1);
  });
  it("rises and looks wider with a wall at his back, and stays before it", () => {
    const free = settled(alone());
    const w = alone();
    w.walls = [{ shape: "box", x: w.hero.x, z: w.hero.z - 1.1, hw: 6, hd: 0.2, low: 0, high: 5 }];
    const { eye, fov } = settled(w);
    expect(behind(w, eye)).toBeLessThan(0.9);
    expect(eye[1]).toBeGreaterThan(free.eye[1] + 0.2);
    expect(fov).toBeGreaterThan(free.fov + 5);
  });
  it("keeps out of what only the camera must keep out of", () => {
    const w = alone();
    const keeps = [{ shape: "box", x: w.hero.x, z: w.hero.z - 2, hw: 6, hd: 0.2, low: 0, high: 5 }] as const;
    expect(behind(w, settled(w, { ...NOWHERE, keeps }).eye)).toBeLessThan(1.8);
  });
  it("steps back before a giant, further where the level says so", () => {
    const w = createWorld(trialOf({ who: "bell", count: 1 }), { seed: 1 });
    while (!w.foes.length) advance(w, STAND);
    const [foe] = w.foes;
    [foe!.x, foe!.z, foe!.attack] = [w.hero.x, w.hero.z + 6, null];
    const usual = settled(w);
    expect(behind(w, usual.eye)).toBeGreaterThan(4.5);
    const great = settled(w, { ...NOWHERE, giants: { back: 1.5, up: 0.6 } });
    expect(behind(w, great.eye)).toBeGreaterThan(behind(w, usual.eye) + 1);
    expect(great.eye[1]).toBeGreaterThan(usual.eye[1] + 0.5);
    // With his back to it he does not see it, and needs no room for it.
    expect(Math.abs(settled(w, NOWHERE, { yaw: Math.PI, pitch: 0 }).eye[2] - w.hero.z)).toBeLessThan(3.2);
  });
  it("climbs a step smoothly, and follows a long fall at once", () => {
    const w = alone();
    const { camera, eye } = settled(w);
    const heights = Array.from({ length: 30 }, () => {
      camera.follow(w, w.hero.y + 0.4, STEP);
      return camera.shot(w, AHEAD, w.hero, STEP).eye[1];
    });
    expect(heights[0]! - eye[1]).toBeLessThan(0.12);
    expect(heights.at(-1)! - eye[1]).toBeCloseTo(0.4, 1);
    camera.follow(w, w.hero.y + 9, STEP);
    expect(camera.shot(w, AHEAD, w.hero, STEP).eye[1] - eye[1]).toBeCloseTo(9, 1);
  });
  it("climbs with him in pictures that nobody draws as well", () => {
    const w = alone();
    const { camera, eye } = settled(w);
    for (let i = 0; i < 60; i++) camera.follow(w, w.hero.y + 1, STEP);
    expect(camera.shot(w, AHEAD, w.hero, STEP).eye[1] - eye[1]).toBeCloseTo(1, 2);
  });
});

/** `LEVEL=train` looks at one alone, `SECONDS=900` at the whole way. A good player goes through each level; the camera must never stand in a wall, nor turn a picture inside out. */
const { LEVEL } = process.env;
describe.each((Object.keys(LEVELS) as LevelName[]).filter((name) => !LEVEL || name === LEVEL))("in %s", (name) => {
  it("never looks out of a wall, and does not jump away from him", async () => {
    const w = createWorld(LEVELS[name], { seed: 3 });
    const pilot = createPilot(w, SKILLS.good, 3);
    const { place } = await PLACES[name]();
    const camera = createCamera({ ...(place.keeps && { keeps: place.keeps }), ...(place.giants && { giants: place.giants }), leapers: LEAPERS }, w.hero.y);
    const inside: string[] = [];
    const jumps: string[] = [];
    let last: { eye: Readonly<V3>; hero: V3 } | null = null;
    for (let i = 0; i < 60 * Number(process.env.SECONDS ?? 40) && !w.over && w.won === null; i++) {
      w.hero.health = 100;
      const orders = steer(w, pilot);
      const look = { yaw: orders.yaw, pitch: orders.pitch };
      camera.ready(w, look, STEP);
      advance(w, orders);
      w.events.length = 0;
      camera.follow(w, w.hero.y, STEP);
      const { eye } = camera.shot(w, look, w.hero, STEP);
      const hero: V3 = [w.hero.x, w.hero.y, w.hero.z];
      const [fx, fy, fz] = lookOf(look.yaw, look.pitch);
      if (castRay(w, [...eye], [fx, fy, fz], 0.05).what !== null) inside.push(`${w.time.toFixed(2)} s: ${eye.map((v) => v.toFixed(2)).join(" ")}`);
      const climbs = last && Math.abs(eye[1] - last.eye[1]) - Math.abs(hero[1] - last.hero[1]);
      if (climbs && climbs > 1.6) jumps.push(`${w.time.toFixed(2)} s: ${climbs.toFixed(2)} m`);
      last = { eye, hero };
    }
    expect(inside).toEqual([]);
    expect(jumps).toEqual([]);
  }, 60_000 + 2_000 * Number(process.env.SECONDS ?? 40));
});
