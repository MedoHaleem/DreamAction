import { describe, expect, test } from "vitest";
import { BROKEN } from "../bars";
import type { Leviathan } from "../foes/leviathan";
import { crawlVolumes } from "../foes/leviathan-beached";
import { createPilot, SKILLS, steer } from "../pilot";
import { advance, createWorld } from "../play";
import { moodOf, type Orders, strikeUp, type World } from "../world";
import { bridge } from "./bridge";
import { DOCK, MOORINGS, SPINE, STRIPS } from "./bridge-dock";
import { type BridgeOwn, PART } from "./bridge-plan";

/** From the landing that breaks into the dock: nobody is dropped, all of the Leviathan comes in, and the flood has two places where it is dry. */

const NOTHING: Orders = { ahead: 0, right: 0, yaw: 0, pitch: 0, eye: [0, 1.6, 0], aim: false, fire: false, dodge: false, reload: false };
const beast = (w: World): Leviathan => w.foes.find((foe): foe is Leviathan => foe.who === "leviathan")!;
/** Its first bar is all but empty; the machine does the rest, until something holds. */
function play(seed: number, holds: (w: World<BridgeOwn>) => boolean, most = 60): World<BridgeOwn> {
  const w = createWorld(bridge, { part: PART.gate, seed }) as World<BridgeOwn>;
  const pilot = createPilot(w, SKILLS.fair, seed);
  let cut = false;
  for (let i = 0; i < most * 60 && !holds(w); i++) {
    w.hero.health = Math.max(60, w.hero.health);
    const foe = beast(w);
    if (!cut && foe?.mood === "chase") [foe.health, cut] = [20, true];
    advance(w, steer(w, pilot));
  }
  expect(holds(w)).toBe(true);
  return w;
}

describe("the drained dock", () => {
  test.each([1, 2, 3])("he gets there dry, and it follows him with all of its length (%i)", (seed) => {
    let falls = 0;
    const w = play(seed, (now) => {
      falls += now.events.splice(0).filter(({ kind }) => kind === "fell").length;
      return now.beats["leviathan-beached"]!.begun !== null && beast(now).own.shows <= 0;
    });
    expect(falls).toBe(0);
    expect(w.flags.has(BROKEN)).toBe(true);
    expect(w.own.dock.gate).toBe(1);
    expect(STRIPS.every(({ id }) => w.off.has(id))).toBe(true);
    const foe = beast(w);
    expect(foe.own.form).toBe(1);
    for (const { x, z } of crawlVolumes(foe)) {
      expect(x).toBeGreaterThan(DOCK.x0);
      expect(x).toBeLessThan(DOCK.x1);
      expect(z).toBeGreaterThan(DOCK.z0);
      expect(z).toBeLessThan(DOCK.z1);
    }
  });

  const flooded = (place: (w: World<BridgeOwn>) => { x: number; y: number; z: number }): number => {
    const w = play(1, (now) => now.beats["leviathan-beached"]!.begun !== null && beast(now).own.shows <= 0 && beast(now).attack === null);
    const foe = beast(w);
    moodOf(foe, "chase");
    strikeUp(w, foe, "flood");
    let blows = 0;
    const at = place(w);
    for (let i = 0; i < 6 * 60; i++) {
      w.hero.health = 100;
      if (foe.attack !== "flood") foe.own.wait = 9;
      Object.assign(w.hero, at);
      w.events.length = 0;
      advance(w, NOTHING);
      blows += w.events.filter(({ kind }) => kind === "hurt").length;
    }
    return blows;
  };
  test("the flood takes whoever stands on the flagstones, and nobody on the keel blocks", () => {
    expect(flooded(() => ({ x: 80.5, y: DOCK.y, z: 141 }))).toBeGreaterThan(0);
    expect(flooded(() => ({ x: SPINE.x, y: SPINE.y, z: 140 }))).toBe(0);
  });
  test("behind a bollard it is dry", () => {
    const { x, z } = MOORINGS[0];
    expect(flooded(() => ({ x: x + 1.1, y: DOCK.y, z }))).toBe(0);
  });
});
