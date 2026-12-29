import { expect, test } from "vitest";
import { eyeOf } from "../pilot";
import { advance, createWorld } from "../play";
import { footing } from "../ground";
import { headingTo, type Orders, type Spot, STAND, type World } from "../world";
import { bridge } from "./bridge";
import { PART as BRIDGE_PART } from "./bridge-plan";
import { round, stairAt, TOWER } from "./bridge-way";
import { midnight } from "./midnight";
import { GATE_Z } from "./midnight-plan";
import { P } from "./midnight-way";
import { stairwell } from "./stairwell";
import { LIFT, TOP_SILL } from "./stairwell-under-plan";

/** Places where he could get past something, or down from something, and never back: walked as he walks. */

const go = (w: World, to: Spot, more: Partial<Orders> = {}): void => {
  const yaw = headingTo(w.hero, to);
  w.hero.health = 100;
  advance(w, { ...STAND, yaw, eye: eyeOf(w, yaw, 0), ahead: 1, ...more });
};
const put = (w: World, { x, y, z }: Spot): void => {
  Object.assign(w.hero, { x, y, z, was: { x, y, z }, vx: 0, vy: 0, vz: 0, fellFrom: y, on: footing(w, { x, y: y + 0.1, z }, 0.3)?.floor ?? null });
};

test("whoever goes down with a step of the lighthouse comes out on the next that still holds, and gets up", () => {
  for (const until of [30, 60, 110, 170]) {
    const w = createWorld(bridge, { part: BRIDGE_PART.tower, seed: 1, skipUpgradeOffer: true }) as World;
    w.foes = [];
    const climbed = (): number => ((((Math.atan2(w.hero.x - TOWER.x, w.hero.z - TOWER.z) * 180) / Math.PI - TOWER.from) % 360) + 360) % 360;
    const onStair = (): boolean => w.hero.on?.tag === "stair";
    put(w, round(TOWER.from + until, TOWER.stair, stairAt(TOWER.from + until)));
    // He stands still until it gives way under him.
    let rock = 0;
    for (let i = 0; i < 8 * 60; i++) {
      go(w, w.hero, { ahead: 0 });
      rock = w.hero.on?.tag === "rock" && w.off.has("turn-0") ? rock + 1 : 0;
      expect(rock, "he does not stay below the steps that have gone").toBeLessThan(3);
    }
    for (let i = 0; i < 40 * 60 && w.part === BRIDGE_PART.tower; i++) go(w, onStair() ? round(TOWER.from + climbed() + 14, TOWER.stair, w.hero.y) : round(TOWER.from + 14, TOWER.stair, w.hero.y));
    expect(w.part, `from ${until} degrees`).toBeGreaterThan(BRIDGE_PART.tower);
  }
});

test("nobody walks round the gate of the arena, wherever in the hall he comes from", () => {
  for (const x of [-7, -6, -5, -4.5, -3, 0, 3, 4.5, 5, 6, 7]) for (const aim of [x, x * 0.5, Math.sign(x) * 7]) {
    const w = createWorld(midnight, { part: P.dominoes, skipUpgradeOffer: true }) as World;
    w.off.delete("arena-gate");
    for (const { id } of midnight.beats) w.beats[id]!.queue = [];
    Object.assign(w.beats["b-bell-hall"]!, { begun: w.time, done: null, queue: [{ who: "teeth", x: 0, z: 0, after: 9999 }] });
    put(w, { x, y: 0, z: GATE_Z - 4 });
    for (let i = 0; i < 6 * 60; i++) go(w, { x: aim, y: 0, z: GATE_Z + 6 }, { sprint: i % 2 === 0 });
    expect(w.off.has("arena-gate")).toBe(false);
    expect(w.hero.z, `from ${x} towards ${aim}`).toBeLessThan(GATE_Z);
  }
});

test("whoever falls from the last balcony is set back on it, and not left on the sill of a door that is not his way yet", () => {
  const Y = { balcony: -17.6, dial: LIFT.top };
  let falls = 0;
  for (const more of [{}, { sprint: true }]) for (let deg = 0; deg < 360; deg += 10) {
    const w = createWorld(stairwell, { part: 8, seed: 1, skipUpgradeOffer: true }) as World;
    for (const { id } of stairwell.beats) w.beats[id]!.queue = [];
    put(w, { x: -16.4, y: Y.balcony, z: -10.7 });
    run: for (let i = 0; i < 3 * 60; i++) {
      go(w, { x: w.hero.x + Math.sin((deg * Math.PI) / 180), y: 0, z: w.hero.z + Math.cos((deg * Math.PI) / 180) }, more);
      expect(w.hero.on !== null && Math.abs(w.hero.y - Y.dial) < 0.4, `${deg} degrees`).toBe(false);
      for (const { kind } of w.events.splice(0)) if (kind === "fell") {
        falls++;
        break run;
      }
    }
  }
  expect(falls).toBeGreaterThan(30);
  // Once the lift is up he can walk out over it.
  const after = createWorld(stairwell, { part: stairwell.parts.length - 1, skipUpgradeOffer: true }) as World;
  advance(after, STAND);
  expect(after.off.has(TOP_SILL)).toBe(false);
});
