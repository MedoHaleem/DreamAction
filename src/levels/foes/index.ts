import type { FoeKind, FoeName } from "../world";
import { bell } from "./bell";
import { blank } from "./blank";
import { blister } from "./blister";
import { chair } from "./chair";
import { chimekeeper } from "./chimekeeper";
import { cistern } from "./cistern";
import { conductor } from "./conductor";
import { crab } from "./crab";
import { cuckoo } from "./cuckoo";
import { dish } from "./dish";
import { hound } from "./hound";
import { lampeel } from "./lampeel";
import { leviathan } from "./leviathan";
import { marionette } from "./marionette";
import { queuer } from "./queuer";
import { stoker } from "./stoker";
import { tin_hussar } from "./tin_hussar";
import { trunk } from "./trunk";
import { washing } from "./washing";
import { winder } from "./winder";
import { wrongname } from "./wrongname";
import { intruder, phone, pursuer, teeth } from "./old";
import { drum } from "./drum";
import { harp } from "./harp";
import { horn } from "./horn";
import { masque } from "./masque";
import { metronome } from "./metronome";
import { organ } from "./organ";
import { scream } from "./scream";
import { sleeper } from "./sleeper";
import { eyewall } from "./eyewall";
import { latchjaw } from "./latchjaw";
import { mourner } from "./mourner";
import { rocker } from "./rocker";
import { stitcher } from "./stitcher";
import { tallow } from "./tallow";
import { tucked } from "./tucked";
import { warder } from "./warder";
import { wellwalker } from "./wellwalker";
import { wheezer } from "./wheezer";
import { clacker } from "./clacker";
import { cloche } from "./cloche";
import { confessor } from "./confessor";
import { crone } from "./crone";
import { earhorn } from "./earhorn";
import { formalin } from "./formalin";
import { locket } from "./locket";
import { phoropter } from "./phoropter";
import { sootling } from "./sootling";
import { swaddler } from "./swaddler";
import { diver } from "./diver";
import { doorway } from "./doorway";
import { kite } from "./kite";
import { lustre } from "./lustre";
import { nestdoll } from "./nestdoll";
import { pestle } from "./pestle";
import { porter } from "./porter";
import { sandglass } from "./sandglass";
import { weathercock } from "./weathercock";

/** Every nightmare a level can bring, by name. */
export const FOES: Readonly<Record<FoeName, FoeKind>> = {
  intruder, teeth, phone, pursuer,
  conductor, trunk, blank, hound, queuer, blister, washing, dish, cuckoo, winder, crab, lampeel, tin_hussar,
  stoker, chair, wrongname, cistern, bell, leviathan, marionette,
  metronome, horn, harp, drum, masque, organ, scream,
  sleeper, chimekeeper,
  porter, kite, pestle, weathercock, sandglass, diver, nestdoll, lustre, doorway,
  tucked, warder, tallow, eyewall, latchjaw, rocker, wheezer, stitcher, wellwalker, mourner,
  phoropter, sootling, earhorn, locket, clacker, swaddler, cloche, formalin, confessor, crone,
};
