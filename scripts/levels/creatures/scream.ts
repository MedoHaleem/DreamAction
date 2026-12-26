import type { Creature, Part } from "../../arena/creatures/rig";
import { acts, bones, glow, pose } from "./scream-acts";
import { mane, vestments } from "./scream-body";
import { finaleParts } from "./scream-finale";
import { face, mended, neck, tresses } from "./scream-face";

export { effects } from "./scream-effects";
export const loose = /^(trail|tip|hair|harp|fore|ribbon)/;

export const creature: Creature = {
  name: "scream", height: 5.6, shadow: 1.92, bones, acts, rim: 0.19, pose, glow,
  parts() {
    const parts: Part[] = [];
    vestments(parts);
    mane(parts);
    neck(parts);
    tresses(parts);
    face(parts);
    mended(parts);
    finaleParts(parts);
    return parts;
  },
};
