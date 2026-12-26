import { describe, expect, it } from "vitest";
import { BLANK, strokeRun } from "../../../src/levels/foes/blank";
import { Rig, strike } from "../../arena/creatures/rig";
import { creature } from "./blank";
import { ANKLE, EDGE, TIP } from "./blank-shape";

/** Where the rules and the picture of the Blank have to agree, and that it does not slide. */

const rig = new Rig(creature.bones);
const at = (act: string, t: number, way = 0, ahead = 0): Rig => {
  strike(creature, rig, { act, t, time: t, seed: 0, way, speed: { ahead, left: 0 } });
  return rig;
};
const tip = (act: string, t: number) => at(act, t).point("tips", TIP);
/** What a leg stands on. */
const under = (side: "L" | "R") => rig.point(`foot${side}`, [side === "L" ? ANKLE[0] : -ANKLE[0], 0, ANKLE[2]]);

describe("the Blank", () => {
  it("strikes on its frame although one act leads over into the next", () => {
    for (const [act, next, seconds] of [["windup", "stroke", BLANK.stroke.windup], ["raise", "flick", BLANK.flick.windup]] as const) {
      for (const t of [0.02, 0.05, 0.1]) {
        const alone = at(next, t).point("tips", TIP);
        strike(creature, rig, { act: next, t, since: t, before: { act, t: seconds }, time: t, seed: 0, way: 0, speed: { ahead: 0, left: 0 } });
        const led = rig.point("tips", TIP);
        expect(Math.hypot(...alone.map((v, i) => v - led[i]!)), `${act} into ${next} at ${t}`).toBeLessThan(0.05);
      }
    }
  });

  it("lets go of the paint where its brush is", () => {
    const { flick } = BLANK;
    const [left, up, forth] = tip("raise", flick.windup);
    const [f, l, u] = flick.from;
    console.info("released at", [forth, left, up].map((v) => v.toFixed(2)).join(" "));
    expect(Math.hypot(forth - f, left - l, up - u)).toBeLessThan(0.08);
  });

  it("paints where a stroke hits, on the frame in which it does", () => {
    const { stroke } = BLANK;
    const line = Array.from({ length: 31 }, (_, i) => {
      const t = i * 0.01;
      const forth = stroke.runs * (strokeRun(t) - 1);
      const ends = [TIP, ...EDGE].map((p) => at("stroke", t).point("tips", p));
      return { t, x: ends[0]![0], y: ends[0]![1], z: ends[0]![2] + forth, far: Math.max(...ends.map((p) => p[2])) + forth };
    });
    console.info(line.map(({ t, x, y, z }) => `${t.toFixed(2)}: ${[x, y, z].map((v) => v.toFixed(2)).join(" ")}`).join("\n"));
    const hit = line[Math.round(stroke.hits * 100)]!;
    expect(Math.abs(hit.x)).toBeLessThan(0.35);
    expect(Math.abs(hit.far - (stroke.out + stroke.deep))).toBeLessThan(0.15);
    // Without a run it lies just as far ahead, and it goes from one side to the other within the blow.
    expect(Math.min(...line.map(({ x }) => x))).toBeLessThan(-0.7);
    expect(Math.max(...line.map(({ x }) => x))).toBeGreaterThan(0.7);
  });

  it("keeps the leg that stands where it is", () => {
    let worst = 0;
    const speed = 2.6;
    for (let way = 0; way < 4; way += 0.02) {
      const here = (["L", "R"] as const).map((side) => (at("walk", way / speed, way, speed), under(side)));
      const next = (["L", "R"] as const).map((side) => (at("walk", (way + 0.02) / speed, way + 0.02, speed), under(side)));
      // At least one of them stands (rolled forward, it rides up to 3 cm on its threads), and that one goes back as fast as the body goes on.
      worst = Math.max(worst, Math.min(...[0, 1].map((i) => Math.abs(next[i]![2] - here[i]![2] + 0.02) + Math.max(0, here[i]![1] - 0.032))));
    }
    expect(worst).toBeLessThan(0.006);
    for (const [act, sides, from, to] of [
      ["windup", "LR", 0.44, BLANK.stroke.windup], ["stroke", "L", BLANK.stroke.hits, BLANK.stroke.lasts], ["stroke", "R", 0.27, BLANK.stroke.lasts], ["raise", "LR", 0.4, BLANK.flick.windup],
      ["flick", "L", 0, 0.58], ["flick", "R", 0.36, 0.66], ["rest", "L", 0, 0.42], ["rest", "R", 0.4, 0.95], ["fill", "LR", 0.34, 1.2],
    ] as const) {
      for (const side of [...sides] as ("L" | "R")[]) {
        const places = Array.from({ length: 12 }, (_, i) => (at(act, from + ((to - from) * i) / 11), under(side)));
        const slid = Math.max(...places.map(([x, , z]) => Math.hypot(x - places[0]![0], z - places[0]![2])));
        expect(slid, `${act}, ${side}`).toBeLessThan(0.06);
      }
    }
  });
});
