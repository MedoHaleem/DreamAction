import { describe, expect, it } from "vitest";
import { advance, createWorld } from "../../../src/levels/play";
import { FOES } from "../../../src/levels/foes";
import type { Leviathan } from "../../../src/levels/foes/leviathan";
import { crawlOf, HOOKED, lyingOf } from "../../../src/levels/foes/leviathan-beached";
import { bodyOf, CRAWLS, crawlAt, LONG } from "../../../src/levels/foes/leviathan-crawl";
import { trialOf } from "../../../src/levels/trial";
import { ahead, moodOf, type Orders, type Spot, strikeUp, type World } from "../../../src/levels/world";

/** The Leviathan on dry ground: one long animal that follows its head, and what one can do with a bollard. */

const NOTHING: Orders = { ahead: 0, right: 0, yaw: 0, pitch: 0, eye: [0, 1.6, 0], aim: false, fire: false, dodge: false, reload: false };
const beast = (w: World): Leviathan => w.foes.find((foe): foe is Leviathan => foe.who === "leviathan")!;
function until(w: World, holds: () => boolean, most = 30): boolean {
  for (let i = 0; i < most * 60; i++) {
    w.hero.health = 100;
    advance(w, NOTHING);
    if (holds()) return true;
  }
  return false;
}
function beached(only: string): World {
  const w = createWorld(trialOf({ who: "leviathan", only }), { seed: 3 });
  expect(until(w, () => beast(w)?.own.form === 1 && beast(w).mood === "chase" && beast(w).attack === null)).toBe(true);
  return w;
}
/** Where its body lies on the ground, from the chest to the tail. */
function lineOf(foe: Leviathan, every: number): Spot[] {
  const body = bodyOf(lyingOf(foe), crawlOf(foe));
  return Array.from({ length: Math.floor((LONG - 4) / every) }, (_, i) => {
    const { p } = body.at(4 + i * every);
    return ahead(foe, p[2], p[0], p[1]);
  });
}

describe("the beached Leviathan", () => {
  it("goes along its own way: no piece of its body slides sideways", () => {
    const w = beached("thrash");
    const foe = beast(w);
    let [steps, worst, far] = [0, 0, 0];
    until(w, () => {
      foe.own.wait = 2;
      const [before, from] = [lineOf(foe, 0.08), { x: foe.x, z: foe.z }];
      advance(w, NOTHING);
      const now = lineOf(foe, 0.5);
      far += Math.hypot(foe.x - from.x, foe.z - from.z);
      now.slice(1, -1).forEach((at, i) => {
        // Every point has to lie on the line that the body made just before.
        const off = Math.min(...before.slice(1).map((b, n) => {
          const a = before[n]!;
          const [dx, dz] = [b.x - a.x, b.z - a.z];
          const k = Math.max(0, Math.min(1, ((at.x - a.x) * dx + (at.z - a.z) * dz) / (dx * dx + dz * dz || 1)));
          return Math.hypot(at.x - a.x - dx * k, at.z - a.z - dz * k);
        }));
        // Its chest swings a little; the rest goes where that has gone.
        if (i > 1) worst = Math.max(worst, off);
      });
      return ++steps > 240;
    });
    expect(far, "it moves at all").toBeGreaterThan(6);
    // Swinging about as one piece, its tail would go forty centimetres in a step.
    expect(worst).toBeLessThan(0.08);
  });

  it("is caught by a bollard into which he baits its rush", () => {
    const w = beached("thrash");
    const foe = beast(w);
    const post = w.walls.find((wall) => wall.shape === "post")!;
    // It lies five metres before the post, and he stands behind it.
    const way = Math.atan2(post.x, post.z);
    const at = (far: number): Spot => ({ x: post.x + Math.sin(way) * far, y: 0, z: post.z + Math.cos(way) * far });
    Object.assign(foe, at(-6.6), { heading: way });
    Object.assign(foe.own, { way: [], at: null, only: "thrash", wait: 0 });
    foe.own.way = Array.from({ length: 100 }, (_, i) => ({ x: foe.x - Math.sin(way) * 0.22 * (i + 1), y: 0, z: foe.z - Math.cos(way) * 0.22 * (i + 1) }));
    Object.assign(w.hero, at(1.8));
    strikeUp(w, foe, "thrash");
    let blows = 0;
    expect(until(w, () => {
      blows += w.events.filter(({ kind }) => kind === "hurt").length;
      return w.events.splice(0).some((event) => event.kind === "own" && event.what === "leviathan-hooked");
    }, 4)).toBe(true);
    const caught = w.dream;
    expect(foe.mood).toBe("stagger");
    expect(until(w, () => foe.mood !== "stagger", 5)).toBe(true);
    expect(w.dream - caught).toBeGreaterThan(HOOKED - 0.1);
    expect(w.dream - caught).toBeLessThan(HOOKED + 0.2);
    expect(blows).toBe(0);
  });

  it("can be hurt somewhere at every moment", () => {
    for (const only of ["thrash", "flood", "snaps"]) {
      const w = beached(only);
      const foe = beast(w);
      let blind = 0;
      until(w, () => {
        if (!FOES.leviathan.volumes!(foe, w).some(({ weak }) => weak)) blind++;
        return false;
      }, 14);
      expect(blind, only).toBe(0);
    }
  });

  it("begins and ends every attack as it lies", () => {
    for (const act of ["thrash", "flood", "snaps", "shows"] as const) for (const t of [0, CRAWLS[act].seconds]) {
      const [a, b] = [crawlAt(act, t, 1, 0, 0), crawlAt("lies", 0, 1, 0, 0)];
      if (act === "shows" && t === 0) continue;
      a.knots.forEach((knot, i) => expect(Math.hypot(...knot.map((v, k) => v - b.knots[i]![k]!)), `${act} at ${t.toFixed(1)}, knot ${i}`).toBeLessThan(0.45));
    }
  });

  it("does not forget its stagger in the middle of a blow", () => {
    const w = beached("snaps");
    const foe = beast(w);
    expect(until(w, () => foe.attack === "snaps" && foe.at > 1, 12)).toBe(true);
    strikeUp(w, foe, null);
    moodOf(foe, "stagger");
    expect(until(w, () => foe.mood === "chase", 6)).toBe(true);
  });
});
