import { describe, expect, it } from "vitest";
import { type Orders, STEP } from "./banisher";
import { KINDS } from "./kinds";
import { ATTACK_NAMES, BOSS } from "./marionette-acts";
import { advance, createRun, fell, type Fight, skipMidnight } from "./fight";
import { FIRST_HOUR, hourOf, MIDNIGHT, RUN, WAVES } from "./waves";

const still: Orders = { ahead: 0, right: 0, yaw: 0, pitch: 0, eye: [0, 1.6, -3], aim: false, fire: false, dodge: false, reload: false };
const run = (f: Fight, seconds: number, own: Partial<Orders> = {}): Fight["events"] => {
  const heard: Fight["events"] = [];
  for (let i = 0; i < Math.round(seconds / STEP); i++) {
    f.hero.health = 100;
    advance(f, { ...still, ...own });
    heard.push(...f.events.splice(0));
  }
  return heard;
};
/** Everybody who has come up falls at once. */
const strike = (f: Fight): void => {
  for (const block of [...f.blocks]) if (block.mood !== "rise") fell(f, block, false, "shot");
};
const clear = (f: Fight): Fight["events"] => {
  const heard: Fight["events"] = [];
  for (let i = 0; i < 4000 && (f.run!.phase === "starts" || f.run!.phase === "fight"); i++) {
    heard.push(...run(f, STEP));
    if (i % 20 === 0) strike(f);
  }
  return heard;
};

describe("the waves", () => {
  it("bring everybody they should, never too many at once, and one hour each", () => {
    const f = createRun(4);
    let hour = hourOf(f.run!);
    expect(hour).toBe(FIRST_HOUR);
    WAVES.forEach(({ comes, most }, wave) => {
      expect(f.run).toMatchObject({ wave, phase: "starts" });
      const who: string[] = [];
      while (f.run!.phase !== "rest") {
        for (const event of run(f, STEP)) if (event.kind === "rise") who.push(event.who);
        expect(f.blocks.length).toBeLessThanOrEqual(most);
        expect(hourOf(f.run!)).toBeGreaterThanOrEqual(hour);
        hour = hourOf(f.run!);
        if (Math.round(f.time / STEP) % 25 === 0) strike(f);
        expect(f.time).toBeLessThan(200);
      }
      expect(who).toEqual(comes);
      if (wave < 3) expect(hourOf(f.run!)).toBe(FIRST_HOUR + wave + 1);
      else expect(hourOf(f.run!)).toBeLessThan(12);
      run(f, RUN.rest + STEP);
    });
    expect(f.run!.phase).toBe("midnight");
    expect(hourOf(f.run!)).toBe(12);
  });

  it("wait until the last has fallen, and then give health and a star", () => {
    const f = createRun(4);
    run(f, 30);
    expect(f.run).toMatchObject({ wave: 0, phase: "fight" });
    clear(f);
    // `run` keeps him whole, so the gift is looked at by itself.
    const g = createRun(4);
    Object.assign(g.run!, { phase: "fight", queue: [] });
    Object.assign(g.hero, { health: 40, lucidity: 0 });
    advance(g, still);
    expect(g.hero).toMatchObject({ health: 40 + RUN.heals, lucidity: RUN.stars });
    expect(g.events.some((event) => event.kind === "hour" && event.hour === 9)).toBe(true);
  });

  it("end the run where he falls", () => {
    const f = createRun(4, 1);
    run(f, 4);
    f.hero.health = 0;
    advance(f, still);
    expect(f.over).toBe(true);
  });
});

describe("midnight", () => {
  it("strikes twelve times, and only then the Marionette comes; its landing and the end agree with its own rise", () => {
    const f = createRun(4, WAVES.length);
    Object.assign(f.hero, { x: 9, z: 6, health: 12, shots: 0, lucidity: 0 });
    const heard: [number, string][] = [];
    for (let i = 0; f.run!.phase === "midnight"; i++) {
      advance(f, { ...still, ahead: 1, fire: true, dodge: true, cast: "angel" });
      for (const event of f.events.splice(0)) heard.push([i * STEP, event.kind]);
      expect(i).toBeLessThan(60 * 20);
    }
    const times = heard.filter(([, kind]) => kind === "strike").map(([t]) => t);
    expect(times).toHaveLength(12);
    times.forEach((t, i) => expect(t).toBeCloseTo(MIDNIGHT.strikes[i]!, 1));
    const rises = heard.find(([, kind]) => kind === "rise")![0];
    expect(rises).toBeGreaterThan(times[11]!);
    expect(MIDNIGHT.ends - MIDNIGHT.rises).toBeGreaterThan(KINDS.marionette.rise);
    expect(MIDNIGHT.lands - MIDNIGHT.rises).toBeCloseTo(2.4, 5);
    expect(heard.some(([, kind]) => ["shot", "dodge", "cast", "hurt"].includes(kind))).toBe(false);
    expect(f.hero).toMatchObject({ ...MIDNIGHT.hero, health: 100, shots: 6, lucidity: 3 });
    expect(f.blocks[0]).toMatchObject({ kind: "marionette", ...MIDNIGHT.boss });
    run(f, 3);
    expect(ATTACK_NAMES).toContain(f.boss!.last[0]);
  });

  it("can be skipped at any moment", () => {
    for (const t of [0.1, 1.6, 5, 9.5, 11.5]) {
      const f = createRun(4, WAVES.length);
      run(f, t);
      skipMidnight(f);
      expect(f.run).toMatchObject({ phase: "boss" });
      expect(f.blocks).toHaveLength(1);
      expect(f.blocks[0]).toMatchObject({ kind: "marionette", mood: "chase" });
      expect(f.hero).toMatchObject({ ...MIDNIGHT.hero, health: 100 });
      run(f, 2);
      expect(f.blocks[0]!.attack).toBeTruthy();
    }
  });

  it("is won when the Marionette falls", () => {
    const f = createRun(4, WAVES.length, MIDNIGHT.rises);
    run(f, MIDNIGHT.ends - MIDNIGHT.rises + 0.2);
    expect(f.run!.phase).toBe("boss");
    fell(f, f.blocks[0]!, false, "shot");
    expect(run(f, BOSS.ends + 0.2).some(({ kind }) => kind === "won")).toBe(true);
  });
});
