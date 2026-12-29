// First of all: whoever takes numbers from his own rules would otherwise open their circle of imports from the wrong end.
import "../../../src/levels/foes";
import { type Foe, type FoeName, type NewFoe, NIGHT_TERRORS, type World } from "../../../src/levels/world";
import { intruder } from "../../arena/creatures/intruder";
import { phone } from "../../arena/creatures/phone";
import { pursuer } from "../../arena/creatures/pursuer";
import type { Creature } from "../../arena/creatures/rig";
import { teeth } from "../../arena/creatures/teeth";
import type { Effects } from "../things";
import { type Finish, finished } from "./finish";
import * as bell from "./bell";
import * as blank from "./blank";
import * as blister from "./blister";
import * as chair from "./chair";
import * as chimekeeper from "./chimekeeper";
import * as cistern from "./cistern";
import * as conductor from "./conductor";
import * as crab from "./crab";
import * as cuckoo from "./cuckoo";
import * as dish from "./dish";
import * as hound from "./hound";
import * as lampeel from "./lampeel";
import * as leviathan from "./leviathan";
import * as marionette from "./marionette";
import * as queuer from "./queuer";
import * as stoker from "./stoker";
import * as tin_hussar from "./tin_hussar";
import * as trunk from "./trunk";
import * as washing from "./washing";
import * as winder from "./winder";
import * as wrongname from "./wrongname";
import * as drum from "./drum";
import * as harp from "./harp";
import * as horn from "./horn";
import * as masque from "./masque";
import * as metronome from "./metronome";
import * as organ from "./organ";
import * as scream from "./scream";
import * as sleeper from "./shuttered-sleeper";
import * as tucked from "./tucked";
import * as warder from "./warder";
import * as tallow from "./tallow";
import * as eyewall from "./eyewall";
import * as latchjaw from "./latchjaw";
import * as rocker from "./rocker";
import * as wheezer from "./wheezer";
import * as stitcher from "./stitcher";
import * as wellwalker from "./wellwalker";
import * as mourner from "./mourner";
import * as phoropter from "./phoropter";
import * as sootling from "./sootling";
import * as earhorn from "./earhorn";
import * as locket from "./locket";
import * as clacker from "./clacker";
import * as swaddler from "./swaddler";
import * as cloche from "./cloche";
import * as formalin from "./formalin";
import * as confessor from "./confessor";
import * as crone from "./crone";
import * as diver from "./diver";
import * as doorway from "./doorway";
import * as kite from "./kite";
import * as lustre from "./lustre";
import * as nestdoll from "./nestdoll";
import * as pestle from "./pestle";
import * as porter from "./porter";
import * as sandglass from "./sandglass";
import * as weathercock from "./weathercock";

const MADE: Readonly<Record<NewFoe, { creature: Creature; finish?: Finish; effects?: Effects; loose?: RegExp; leaps?: boolean; tells?(foe: Foe, w: World, k: number): unknown }>> = {
  conductor, trunk, blank, hound, queuer, blister, washing, dish, cuckoo, winder, crab, lampeel, tin_hussar,
  stoker, chair, wrongname, cistern, bell, leviathan,
  metronome, horn, harp, drum, masque, organ, scream,
  sleeper, chimekeeper,
  porter, kite, pestle, weathercock, sandglass, diver, nestdoll, lustre, doorway,
  marionette,
  tucked, warder, tallow, eyewall, latchjaw, rocker, wheezer, stitcher, wellwalker, mourner,
  phoropter, sootling, earhorn, locket, clacker, swaddler, cloche, formalin, confessor, crone,
};

/** Every nightmare of the levels as it looks, by name, the arena's own four among them. */
export const CREATURES: Readonly<Record<FoeName, Creature>> = {
  intruder, teeth, phone, pursuer,
  ...(Object.fromEntries(Object.entries(MADE).map(([name, { creature, finish }]) => [name, (NIGHT_TERRORS as readonly string[]).includes(name) ? finished(creature, finish) : creature])) as Record<NewFoe, Creature>),
};
/** What a body has to know beside its act, `k` of the way from the last step to this one; for those whose own rules move their feet. */
export const tellsOf = (foe: Foe, w: World, k: number): unknown => (MADE as Partial<typeof MADE>)[foe.who as NewFoe]?.tells?.(foe, w, k);
/** What they throw and leave, for those that need more than a body. */
export const EFFECTS: Readonly<Partial<Record<FoeName, Effects>>> = Object.fromEntries(Object.entries(MADE).flatMap(([name, { effects }]) => (effects ? [[name, effects]] : [])));
/** Heavy ones whose effects sound every foot as it lands, so that the page adds no step of its own. */
export const SOUNDS_STEPS: ReadonlySet<FoeName> = new Set<FoeName>(["dish", "stoker"]);
/** Bosses that leap high and come down on him, so that the camera makes room above him. */
export const LEAPERS: ReadonlySet<string> = new Set(Object.entries(MADE).flatMap(([name, { leaps }]) => (leaps ? [name] : [])));
/** By the names of their bones, what a shot does not meet as a body: arms, cloth and cords. */
export const LOOSE: Readonly<Partial<Record<FoeName, RegExp>>> = Object.fromEntries(Object.entries(MADE).flatMap(([name, { loose }]) => (loose ? [[name, loose]] : [])));
