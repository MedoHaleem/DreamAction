import { Vector3 } from "three";
import { describe, expect, it, vi } from "vitest";
import "../../../src/levels/foes";
import { BREAKS, POUND, SWEEP, sweepAt, THROW, TOLL } from "../../../src/levels/foes/bell";
import { createPilot, SKILLS, steer } from "../../../src/levels/pilot";
import { advance, createWorld } from "../../../src/levels/play";
import { trialOf } from "../../../src/levels/trial";
import { headingTo, STAND } from "../../../src/levels/world";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import { cornersOf, type Moment, Rig, strike } from "../../arena/creatures/rig";
import { creature, loose } from "./bell";
import { deepIn, GAIT } from "./bell-rig";
import { ANKLE, BALL, LINKS, SADDLE, TIPS } from "./bell-shape";

/** What the Toll's movements must keep to: it strikes where its rules hurt, stands on its feet, and never jumps. */

const parts = creature.parts();
const say = (...words: unknown[]): boolean => process.stderr.write(`${words.join(" ")}\n`);
const at = (act: string, t: number, more: Partial<Moment> = {}): Moment => ({ act, t, time: t, seed: 1, way: /walk/.test(act) ? t * 1.6 : 0, speed: { ahead: /walk/.test(act) ? 1.6 : 0, left: 0 }, ...more });
const posed = (act: string, t: number, more?: Partial<Moment>): Rig => {
  const rig = new Rig(creature.bones);
  strike(creature, rig, at(act, t, more));
  return rig;
};
const fist = (rig: Rig, way: 1 | -1): Vec3 => rig.point(way > 0 ? "fistL" : "fistR", [1.78 * way, 0.16, 0.7]);
const far = (a: Vec3, b: Vec3): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
/** What is folded or crushed out of sight, under it, or is as soft as a rope. */
const folded = /cord|tassel|line|thigh|shin|arm|fore|stub/;
const names = Object.keys(creature.acts);
const PARTS = ["", "2", "3"];

// Many builders share this computer.
vi.setConfig({ testTimeout: 30_000 });

describe("the Toll", () => {
  it.each(names)("goes through no floor in %s", (act) => {
    const { seconds } = creature.acts[act]!;
    const low: Record<string, [number, number]> = {};
    for (let i = 0; i <= seconds * 20; i++) {
      for (const { part, points } of cornersOf(creature, posed(act, i / 20), parts)) {
        const y = Math.min(...points.map((p) => p[1]));
        if (y < (low[part.bone]?.[0] ?? -0.02)) low[part.bone] = [y, i / 20];
      }
    }
    if (process.env.TELL) say(act, Object.entries(low).map(([bone, [y, t]]) => `${bone} ${(y * 100).toFixed(0)} cm at ${t.toFixed(2)}`).join(", "));
    for (const [bone, [y, t]] of Object.entries(low)) expect(y, `${bone} at ${t} s`).toBeGreaterThan(folded.test(bone) ? -0.2 : -0.09);
  });

  it.each(PARTS)("puts its fists where the rules hurt, on the second, in pound%s", (part) => {
    for (const { at: t, ahead, left } of POUND.blows) {
      const rig = posed(`pound${part}`, t);
      const hands = left > 0 ? [fist(rig, 1)] : left < 0 ? [fist(rig, -1)] : [fist(rig, 1), fist(rig, -1)];
      const middle = [0, 1, 2].map((k) => hands.reduce((sum, p) => sum + p[k]!, 0) / hands.length) as unknown as Vec3;
      if (process.env.TELL) say("pound", t, middle.map((v) => v.toFixed(2)).join(" "));
      expect(far(middle, [left, 0, ahead]), `the blow at ${t} s`).toBeLessThan(0.3);
      expect(Math.min(...hands.map((p) => fist(posed(`pound${part}`, t - 0.1), p[0] > 0 ? 1 : -1)[1])), "it comes from above").toBeGreaterThan(0.5);
    }
  });

  it.each(PARTS)("reaches as far as the sweep hurts, with the arms where the rules have them, in sweep%s", (part) => {
    let most = 0;
    for (let t = SWEEP.from + 0.15; t < SWEEP.to - 0.15; t += 0.05) {
      const rig = posed(`sweep${part}`, t);
      const { twist, spin } = sweepAt(t);
      for (const way of [1, -1] as const) {
        const reach = Math.max(...cornersOf(creature, rig, parts).filter(({ part }) => (way > 0 ? /(fist|grip)L/ : /(fist|grip)R/).test(part.bone)).flatMap(({ points }) => points.map(([x, , z]) => Math.hypot(x, z))));
        const [x, y, z] = fist(rig, way);
        const off = Math.atan2(x, z) - (twist + spin + (way * Math.PI) / 2);
        if (process.env.TELL === "2") say("sweep", t.toFixed(2), way, "reach", reach.toFixed(2), "up", y.toFixed(2), "behind", Math.atan2(Math.sin(off), Math.cos(off)).toFixed(2));
        expect(Math.abs(Math.atan2(Math.sin(off), Math.cos(off)))).toBeLessThan(0.4);
        expect(y).toBeLessThan(1.5);
        most = Math.max(most, reach);
      }
    }
    if (process.env.TELL) say("sweep reaches", most.toFixed(3));
    expect(Math.abs(most - SWEEP.reach)).toBeLessThan(0.08);
  });

  it("keeps its arms out of its own yoke", () => {
    const hard = parts.filter(({ bone }) => /^(fore|fist|grip)/.test(bone));
    const worst: Record<string, [number, string]> = {};
    for (const act of names) {
      const { seconds } = creature.acts[act]!;
      for (let t = 0; t <= seconds; t += 1 / 30) {
        const rig = posed(act, t);
        // Into the bell's own space, where the beam lies still but for what it rocks.
        const back = rig.world("yoke").clone().invert();
        for (const { part, points } of cornersOf(creature, rig, hard)) {
          for (const p of points) {
            const [x, y, z] = new Vector3(...p).applyMatrix4(back).add(new Vector3(...SADDLE)).toArray();
            const deep = Math.min(1.25 - Math.abs(x), y - 3.6, 4.17 - y, 0.18 - Math.abs(z));
            if (deep > (worst[act]?.[0] ?? 0)) worst[act] = [deep, `${part.bone} at ${t.toFixed(2)}`];
          }
        }
      }
    }
    if (process.env.TELL) say("in the yoke", JSON.stringify(worst));
    expect(worst).toEqual({});
  });

  it("keeps its arms out of its own bronze", () => {
    const hard = parts.filter(({ bone }) => /^(fore|fist|grip)/.test(bone));
    const worst: Record<string, [number, string]> = {};
    for (const act of names) {
      const { seconds } = creature.acts[act]!;
      for (let t = 0; t <= seconds; t += 1 / 20) {
        const rig = posed(act, t);
        const back = rig.world("bell").clone().invert();
        for (const { part, points } of cornersOf(creature, rig, hard)) {
          for (const p of points) {
            const deep = deepIn(new Vector3(...p).applyMatrix4(back).add(new Vector3(...TIPS)).toArray());
            if (deep > (worst[act]?.[0] ?? 0)) worst[act] = [deep, `${part.bone} at ${t.toFixed(2)}`];
          }
        }
      }
    }
    if (process.env.TELL) say("in the bronze", Object.entries(worst).map(([act, [deep, where]]) => `${act} ${(deep * 100).toFixed(0)} cm ${where}`).join(", "));
    for (const [act, [deep, where]] of Object.entries(worst)) expect(deep, `${act}: ${where}`).toBeLessThan(0.05);
  });

  it("throws its rope out under the lip and never through the wall", () => {
    for (let t = THROW.out; t < THROW.home; t += 0.05) {
      const rig = posed("clapper", t);
      const back = rig.world("bell").clone().invert();
      const line = Array.from({ length: LINKS }, (_, i) => rig.point(`line${i}`, [0, 1.6, 0])).concat([rig.point("ball", BALL)]);
      for (let i = 1; i < line.length; i++) {
        for (let k = 0; k <= 6; k++) {
          const at = line[i - 1]!.map((v, n) => v + ((line[i]![n]! - v) * k) / 6) as unknown as Vec3;
          const [x, y, z] = new Vector3(...at).applyMatrix4(back).add(new Vector3(...TIPS)).toArray();
          const r = Math.hypot(x, z);
          expect(y > 0.95 && y < 1.6 && r > 1.1 && r < 1.34, `the rope is in the wall at ${t.toFixed(2)} s: ${r.toFixed(2)} out, ${y.toFixed(2)} up`).toBe(false);
        }
      }
    }
  });

  it("stands on feet that do not slide", () => {
    for (const act of names.filter((name) => !["rise", "death", "drop", "drop2", "drop3"].includes(name))) {
      const { seconds } = creature.acts[act]!;
      let worst: [number, string] = [0, ""];
      for (const side of ["L", "R"] as const) {
        const sole = (t: number): Vec3 => posed(act, t).point(`foot${side}`, [side === "L" ? ANKLE[0] : -ANKLE[0], 0, 0.05]);
        const speed = /walk/.test(act) ? 1.6 : 0;
        for (let t = 1 / 60; t < seconds; t += 1 / 60) {
          const [a, b] = [sole(t - 1 / 60), sole(t)];
          if (a[1] > 0.04 || b[1] > 0.04) continue;
          const slides = Math.hypot(b[0] - a[0], b[2] - a[2] + speed / 60) * 60;
          if (slides > worst[0]) worst = [slides, `${act} ${side} at ${t.toFixed(2)}`];
        }
      }
      if (process.env.TELL) say(`slides ${worst[0].toFixed(2)} m/s: ${worst[1]}`);
      expect(worst[0], worst[1]).toBeLessThan(/sweep/.test(act) ? 3 : /stagger|breaks/.test(act) ? 1.5 : 0.75);
    }
  });

  it("walks on its right fist at the end, and that does not slide either", () => {
    const knuckles = (t: number): Vec3 => fist(posed("walk3", t), -1);
    let [worst, down] = [0, 0];
    const most = GAIT.stride / 1.6;
    for (let t = 1 / 60; t < most; t += 1 / 60) {
      const [a, b] = [knuckles(t - 1 / 60), knuckles(t)];
      if (a[1] > 0.1 || b[1] > 0.1) continue;
      down += 1 / 60;
      const slides = Math.hypot(b[0] - a[0], b[2] - a[2] + 1.6 / 60) * 60;
      if (process.env.TELL && slides > 0.4) say("fist", t.toFixed(2), slides.toFixed(2), a.map((v) => v.toFixed(3)).join(" "), "|", b.map((v) => v.toFixed(3)).join(" "));
      worst = Math.max(worst, slides);
    }
    if (process.env.TELL) say(`its fist slides ${worst.toFixed(2)} m/s and is down ${((down / most) * 100).toFixed(0)}%`);
    expect(worst).toBeLessThan(0.7);
    expect(down / most).toBeGreaterThan(0.4);
  });

  it("begins and ends every act as it stands, and never jumps", () => {
    const bones = creature.bones.map(({ name }) => name).filter((name) => !/line|tassel|cord/.test(name));
    const rest = (name: string): Vec3 => creature.bones.find((bone) => bone.name === name)!.at;
    const places = (rig: Rig): Vec3[] => bones.map((name) => rig.point(name, name === "ball" ? BALL : rest(name)));
    for (const act of names.filter((name) => !creature.acts[name]!.loops)) {
      const { seconds } = creature.acts[act]!;
      // From the way it stands in this part of the fight; a mark leads from one to the next.
      const part = /\d$/.exec(act)?.[0] ?? "";
      const [from, to] = act === "breaks" ? ["idle", "idle2"] : act === "breaks2" ? ["idle2", "idle3"] : act === "death" ? ["idle3", ""] : [`idle${part}`, `idle${part}`];
      if (act !== "rise" && act !== "meet-rise") places(posed(act, 0)).forEach((p, i) => expect(far(p, places(posed(from, 0))[i]!), `${act} begins with its ${bones[i]}`).toBeLessThan(0.3));
      if (act !== "death") places(posed(act, seconds)).forEach((p, i) => expect(far(p, places(posed(to, 0))[i]!), `${act} ends with its ${bones[i]}`).toBeLessThan(/ball|hot/.test(bones[i]!) ? 0.6 : 0.25));
      let worst: [number, string] = [0, ""];
      let was = places(posed(act, 0));
      for (let t = 1 / 60; t <= seconds; t += 1 / 60) {
        const now = places(posed(act, t));
        now.forEach((p, i) => {
          const gap = far(p, was[i]!);
          if (gap > worst[0]) worst = [gap, `${act}: ${bones[i]} at ${t.toFixed(2)}`];
        });
        was = now;
      }
      if (process.env.TELL) say(`${(worst[0] * 60).toFixed(0)} m/s, ${worst[1]}`);
      expect(worst[0], worst[1]).toBeLessThan(/drop/.test(act) ? 1 : /rise|pound/.test(act) ? 0.95 : /clapper|sweep|breaks/.test(act) ? 0.8 : 0.7);
    }
  });

  it("lets him answer both of its rings with a dodge aside, though he stands still otherwise", () => {
    for (const far of [3.5, 5, 7]) {
      for (const way of [1, -1]) {
        const w = createWorld(trialOf({ who: "bell", only: "toll" }), { seed: 5 });
        let [tolls, dodges] = [0, 0];
        while (tolls < 2 && w.time < 30) {
          const foe = w.foes.find(({ who }) => who === "bell");
          // Where he waits for it: as far off as asked, until it begins.
          if (foe && (foe.mood === "rise" || (foe.attack === null && foe.own.last === null))) [w.hero.x, w.hero.z] = [foe.x + Math.sin(foe.heading) * far, foe.z + Math.cos(foe.heading) * far];
          // On the beat, and as much later as the ring is on its way to him.
          const gap = foe ? Math.hypot(w.hero.x - foe.x, w.hero.z - foe.z) : 0;
          const comes = (TOLL.rings[dodges] ?? 99) + Math.max(0, gap - TOLL.from - 0.32) / TOLL.fast;
          const dodge = foe?.attack === "toll" && foe.at > comes - 0.1;
          if (dodge) dodges++;
          const yaw = foe ? headingTo(w.hero, foe) : 0;
          advance(w, { ...STAND, yaw, pitch: 0, eye: [w.hero.x, 1.65, w.hero.z], right: dodge ? way : 0, dodge });
          for (const event of w.events.splice(0)) if (event.kind === "attack" && !event.blow) tolls++;
        }
        if (process.env.TELL) say(`toll at ${far} m, dodging ${way}: lost ${w.lostHealth}, ${dodges} dodges`);
        expect(dodges).toBe(TOLL.rings.length);
        expect(w.lostHealth, `${far} m, ${way}`).toBe(0);
      }
    }
  });

  it("shows all of its attacks in nearly every fight, and breaks at both marks", () => {
    const fights = (["good", "fair"] as const).flatMap((skill) => Array.from({ length: 12 }, (_, seed) => {
      const w = createWorld(trialOf({ who: "bell" }), { seed: seed + 1 });
      const pilot = createPilot(w, SKILLS[skill], seed + 1);
      const [plan, times]: [string[], Record<string, number>] = [[], {}];
      let was = "";
      while (!w.over && w.time < 240 && w.won === null) {
        w.hero.health = Math.max(w.hero.health, 60);
        advance(w, steer(w, pilot));
        w.events.length = 0;
        const foe = w.foes.find(({ who }) => who === "bell");
        if (!foe) break;
        const now = foe.own.breaks !== null ? "BREAKS" : foe.mood === "stagger" ? "down" : (foe.attack ?? "");
        if (now && now !== was) plan.push(now);
        times[now] = (times[now] ?? 0) + 1 / 60;
        was = now;
      }
      if (process.env.TELL) say(skill, seed + 1, `${w.time.toFixed(0)} s, cost ${w.lostHealth}:`, plan.join(" "), `| open ${(times[""] ?? 0).toFixed(0)} s, twelve ${(times.twelve ?? 0).toFixed(0)} s`);
      return { skill, plan, seconds: w.time };
    }));
    const whole = fights.filter(({ plan }) => ["toll", "pound", "drop", "clapper", "sweep", "twelve"].every((name) => plan.includes(name)));
    const mean = (skill: string): number => fights.filter((one) => one.skill === skill).reduce((sum, { seconds }) => sum + seconds, 0) / 12;
    if (process.env.TELL) say(`${whole.length} of 24 fights with all six; good ${mean("good").toFixed(0)} s, fair ${mean("fair").toFixed(0)} s, ${Math.min(...fights.map(({ seconds }) => seconds)).toFixed(0)} to ${Math.max(...fights.map(({ seconds }) => seconds)).toFixed(0)}`);
    expect(whole.length).toBeGreaterThanOrEqual(22);
    for (const { plan } of fights) expect(plan.filter((name) => name === "BREAKS").length).toBe(2);
    for (const skill of ["good", "fair"]) {
      expect(mean(skill)).toBeGreaterThan(45);
      expect(mean(skill)).toBeLessThan(75);
    }
    expect(BREAKS.seconds).toBeLessThan(2);
  });

  it("lets no more than 2 s pass between two attacks, and its twelve strokes can be walked through", () => {
    for (const skill of ["good", "fair"] as const) {
      for (const seed of [1, 2, 3, 4]) {
        const w = createWorld(trialOf({ who: "bell" }), { seed });
        const pilot = createPilot(w, SKILLS[skill], seed);
        const costs: Record<string, number[]> = {};
        const lulls: string[] = [];
        let [since, was, lost]: [number, string | null, number] = [0, null, 0];
        while (!w.over && w.time < 240 && w.won === null) {
          w.hero.health = Math.max(w.hero.health, 60);
          advance(w, steer(w, pilot));
          w.events.length = 0;
          const foe = w.foes.find(({ who }) => who === "bell");
          if (!foe) break;
          if (foe.attack !== was) {
            if (was) (costs[was] ??= []).push(w.lostHealth - lost);
            if (foe.attack) {
              lost = w.lostHealth;
              if (foe.attack !== "twelve" && since > 0 && Object.keys(costs).length) lulls.push(since.toFixed(1));
            }
            [was, since] = [foe.attack, 0];
          }
          since = foe.attack === null && foe.mood === "chase" && foe.own.breaks === null ? since + 1 / 60 : 0;
        }
        if (process.env.TELL) say(skill, seed, `${w.time.toFixed(0)} s, cost ${w.lostHealth}`, JSON.stringify(costs), "lulls", lulls.join(" "));
        expect(Math.max(...lulls.map(Number)), `${skill} ${seed}`).toBeLessThanOrEqual(2.1);
        // Whoever goes with the gap pays for one mistake or two, not for the whole of it.
        for (const cost of costs.twelve ?? []) expect(cost, `twelve, ${skill} ${seed}`).toBeLessThanOrEqual(16);
      }
    }
  });

  it("throws the ball as far as the rules say, and shots do not meet its limbs", () => {
    expect(posed("clapper", THROW.there + 0.1).point("ball", BALL)[2]).toBeCloseTo(THROW.far, 1);
    for (const bone of ["armL", "stubR", "foreR", "fistL", "cordR", "ball", "line3"]) expect(loose.test(bone)).toBe(true);
    expect(parts.reduce((sum, { mesh }) => sum + mesh.triangles, 0)).toBeLessThan(16_000);
  });
});
