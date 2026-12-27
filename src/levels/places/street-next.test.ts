import { expect, test } from "vitest";
import { playThrough, SKILLS } from "../pilot";
import type { World } from "../world";
import { street } from "./street";

const [SKILL, SEEDS, PART] = [(process.env.SKILL ?? "fair") as keyof typeof SKILLS, (process.env.SEEDS ?? "1").split(",").map(Number), Number(process.env.PART ?? 0)];
for (const seed of SEEDS) test(`${SKILL} ${seed}`, () => {
  const deaths: string[] = [];
  const falls: string[] = [];
  const hurts: Record<string, number> = {};
  let [lost, pale] = [0, 0];
  const watch = (w: World): void => {
    const beat = Object.entries(w.beats).filter(([, b]) => b.begun !== null && b.done === null).map(([id]) => id)[0] ?? "-";
    if (w.lostHealth > lost) hurts[beat] = (hurts[beat] ?? 0) + w.lostHealth - lost;
    if (w.lostHealth > lost && beat === "-" && process.env.WHERE) console.info(`parts loss at ${w.s.toFixed(1)} ${w.hero.x.toFixed(1)} ${w.hero.z.toFixed(1)} front ${w.own.white.front.toFixed(1)} ${w.own.white.line} inside ${w.own.white.inside.toFixed(1)} foes ${w.foes.map((f) => f.who)} done ${Object.entries(w.beats).filter(([, b]) => b.done !== null).length}`);
    lost = w.lostHealth;
    if (w.own.pale.left > 0) pale += 1 / 60;
    for (const event of w.events) {
      if (event.kind === "over") deaths.push(`${Object.entries(w.beats).filter(([, b]) => b.begun !== null && b.done === null).map(([id]) => id)}@${w.s.toFixed(0)}`);
      if (event.kind === "fell") falls.push(`${Object.entries(w.beats).filter(([, b]) => b.begun !== null && b.done === null).map(([id]) => id)}@${w.s.toFixed(0)}`);
    }
  };
  const r = playThrough(street, { skill: SKILLS[SKILL], seed, part: PART, most: 1500, upgrades: true, watch });
  console.info(`${SKILL} ${seed}: ${r.won ? "won" : "NOT WON"} ${r.seconds.toFixed(0)} s, tries ${r.triesByPart.join(" ")}, lost ${r.lostHealth.toFixed(0)}
parts ${r.parts.map((t) => t.toFixed(0)).join(" ")}
beats ${r.beats.map(({ id, lasts }) => `${id} ${lasts.toFixed(0)}`).join(", ")}
hurts ${Object.entries(hurts).map(([id, much]) => `${id} ${much.toFixed(0)}`).join(", ")}; pale ${pale.toFixed(0)} s
deaths ${deaths.join(" ")} | falls ${falls.join(" ")}${r.stuck ? `\nSTUCK ${JSON.stringify(r.stuck)}` : ""}`);
  expect(r.won).toBe(true);
}, 120_000);
