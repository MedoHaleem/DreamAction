import { Matrix4, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import type { Hero } from "../../src/arena/banisher";
import { createPilot, SKILLS, steer } from "../../src/levels/pilot";
import { advance, createWorld } from "../../src/levels/play";
import { trialOf } from "../../src/levels/trial";
import { STAND } from "../../src/levels/world";
import { BONES, type Bone, JOINT } from "../../src/ui/campaign/town/skeleton";
import { barePuppet, createBearing, type Borne } from "./bearing";

const DT = 1 / 60;

/** Him in a world of his own, posed as a page does it, but without one. */
function standing() {
  const w = createWorld(trialOf({ who: "trunk", count: 1 }), { seed: 3 });
  const puppet = barePuppet();
  const bearing = createBearing(puppet);
  let time = 0;
  const at = (bone: Bone, [x, y, z]: readonly number[] = [0, 0, 0]): Vector3 => new Vector3(x, y, z).applyMatrix4(new Matrix4().fromArray(puppet.bones, BONES.indexOf(bone) * 16));
  return {
    w, bearing, puppet, at,
    draw(hero: Hero = w.hero, more: { kick?: number; owned?: ReadonlySet<string> } = {}): Borne {
      time += DT;
      return bearing.show(hero, { x: hero.x, z: hero.z }, more.kick ?? 0, time, DT, null, { owned: more.owned ?? new Set() });
    },
  };
}
const aimed = (from: readonly number[], hero: Hero): number => Math.atan2(from[0]! - hero.x, from[2]! - hero.z);

describe("the banisher", () => {
  it("points his weapon where he aims, whichever it is", () => {
    const { w, bearing, draw } = standing();
    for (const weapon of ["lamplighter", "crescent", "telescope", "nightlight", "toy", "mirror"] as const) {
      Object.assign(w.hero, { weapon, yaw: 0.8, pitch: 0, aiming: true, cool: 0.2 });
      let last = draw();
      for (let i = 0; i < 60; i++) last = draw();
      expect(last.weapon).toBe(weapon);
      expect(last.held).toHaveLength(1);
      const muzzle = bearing.muzzle();
      expect(Math.abs(aimed(muzzle, w.hero) - 0.8), weapon).toBeLessThan(0.25);
      expect(muzzle[1]).toBeGreaterThan(1.2);
    }
  });
  it("has a Lamplighter in each hand once he owns the second", () => {
    const { w, bearing, draw } = standing();
    const owned = new Set(["lamplighter"]);
    Object.assign(w.hero, { weapon: "lamplighter", aiming: true });
    for (let i = 0; i < 30; i++) draw(w.hero, { owned });
    const { held, upgraded } = draw(w.hero, { owned });
    expect([held.length, upgraded]).toEqual([2, true]);
    const [right, left] = [bearing.muzzle(), bearing.muzzleLeft()];
    expect(Math.hypot(right[0] - left[0], right[1] - left[1], right[2] - left[2])).toBeGreaterThan(0.15);
  });
  it("lies on the ground when he has fallen", () => {
    const { w, at, draw } = standing();
    for (let i = 0; i < 30; i++) draw();
    expect(at("head", JOINT.neck).y).toBeGreaterThan(1.3);
    w.hero.health = 0;
    for (let i = 0; i < 240; i++) draw();
    expect(at("head", JOINT.neck).y).toBeLessThan(0.6);
  });
  it("neither jumps nor comes apart in a fight, whatever he does in it", () => {
    const { w, at, puppet, draw } = standing();
    const pilot = createPilot(w, SKILLS.good, 3);
    const seen = new Set<string>();
    let last: Vector3 | null = null;
    let fastest = ["", 0] as [string, number];
    for (let i = 0; i < 60 * 40; i++) {
      w.hero.health = 100;
      const orders = i < 60 ? STAND : steer(w, pilot);
      advance(w, { ...orders, sprint: i % 400 > 250, ...(i % 400 > 250 && { ahead: 1, fire: false, aim: false }), dodge: orders.dodge || i % 200 === 100 });
      w.events.length = 0;
      draw();
      for (const [name, on] of [["dives", w.hero.diving], ["dodges", w.hero.dodging !== null], ["reloads", w.hero.reloading > 0], ["sprints", w.hero.sprinting]] as const) if (on) seen.add(name);
      expect(puppet.bones.every(Number.isFinite), `${i}`).toBe(true);
      const chest = at("chest", JOINT.neck).sub(new Vector3(w.hero.x, 0, w.hero.z));
      if (last && chest.distanceTo(last) > fastest[1]) fastest = [`${w.time.toFixed(2)} s ${[...seen].join(" ")}`, chest.distanceTo(last)];
      last = chest;
    }
    expect([...seen]).toEqual(expect.arrayContaining(["dodges", "sprints"]));
    // No faster than 12 m/s against the place where he is, a dive included.
    expect(fastest[1], fastest[0]).toBeLessThan(0.2);
  });
});
