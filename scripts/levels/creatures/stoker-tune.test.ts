import { expect, it } from "vitest";
import { createPilot, SKILLS, steer } from "../../../src/levels/pilot";
import { advance, createWorld } from "../../../src/levels/play";
import { LEVELS } from "../../../src/levels/index";

/**
 * How long the Stoker lasts on his own tender, where the high signals help against him, from the moment he stands; what it
 * costs, and which attacks are seen, for each skill. TELL=1 prints it.
 */
it("lasts as long as a boss should", () => {
  for (const skill of ["new", "fair", "good"] as const) {
    const [seconds, lost, falls]: [number[], number[], number[]] = [[], [], []];
    const seen: Record<string, number> = {};
    for (let seed = 1; seed <= 8; seed++) {
      const w = createWorld(LEVELS.train, { seed, part: LEVELS.train.parts.length - 1 });
      const pilot = createPilot(w, SKILLS[skill], seed);
      let [fell, stands] = [0, 0];
      while (w.won === null && w.time < 240) {
        if (!stands && w.foes.some(({ who, mood }) => who === "stoker" && mood !== "rise")) stands = w.time;
        if (w.hero.health < 25) [w.hero.health, fell] = [100, fell + 1];
        advance(w, steer(w, pilot));
        for (const event of w.events.splice(0)) if (event.kind === "attack" && !event.blow) seen[event.attack] = (seen[event.attack] ?? 0) + 1;
      }
      seconds.push(w.time - stands);
      lost.push(w.lostHealth);
      falls.push(fell);
    }
    if (process.env.TELL) process.stdout.write(`${[skill, seconds.map((v) => v.toFixed(0)).join(" "), "| cost", lost.join(" "), "| falls", falls.join(" "), JSON.stringify(seen)].join(" ")}\n`);
    const mean = seconds.reduce((a, b) => a + b, 0) / seconds.length;
    if (skill === "fair") expect(mean).toBeGreaterThan(50);
    if (skill === "fair") expect(mean).toBeLessThan(75);
    for (const attack of ["shovel", "coals", "slam", "rush", "steam", "blaze", "backdraft"]) expect(seen[attack], `${skill}: ${attack}`).toBeGreaterThan(3);
  }
}, 90_000);
