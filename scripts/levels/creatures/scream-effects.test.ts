import { readdirSync } from "node:fs";
import * as THREE from "three";
import { describe, expect, it } from "vitest";
import "../../../src/levels/foes";
import { SCORE } from "../../../src/levels/foes/scream";
import { CADENZA } from "../../../src/levels/foes/scream-finale";
import { createPilot, SKILLS, steer } from "../../../src/levels/pilot";
import { advance, createWorld } from "../../../src/levels/play";
import { trialOf } from "../../../src/levels/trial";
import { MOST } from "../../arena/midnight/scene-strokes";
import type { Kit } from "../things";
import { effects } from "./scream-effects";

/** Plays one of her attacks for a while at her fiercest, and notes all that is drawn and heard. */
function listen(only: string, seconds = 24) {
  const scene = new THREE.Scene();
  const [heard, most, put] = [new Set<string>(), { floor: 0, sky: 0 }, { sum: 0 }];
  const thing = (_: unknown, count: number) => {
    let now = 0;
    return { clear: () => void (now = 0), at: () => undefined, show: () => undefined, put(m: THREE.Matrix4) {
      expect(m.elements.every(Number.isFinite)).toBe(true);
      expect(++now, "one thing too many").toBeLessThanOrEqual(count);
      put.sum++;
    } };
  };
  const nothing = () => undefined;
  const kit = { view: { scene, shared: {} }, quick: { box: nothing, beam: nothing, hoop: nothing }, burst: nothing, shake: nothing, thing, mood: nothing, sound: (name: string) => void heard.add(name) } as unknown as Kit;
  const shown = effects(kit);
  const [floor, sky] = scene.children as [THREE.Mesh, THREE.Mesh];
  const count = (mesh: THREE.Mesh): number => (mesh.visible ? (mesh.geometry as THREE.InstancedBufferGeometry).instanceCount : 0);
  const w = createWorld(trialOf({ who: "scream", only }), { seed: 4 });
  const pilot = createPilot(w, SKILLS.good, 4);
  let marks = 0;
  while (w.time < seconds) {
    w.hero.health = 100;
    for (const foe of w.foes) foe.health = 1400;
    advance(w, steer(w, pilot));
    for (const event of w.events.splice(0)) shown.happen?.(event, w);
    shown.show({ w, k: 1, dream: w.time, clock: w.time, hero: w.hero, eye: [w.hero.x, w.hero.y + 2, w.hero.z - 4], dt: 1 / 60 } as unknown as Parameters<typeof shown.show>[0]);
    if (w.zones.length) {
      marks++;
      expect(count(floor), "a zone without its mark").toBeGreaterThan(0);
    }
    most.floor = Math.max(most.floor, count(floor));
    most.sky = Math.max(most.sky, count(sky));
  }
  for (const mesh of [floor, sky]) {
    const { array } = (mesh.geometry.getAttribute("s0") as THREE.InterleavedBufferAttribute).data;
    expect(Array.prototype.every.call(array, Number.isFinite)).toBe(true);
  }
  return { most, heard, marks, put: put.sum };
}

describe("what is seen and heard of the Silent Scream", () => {
  const files = readdirSync("scripts/arena/sound/effects");
  it.each([...Object.keys(SCORE), ...Object.keys(CADENZA)])("%s: every mark is on the floor, and nothing is crowded out", (attack) => {
    const { most, heard, marks, put } = listen(attack);
    console.info(attack, most);
    // The layers drop whatever comes after the last place.
    expect(most.floor).toBeLessThan(MOST);
    expect(most.sky).toBeLessThan(MOST);
    expect(most.sky).toBeGreaterThan(300);
    expect(put).toBeGreaterThan(0);
    if (attack !== "glass") expect(marks).toBeGreaterThan(30);
    expect(heard.size).toBeGreaterThanOrEqual(3);
    for (const name of heard) expect(files.some((file) => file.replace(/(-\d+)?\.mp3$/, "") === name), name).toBe(true);
  });
});
