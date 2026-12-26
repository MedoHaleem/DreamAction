import { CALL, meeting } from "../../../src/levels/meets/pharmacy";
import { DRAWER, ROUND } from "../../../src/levels/places/pharmacy-rules";
import { createStrokes } from "../../arena/midnight/scene-strokes";
import { Rig, strike } from "../../arena/creatures/rig";
import { creature } from "../creatures/wrongname";
import { staging } from "../places/pharmacy-moves";
import { blows, smooth, soft, track } from "./camera";
import { stareOf } from "./hero";
import type { Meet } from "./meet";
import { boxAt, createProps, layBurst } from "./pharmacy-burst";
import { createDark } from "./pharmacy-dark";
import { BELL, CUTS, HITS, LIES, shotAt } from "./pharmacy-cameras";
import { createFlock, layWind } from "./pharmacy-flock";
import { createHall, lampOut, relit, roundTo } from "./pharmacy-hall";
import { createWrong, title } from "./pharmacy-name";
import { waveAt } from "./pharmacy-wave";

/** The Wrong Name is called: a bell, the dark, a swarm of slips, silence, a fist, and somebody made of all of it. */

const { stages, lasts } = meeting;

/** Where he looks: at the bell, after the drawers, up into the swarm, down at the slip, and up at what has come. */
function looksAt(t: number): [number, number, number] {
  if (t < stages) return [0, 1.6, ROUND.z];
  const x = track(t, [stages, BELL[0]], [1.95, -4], [2.35, 6], [CALL.above, 0], [CALL.slams, 0], [CALL.slams + 0.1, 0.4], [CALL.leans, 0], [CALL.fists[0], -1.6], [CALL.fists[0] + 0.12, -1.6], [CALL.fists[1] + 0.03, 1.6], [CALL.over - 0.15, 0]);
  const y = track(t, [stages, BELL[1]], [2.1, 3.5], [CALL.face, 3], [CALL.below - 0.02, 3.6], [CALL.below + 0.3, 9.5], [CALL.still, 7], [CALL.lies, LIES[1]], [CALL.bursts - 0.1, LIES[1]], [CALL.bursts + 0.25, 2], [CALL.stacks[0], 1.5], [CALL.stacks[4], 5], [CALL.rears, 4.4], [CALL.up, 7.5], [CALL.slams - 0.05, 7.5], [CALL.slams + 0.05, 1.5], [CALL.leans, 3], [CALL.fists[0] + 0.1, 1], [CALL.over, 3.6], [CALL.back, 3.6]);
  const z = track(t, [stages, BELL[2]], [2.1, 184], [CALL.still, 181], [CALL.lies, LIES[2]], [CALL.bursts - 0.1, LIES[2]], [CALL.bursts + 0.25, ROUND.z], [CALL.leans, 179.4], [CALL.fists[0], 177.4], [CALL.over, 177.8], [CALL.back, 177.8], [CALL.back + 0.1, 184]);
  return [x, y, z];
}

/** The large drawers go with the wave, and jump whenever something strikes. */
const largeOut = (i: number, t: number): number => {
  const a = ((i + 0.5) / DRAWER.count) * Math.PI * 2 + ROUND.turns;
  const opens = waveAt(a) + 0.02;
  if (t < opens) return 0;
  const since = t - opens;
  return DRAWER.out * 0.6 * Math.max(0, Math.min(1, since / 0.14) + 0.12 * Math.exp(-since * 7) * Math.sin(since * 26)) * (1 - soft(0, 1, relit(t, 0.85 * roundTo(Math.sin(a), ROUND.z + Math.cos(a)) + 0.1)));
};

export const meet: Meet = {
  plan: {
    cuts: CUTS, shot: shotAt, title, score: "meet-wrongname",
    stare: (t, at, clock) => stareOf(t, at, clock, { stages, ends: lasts }, {
      looks: looksAt(t), shies: CALL.fists[1] + 0.02,
      hat: smooth(CALL.above + 0.4, CALL.face + 0.35, t) * (1 - smooth(CALL.stops + 0.1, CALL.still + 0.5, t)) + smooth(CALL.bursts + 0.04, CALL.bursts + 0.3, t) * (1 - smooth(CALL.over + 0.1, CALL.over + 0.5, t)),
      wind: 0.15 + 1.1 * smooth(CALL.drawers[2], CALL.face, t) * (1 - smooth(CALL.stops - 0.04, CALL.stops + 0.22, t)) + 0.8 * smooth(CALL.bursts, CALL.clench, t) * (1 - smooth(CALL.clench, CALL.clench + 0.3, t)) + 1.2 * blows(t, HITS, 2) * (t < CALL.back ? 1 : 0.5),
      blows: t < CALL.bursts ? 0.9 + 0.5 * Math.sin(t * 1.3) : t < CALL.clench ? 0 : Math.PI,
      // He ducks under every blow; and when it hangs over him he stands up straight.
      bow: 0.1 * smooth(CALL.slip, CALL.lies, t) * (1 - smooth(CALL.bursts - 0.05, CALL.bursts + 0.1, t)) + 0.2 * smooth(CALL.up, CALL.slams, t) * (1 - smooth(CALL.slams + 0.25, CALL.leans, t)) + 0.3 * smooth(CALL.leans, CALL.fists[0] + 0.05, t) * (1 - smooth(CALL.over, CALL.over + 0.45, t)) - 0.1 * smooth(CALL.over + 0.1, CALL.over + 0.5, t) * (1 - smooth(CALL.back - 0.1, CALL.back + 0.3, t)),
    }),
    curtain: {
      flash: (t) => 0.3 * blows(t, [[CALL.bursts, 1]], 16) + 0.95 * blows(t, [[CALL.clench, 1]], 32) + 0.1 * blows(t, [[CALL.slams, 1]], 24),
      black: (t) => 0.55 * smooth(CALL.struck + 0.2, CALL.bursts - 0.02, t) * (t < CALL.bursts ? 1 : 0),
      squeeze: (t) => 0.22 * smooth(CALL.stops, CALL.still + 0.4, t) * (1 - smooth(CALL.bursts, CALL.bursts + 0.12, t)) + 0.12 * blows(t, [[CALL.slams, 1]], 7),
    },
  },
  create(kit) {
    const [air, paper] = [createStrokes(kit.view), createStrokes(kit.view)];
    const [hall, flock, props, wrong, dark] = [createHall(kit), createFlock(kit), createProps(kit), createWrong(kit.root), createDark(kit.view)];
    // Once through while the level loads, so that the first picture of the scene does not wait for it.
    const rig = new Rig(creature.bones);
    for (const t of [3.7, 7, 7.9, 9.9, 10.9, 12.6, 13.4, 15]) {
      layWind(air.strokes, t);
      layBurst(air.strokes, t, t);
      flock.lay(paper.strokes, t, [0, 1.5, 172]);
      hall.show(t, [0, 1.5, 172], [0, 1.5, 180]);
      for (let k = 0; k < 4; k++) strike(creature, rig, { act: "meet", t: 0.3 + 0.3 * k, time: t, seed: 1, way: 1, speed: { ahead: 0, left: 0 } });
    }
    for (const one of [air, paper]) one.strokes.clear();
    flock.hide();
    hall.hide();
    staging.at = (t) => {
      const red = t >= CALL.bursts;
      return {
        drawer: (i) => largeOut(i, t), alarm: red && relit(t, 0.4) < 0.5,
        box: (i, rest, at) => boxAt(t, i, rest, at),
        clerk: soft(0.1, 0.6, t),
        // The dome stays his: as red as it is when the fight begins.
        rage: red ? 1 - 0.65 * smooth(CALL.back, lasts, t) : 0,
        shine: t < lampOut(1) ? 1 : smooth(CALL.back + 0.12, CALL.ends - 0.15, t),
      };
    };
    return {
      show({ t, clock, eye, follow, boss, k, dream }) {
        const { at } = shotAt(t, follow!);
        hall.show(t, eye, at);
        props.show(t);
        dark.show(t, boss, k, dream);
        wrong.show(t);
        for (const { strokes } of [air, paper]) strokes.clear();
        layWind(air.strokes, t);
        layBurst(air.strokes, t, clock);
        flock.lay(paper.strokes, t, [...eye]);
        air.show();
        paper.show();
      },
      hide() {
        hall.hide();
        flock.hide();
        props.hide();
        dark.hide();
        wrong.show(null);
        for (const one of [air, paper]) {
          one.strokes.clear();
          one.show();
        }
      },
    };
  },
};
