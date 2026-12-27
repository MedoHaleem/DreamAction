import "../../../src/levels/foes";
import type { CockOwn } from "../../../src/levels/foes/weathercock";
import type { Foe } from "../../../src/levels/world";
import type { Creature } from "../../arena/creatures/rig";
import { finished } from "./finish";
import { ACTS, glow, pose, type Told } from "./weathercock-acts";
import { effectsOf } from "./weathercock-effects";
import { BONES, weathercockParts } from "./weathercock-shape";

/** The Weathercock: folded iron on one spike, and through its breast the arrow that says where it will run. */

/** Seconds in which one act runs over into the next: a blow and what stops it need next to none. */
const LEADS: Readonly<Record<string, number>> = { idle: 0.28, walk: 0.24, windup: 0.16, coil: 0.16, charge: 0.07, whirl: 0.04, rest: 0.06, spin: 0.08, stuck: 0.03, brink: 0.08, over: 0.08, flinch: 0.1, stagger: 0.1, death: 0.1 };

/** Plates stay plates: hardly a facet flows into the next, and their edges are worn bare. */
export const creature: Creature = finished({
  name: "weathercock", height: 1.9, shadow: 0.5, bones: BONES, parts: weathercockParts, acts: ACTS, pose, glow, blend: (act) => LEADS[act] ?? 0.12,
}, { crease: 24, melt: 0, hollow: 0.5, around: 0.26, wear: 1.1, grain: 0.05, ground: 0.12, rim: 0.18 });

/** A shot that passes through its feathers, its arrow or its toes meets nothing. */
export const loose = /^(arrow|plume|quills|toe|beak|wattle)/;
export const tells = (foe: Foe<CockOwn>): Told => ({ shut: foe.own.shut });
export const effects = effectsOf(creature);
