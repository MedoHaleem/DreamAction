import * as THREE from "three";
import { describe, expect, it } from "vitest";
import type { V3 } from "../../../src/arena/banisher";
import type { StokerOwn } from "../../../src/levels/foes/stoker";
import "../../../src/levels/foes";
import type { Foe } from "../../../src/levels/world";
import type { TownView } from "../../../src/ui/campaign/town/view";
import { createShotEffects } from "../../arena/shots";
import { createCombatVfx } from "../../arena/vfx/combat";
import { createQuarksStage } from "../../arena/vfx/pool";
import type { Kit } from "../things";
import { bursts, burns, FIRE_COLORS, fireOf } from "./stoker-fire";
import { createEngine } from "./stoker-second-effects";

const nothing = (): void => {};
/** A picture of 1000 by 1000 pixels, seen from ten metres before the middle, along +z; x runs to the left in it. */
const EYE: V3 = [0, 1.5, -10];
function set() {
  const vfxScene = new THREE.Scene();
  const vfx = createQuarksStage(vfxScene);
  const view = {
    vfx: vfxScene,
    shared: { uEye: { value: new THREE.Vector3(...EYE) } },
    project: ([x, y, z]: V3) => {
      const far = z - EYE[2];
      return { x: 500 - ((x - EYE[0]) / Math.abs(far)) * 500, y: 500 - ((y - EYE[1]) / Math.abs(far)) * 500, ahead: far > 0 };
    },
  } as unknown as TownView;
  const kit = { view, vfx, quick: { box: nothing, beam: nothing, hoop: nothing }, burst: nothing, shake: nothing, sound: nothing } as unknown as Kit;
  return { vfxScene, vfx, kit, fire: fireOf(kit) };
}
const living = ({ system }: { system: { particles: unknown[]; particleNum: number } }) => system.particles.slice(0, system.particleNum) as { position: THREE.Vector3; velocity: THREE.Vector3; rotation: number; life: number; size: THREE.Vector3 }[];

describe("the fire of the Stoker", () => {
  it("is one set for each stage, in batches that the weapons draw anyway", () => {
    const { vfx, kit, fire, vfxScene } = set();
    expect(fireOf(kit)).toBe(fire);
    createCombatVfx(vfx);
    const shots = createShotEffects(1, { vfx: vfxScene } as unknown as TownView, vfx);
    for (let i = 0; i < 3; i++) vfx.update(1 / 60);
    expect(shots).toBeTruthy();
    const all = vfx.stats.batches;
    expect(all).toBeLessThanOrEqual(10);
    const without = createQuarksStage(new THREE.Scene());
    createCombatVfx(without);
    createShotEffects(1, { vfx: new THREE.Scene() } as unknown as TownView, without);
    without.update(1 / 60);
    expect(all).toBe(without.stats.batches);
  });

  it("puts each flame where it was asked for, and is gone when its time is over", () => {
    const { vfx, fire } = set();
    const places: V3[] = [[1, 0.5, 2], [-3, 1, 4], [0, 0, 7]];
    for (const at of places) fire.flame.add(at, [0, 0, 0], 0.3, 0.8);
    vfx.update(1 / 60);
    expect(living(fire.flame).map(({ position: { x, y, z } }) => [x, y, z].map((v) => +v.toFixed(3)))).toEqual(places);
    // One picture, one flame each: nothing goes on by itself.
    for (let i = 0; i < 30; i++) vfx.update(1 / 60);
    expect(vfx.stats.particles).toBe(0);
  });

  it("forgets what waited when the stage is cleared, and burns again afterwards", () => {
    const { vfx, fire } = set();
    fire.jet.add([1, 1, 1], [0, 0, 5], 0.4, 1);
    vfx.clear();
    vfx.update(1 / 60);
    expect(vfx.stats.particles).toBe(0);
    fire.jet.add([2, 1, 1], [0, 0, 5], 0.4, 1);
    vfx.update(1 / 60);
    expect(living(fire.jet)).toHaveLength(1);
    expect(living(fire.jet)[0]!.position.x).toBeCloseTo(2, 3);
  });

  it("lets the tips of driven fire point back along its way in the picture", () => {
    const { vfx, fire } = set();
    // Upwards in the picture: the tip hangs down. To the right (-x): it points left.
    fire.jet.add([0, 1.5, 5], [0, 9, 0], 1, 1);
    fire.jet.add([0, 1.5, 5], [-9, 0, 0], 1, 1);
    vfx.update(1 / 600);
    const [up, right] = living(fire.jet).map(({ rotation }) => [-Math.sin(rotation), Math.cos(rotation)]);
    expect(up![1]).toBeLessThan(-0.85);
    expect(right![0]).toBeLessThan(-0.85);
  });

  it("stays orange, red and dark once the picture is graded", () => {
    // The shoulder and gamma of GRADE in src/ui/campaign/town/shaders.ts.
    const graded = (color: readonly number[]): number[] => color.map((x) => {
      const v = 1.62 * x;
      return Math.min(1, Math.max(0, (v * (1 + 0.12 * v)) / (1 + 0.62 * v))) ** (1 / 2.2);
    });
    for (const name of ["core", "hot", "ember", "dying"] as const) {
      const [r, g, b] = graded(FIRE_COLORS[name]) as [number, number, number];
      expect(r - b, name).toBeGreaterThan(0.35);
      expect(r, name).toBeGreaterThan(g);
      expect(g, name).toBeGreaterThanOrEqual(b);
    }
    for (const name of ["steam", "haze"] as const) expect(Math.max(...graded(FIRE_COLORS[name])) - Math.min(...graded(FIRE_COLORS[name])), name).toBeLessThan(0.25);
  });

  it("does nothing while the dream stands still", () => {
    const { vfx, fire } = set();
    for (let i = 0; i < 50; i++) burns(fire, [0, 0, 5], 1, 0.4, 0);
    vfx.update(1 / 60);
    expect(vfx.stats.particles).toBe(0);
    bursts(fire, [0, 1, 5], 2, 20);
    vfx.update(1 / 60);
    expect(vfx.stats.particles).toBeGreaterThan(20);
  });
});

describe("the fire of The Uncoupled Engine", () => {
  for (const act of ["uncoupled-walk", "hookSweep", "flailWhip", "pistonVault", "cinderBarrage", "railCharge", "meltdownVent"]) {
    it(`burns through ${act} near him, with whole numbers, and dies down after it`, () => {
      const { vfx, kit, fire } = set();
      const engine = createEngine(kit, fire);
      const foe = {
        id: 7, who: "stoker", x: 0, y: 0, z: 6, heading: Math.PI, way: 0, pace: { ahead: 1, left: 0 }, mood: "attack", attack: act, health: 50,
        own: { form: 1, phase: 1, pieces: { "governor-left": 1, "governor-right": 1 } },
      } as unknown as Foe<StokerOwn>;
      const dt = 1 / 60;
      let most = 0;
      for (let t = 0, was = -dt; t < 3; was = t, t += dt) {
        const [from, to] = [was, t];
        engine.show(foe, act, t, (sec) => from < sec && to >= sec, t, dt);
        vfx.update(dt);
        most = Math.max(most, vfx.stats.particles);
        for (const spray of [fire.flame, fire.jet, fire.core, fire.spark, fire.steam, fire.smoke]) for (const { position, velocity } of living(spray)) {
          expect(Number.isFinite(position.lengthSq() + velocity.lengthSq())).toBe(true);
          expect(Math.hypot(position.x - foe.x, position.z - foe.z)).toBeLessThan(16);
        }
      }
      expect(most).toBeGreaterThan(5);
      expect(most).toBeLessThan(900);
      for (let i = 0; i < 150; i++) vfx.update(dt);
      for (const spray of [fire.flame, fire.jet, fire.steam]) expect(living(spray)).toHaveLength(0);
    });
  }
});
