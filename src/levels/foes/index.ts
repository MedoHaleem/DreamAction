import type { FoeKind, FoeName } from "../world";
import { bell } from "./bell";
import { blank } from "./blank";
import { blister } from "./blister";
import { chair } from "./chair";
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

/** Every nightmare a level can bring, by name. */
export const FOES: Readonly<Record<FoeName, FoeKind>> = {
  intruder, teeth, phone, pursuer,
  conductor, trunk, blank, hound, queuer, blister, washing, dish, cuckoo, winder, crab, lampeel, tin_hussar,
  stoker, chair, wrongname, cistern, bell, leviathan, marionette,
  metronome, horn, harp, drum, masque, organ, scream,
};
