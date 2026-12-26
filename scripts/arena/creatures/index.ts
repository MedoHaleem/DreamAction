import { clock } from "./clock";
import { crescent } from "./crescent";
import { intruder } from "./intruder";
import { lamplighter } from "./lamplighter";
import { marionette } from "./marionette";
import { mirror } from "./mirror";
import { nightlight } from "./nightlight";
import { phone } from "./phone";
import { pursuer } from "./pursuer";
import type { Creature } from "./rig";
import { teeth } from "./teeth";
import { telescope } from "./telescope";
import { toy } from "./toy";

/** Every nightmare there is, by name, and the weapons, which are built and drawn the same way. */
export const CREATURES: Readonly<Record<string, Creature>> = {
  intruder, phone, teeth, pursuer, clock, marionette, lamplighter, crescent, telescope, nightlight, toy, mirror,
};
