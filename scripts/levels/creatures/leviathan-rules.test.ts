import { describe, expect, it } from "vitest";
// First of all: the list of all nightmares and each of them know each other.
import { advance, createWorld } from "../../../src/levels/play";
import { ACTS, aimOf, FALLEN, type Leviathan, stanceAt, STREAM, streamOf, wayOf, WHEN, wornOf } from "../../../src/levels/foes/leviathan";
import { trialOf } from "../../../src/levels/trial";
import { moodOf, type Orders, strikeUp, type World } from "../../../src/levels/world";

const NOTHING: Orders = { ahead: 0, right: 0, yaw: 0, pitch: 0, eye: [0, 1.6, 0], aim: false, fire: false, dodge: false, reload: false };
const beast = (w: World): Leviathan => w.foes.find((foe): foe is Leviathan => foe.who === "leviathan")!;
/** Runs until something holds, with a hero who cannot be killed. */
function until(w: World, holds: () => boolean, most = 30, orders: () => Orders = () => NOTHING): boolean {
  for (let i = 0; i < most * 60; i++) {
    w.hero.health = 100;
    advance(w, orders());
    if (holds()) return true;
  }
  return false;
}
function meets(only: string): World {
  const w = createWorld(trialOf({ who: "leviathan", only }), { seed: 3 });
  until(w, () => beast(w)?.mood === "chase" && beast(w).attack === null && beast(w).own.shown);
  return w;
}

describe("the Leviathan", () => {
  it("goes back into the water after a stagger in the deck", () => {
    const w = meets("bite");
    const foe = beast(w);
    foe.own.phase = 1;
    strikeUp(w, foe, "swallow");
    w.hero.x = foe.x + 5;
    expect(until(w, () => foe.attack === "swallow" && foe.at > WHEN.swallow.bursts + 0.6)).toBe(true);
    const strays = (): number => Math.min(...foe.own.spots.map(({ x, z }) => Math.hypot(foe.x - x, foe.z - z)));
    expect(strays()).toBeGreaterThan(0.3);
    strikeUp(w, foe, null);
    moodOf(foe, "stagger");
    until(w, () => false, 10);
    expect(strays()).toBeLessThan(0.3);
    expect(foe.own.hole).toBeNull();
  });

  it("has a breath that takes its time to the far end", () => {
    const w = meets("breath");
    const foe = beast(w);
    for (const after of [0.1, 0.2, 0.3]) {
      expect(until(w, () => foe.attack === "breath" && foe.at >= WHEN.breath.from + after && foe.at < WHEN.breath.from + after + 0.05)).toBe(true);
      const { from, to } = streamOf(w, foe)!;
      expect(Math.hypot(to.x - from.x, to.z - from.z)).toBeLessThanOrEqual((after + 0.05) * STREAM.fast);
    }
  });

  const across = (w: World, foe: Leviathan): number => {
    const { x, z, turn } = foe.own.coil!;
    return (w.hero.x - x) * Math.sin(turn) + (w.hero.z - z) * Math.cos(turn);
  };
  it("pushes him along with its coil, and never goes through him", () => {
    for (const far of [3, 4.5, 6, 7.5]) {
      const w = meets("coil");
      const foe = beast(w);
      until(w, () => foe.attack === "coil" && foe.at > 0.1 && foe.at < 0.3);
      const place = (): void => void ([w.hero.x, w.hero.z] = [foe.x + Math.sin(foe.heading) * far, foe.z + Math.cos(foe.heading) * far]);
      place();
      let [side, crossed, blows] = [0, false, 0];
      until(w, () => {
        blows += w.events.splice(0).filter(({ kind }) => kind === "hurt").length;
        if (!foe.own.coil || foe.at < WHEN.coil.falls + 0.35 || foe.at > WHEN.coil.sinks) return foe.at > WHEN.coil.sinks;
        const now = across(w, foe);
        if (!w.hero.leap && Math.abs(now) < FALLEN.hd * 0.8) crossed = true;
        side ||= Math.sign(now);
        return false;
      }, 6);
      expect(crossed, `standing ${far} m away`).toBe(false);
      expect(blows).toBeLessThan(2);
    }
  });

  it("lets him over its coil when he runs at it", () => {
    const w = meets("coil");
    const foe = beast(w);
    until(w, () => foe.attack === "coil" && foe.at > 0.1 && foe.at < 0.3);
    [w.hero.x, w.hero.z] = [foe.x + Math.sin(foe.heading) * 9, foe.z + Math.cos(foe.heading) * 9];
    until(w, () => foe.at > WHEN.coil.falls + 0.35);
    const before = Math.sign(across(w, foe));
    const { turn } = foe.own.coil!;
    let leaps = 0;
    until(w, () => {
      leaps += w.events.splice(0).filter(({ kind }) => kind === "leap").length;
      return leaps > 0 && !w.hero.leap;
    }, 2, () => ({ ...NOTHING, ahead: 1, yaw: turn + (before > 0 ? Math.PI : 0) }));
    expect(leaps).toBe(1);
    expect(Math.sign(across(w, foe))).toBe(-before);
  });

  it("carries aim and wear in one number", () => {
    for (const aim of [-1, 1, 0, 4, 7.3, 8.6]) for (const worn of [0, 0.33, 1, 2]) {
      expect(aimOf(wayOf(aim, worn))).toBeCloseTo(aim, 6);
      expect(wornOf(wayOf(aim, worn))).toBeCloseTo(worn, 6);
    }
    expect([aimOf(8), wornOf(8)]).toEqual([8, 0]);
  });

  it("begins and ends every attack as it stands at ease, however worn", () => {
    for (const worn of [0, 1, 2]) for (const act of ["bite", "breath", "wave", "spit", "coil", "rage"] as const) {
      const way = wayOf(1, worn);
      for (const t of [0, ACTS[act].seconds]) {
        const [a, b] = [stanceAt(act, t, way), stanceAt("idle", 0, way)];
        a.knots.forEach((knot, i) => expect(Math.hypot(...knot.map((v, k) => v - b.knots[i]![k]!)), `${act} at ${t}, knot ${i}`).toBeLessThan(0.45));
      }
    }
  });
});
