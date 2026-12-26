import { describe, expect, test } from "vitest";
import type { Leviathan } from "../../../src/levels/foes/leviathan";
import { lyingOf } from "../../../src/levels/foes/leviathan-beached";
import { bodyOf, crawlAt, CRAWL_WHEN, wayBehind } from "../../../src/levels/foes/leviathan-crawl";
import { BASIN, dockWalls, MOORINGS, SPINE } from "../../../src/levels/places/bridge-dock";
import { ahead, type World } from "../../../src/levels/world";
import { choosesFall, fallAt } from "./leviathan-fall";

/** The Beached Leviathan dies wherever it happens to be: its neck and its head have to come down beside the bollards of the dock. */
describe("the fall of the Beached Leviathan", () => {
  const w = { walls: dockWalls, off: new Set<string>() } as unknown as World;
  const gapOf = (foe: Leviathan, crawl: ReturnType<typeof crawlAt>): number => {
    const spine = bodyOf(lyingOf(foe), crawl);
    let least = Infinity;
    for (let down = -1.2; down < 4; down += 0.3) {
      const { p } = spine.at(down);
      const at = ahead(foe, p[2], p[0], p[1]);
      for (const post of MOORINGS) least = Math.min(least, Math.hypot(at.x - post.x, at.z - post.z));
    }
    return least;
  };
  test("goes beside the bollards", () => {
    let [id, before, after, all] = [1, 0, 0, 0];
    for (let x = BASIN.x0 + 4; x < BASIN.x1 - 3; x += 3) for (let z = BASIN.z0 + 4; z < BASIN.z1 - 3; z += 3) for (let turn = 0; turn < 8; turn++) {
      const at = { x, y: SPINE.y, z, heading: (turn * Math.PI) / 4 };
      // It cannot stand in a bollard itself.
      if (MOORINGS.some((post) => Math.hypot(post.x - x, post.z - z) < 1.8)) continue;
      const foe = { ...at, id: id++, was: { x, y: at.y, z }, own: { aim: turn % 2 ? 1 : -1, look: 0, come: 0, basin: BASIN, way: wayBehind(at) } } as unknown as Leviathan;
      const t = CRAWL_WHEN.dies.falls;
      if (gapOf(foe, crawlAt("dies", t, foe.own.aim, 0, 0)) < 0.95) before++;
      choosesFall(w, foe);
      if (gapOf(foe, fallAt(foe, t)) < 0.95) after++;
      all++;
    }
    expect(all).toBeGreaterThan(150);
    expect(before).toBeGreaterThan(10);
    expect(after).toBe(0);
  });
});
