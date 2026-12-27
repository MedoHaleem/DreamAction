// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from "vitest";
import type { Objective } from "../../src/levels/objective";
import { createWaypoint, placeOn, STAYS, type Waypoint } from "./waypoint";

describe("where the mark stands", () => {
  it("is over the place itself while that is in sight", () => {
    expect(placeOn({ x: 0.6, y: 0.4, ahead: true })).toEqual({ x: 0.6, y: 0.4, points: null });
  });
  it("is at the edge, with an arrow, for whatever is out of sight", () => {
    const right = placeOn({ x: 1.8, y: 0.5, ahead: true });
    expect(right.x).toBeCloseTo(0.95);
    expect(right.points).toBeCloseTo(0);
    const up = placeOn({ x: 0.5, y: -2, ahead: true });
    expect(up.y).toBeCloseTo(0.12);
    expect(up.points).toBeCloseTo(-Math.PI / 2);
  });
  it("is at the nearer side for whatever is behind him, and never over the cards", () => {
    expect(placeOn({ x: 0.51, y: 0.9, ahead: false }).x).toBeCloseTo(0.95);
    expect(placeOn({ x: 0.49, y: 0.9, ahead: false }).x).toBeCloseTo(0.05);
    for (let i = 0; i < 40; i++) {
      const { x, y } = placeOn({ x: Math.sin(i) * 3, y: Math.cos(i * 1.7) * 3, ahead: true });
      expect(x > 0.04 && x < 0.96 && y > 0.1 && y < 0.72, `${x} ${y}`).toBe(true);
    }
  });
});

describe("Alt", () => {
  let [mark, words] = [document.createElement("div"), document.createElement("div")];
  let waypoint: Waypoint;
  const goes: Objective = { kind: "go", does: "Go on to: Roof run", says: null, at: { x: 1, y: 1, z: 9 }, far: 44.6 };
  beforeEach(() => {
    [mark, words] = [document.createElement("div"), document.createElement("div")];
    mark.innerHTML = "<i></i><u></u><span></span>";
    waypoint = createWaypoint(mark, words, () => ({ x: 0.5, y: 0.5, ahead: true }));
  });

  it("shows where to go and what to do there for some seconds", () => {
    waypoint.show(() => goes, 0.1, false);
    expect(mark.style.opacity).toBe("");
    waypoint.call();
    waypoint.show(() => goes, 0.1, false);
    expect([mark.style.opacity, mark.textContent, words.textContent]).toEqual(["1", "45 m", "Go on to: Roof run"]);
    waypoint.show(() => goes, STAYS, false);
    expect([mark.style.opacity, words.style.opacity]).toEqual(["0", "0"]);
  });
  it("shows it for as long as the key is held, and no time passes in a pause", () => {
    waypoint.call();
    for (let i = 0; i < 20; i++) waypoint.show(() => goes, 1, true);
    for (let i = 0; i < 20; i++) waypoint.show(() => goes, 0, false);
    expect(mark.style.opacity).toBe("1");
  });
  it("says what to do also where there is nowhere to go, and nothing once it is over", () => {
    waypoint.call();
    waypoint.show(() => ({ ...goes, kind: "task", at: null }), 0.1, false);
    expect([mark.style.opacity, words.style.opacity]).toEqual(["0", "1"]);
    waypoint.show(() => null, 0.1, false);
    expect(words.style.opacity).toBe("0");
  });
});
